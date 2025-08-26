import { GmailOAuthService } from './oauth';
import { SubscriptionDetectorService } from '../ai/subscription-detector';
import { createClient } from '@/lib/supabase/server';

interface EmailMessage {
  id: string;
  subject: string;
  sender: string;
  date: Date;
  snippet: string;
  body: string;
}

export class GmailEmailFetcher {
  private gmailOAuth: GmailOAuthService;
  private subscriptionDetector: SubscriptionDetectorService;

  constructor() {
    this.gmailOAuth = new GmailOAuthService();
    this.subscriptionDetector = new SubscriptionDetectorService();
  }

  /**
   * Perform initial email sync for a user (last 30 days)
   */
  async performInitialSync(userId: string): Promise<{
    emailsProcessed: number;
    subscriptionsDetected: number;
    errors: string[];
  }> {
    return this.performEmailSync(userId, 'initial');
  }

  /**
   * Perform weekly email sync for a user (last 7 days)
   */
  async performWeeklySync(userId: string): Promise<{
    emailsProcessed: number;
    subscriptionsDetected: number;
    errors: string[];
  }> {
    return this.performEmailSync(userId, 'weekly_scan');
  }

  /**
   * Core email sync logic
   */
  private async performEmailSync(
    userId: string, 
    syncType: 'initial' | 'incremental' | 'weekly_scan'
  ): Promise<{
    emailsProcessed: number;
    subscriptionsDetected: number;
    errors: string[];
  }> {
    const supabase = createClient();
    const errors: string[] = [];
    let emailsProcessed = 0;
    let subscriptionsDetected = 0;

    try {
      // Get user's email account
      const { data: emailAccount } = await supabase
        .from('user_email_accounts' as any)
        .select('*')
        .eq('user_id', userId)
        .eq('provider', 'gmail')
        .eq('sync_enabled', true)
        .single();

      if (!emailAccount) {
        throw new Error('No Gmail account configured for user');
      }

      const emailAccountData = emailAccount as any;

      // Create sync log entry
      const { data: syncLog } = await supabase
        .from('email_sync_logs' as any)
        .insert({
          user_id: userId,
          email_account_id: emailAccountData.id,
          sync_type: syncType,
          status: 'running'
        })
        .select('id')
        .single();

      const syncLogId = (syncLog as any)?.id;

      try {
        // Get Gmail client
        const gmail = await this.gmailOAuth.getGmailClient(userId);

        // Determine date range for sync
        const dateRange = this.getDateRangeForSync(syncType, emailAccountData.last_sync_at);
        
        // Search for emails in date range
        const query = this.buildGmailQuery(dateRange);
        
        const messagesResponse = await gmail.users.messages.list({
          userId: 'me',
          q: query,
          maxResults: syncType === 'initial' ? 500 : 100 // Limit for performance
        });

        const messageIds = messagesResponse.data.messages || [];
        emailsProcessed = messageIds.length;

        // Process each email
        for (const messageRef of messageIds) {
          try {
            const emailContent = await this.fetchEmailContent(gmail, messageRef.id!);
            
            // Analyze email for subscriptions
            const detections = await this.subscriptionDetector.analyzeEmail(emailContent);
            
            // Store detected subscriptions
            for (const detection of detections) {
              try {
                await this.subscriptionDetector.storeDetectedSubscription(
                  userId,
                  emailAccountData.id,
                  emailContent,
                  detection
                );
                subscriptionsDetected++;
              } catch (error) {
                errors.push(`Failed to store detection for email ${messageRef.id}: ${error}`);
              }
            }

          } catch (error) {
            errors.push(`Failed to process email ${messageRef.id}: ${error}`);
          }
        }

        // Update sync completion
        if (syncLogId) {
          await supabase
            .from('email_sync_logs' as any)
            .update({
              sync_completed_at: new Date().toISOString(),
              emails_processed: emailsProcessed,
              subscriptions_detected: subscriptionsDetected,
              errors_count: errors.length,
              status: errors.length > emailsProcessed / 2 ? 'failed' : 'completed'
            })
            .eq('id', syncLogId);
        }

        // Update last sync time on email account
        await supabase
          .from('user_email_accounts' as any)
          .update({
            last_sync_at: new Date().toISOString()
          })
          .eq('id', emailAccountData.id);

        // Update user's last email sync
        // Note: This would be added to the users table schema in production
        // await supabase
        //   .from('users')
        //   .update({
        //     last_email_sync: new Date().toISOString()
        //   })
        //   .eq('id', userId);

      } catch (syncError) {
        // Update sync log with failure
        if (syncLogId) {
          await supabase
            .from('email_sync_logs' as any)
            .update({
              sync_completed_at: new Date().toISOString(),
              status: 'failed',
              error_message: String(syncError),
              errors_count: errors.length + 1
            })
            .eq('id', syncLogId);
        }
        throw syncError;
      }

    } catch (error) {
      errors.push(`Sync failed: ${error}`);
      console.error('Email sync error:', error);
    }

    return {
      emailsProcessed,
      subscriptionsDetected,
      errors
    };
  }

  /**
   * Fetch detailed email content
   */
  private async fetchEmailContent(gmail: any, messageId: string): Promise<EmailMessage> {
    const message = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full'
    });

    const headers = message.data.payload.headers || [];
    const subject = headers.find((h: any) => h.name === 'Subject')?.value || '';
    const from = headers.find((h: any) => h.name === 'From')?.value || '';
    const date = headers.find((h: any) => h.name === 'Date')?.value || '';

    // Extract email body
    const body = this.extractEmailBody(message.data.payload);

    return {
      id: messageId,
      subject,
      sender: from,
      date: new Date(date),
      snippet: message.data.snippet || '',
      body
    };
  }

  /**
   * Extract email body from Gmail message payload
   */
  private extractEmailBody(payload: any): string {
    let body = '';

    if (payload.body && payload.body.data) {
      body = Buffer.from(payload.body.data, 'base64').toString();
    } else if (payload.parts) {
      // Multipart message
      for (const part of payload.parts) {
        if (part.mimeType === 'text/plain' || part.mimeType === 'text/html') {
          if (part.body && part.body.data) {
            body += Buffer.from(part.body.data, 'base64').toString();
          }
        }
      }
    }

    // Strip HTML tags for analysis
    return body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * Build Gmail search query based on date range and subscription-related terms
   */
  private buildGmailQuery(dateRange: { after: string; before?: string }): string {
    const subscriptionTerms = [
      'subscription',
      'billing',
      'invoice',
      'receipt',
      'payment',
      'renewal',
      'membership',
      'premium',
      'trial'
    ];

    const termQuery = subscriptionTerms.map(term => `"${term}"`).join(' OR ');
    let query = `(${termQuery}) after:${dateRange.after}`;
    
    if (dateRange.before) {
      query += ` before:${dateRange.before}`;
    }

    return query;
  }

  /**
   * Get date range for email sync based on sync type
   */
  private getDateRangeForSync(
    syncType: 'initial' | 'incremental' | 'weekly_scan',
    lastSync?: string
  ): { after: string; before?: string } {
    const now = new Date();
    
    switch (syncType) {
      case 'initial':
        // Last 30 days for initial sync
        const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
        return {
          after: thirtyDaysAgo.toISOString().split('T')[0], // YYYY-MM-DD format
        };
      
      case 'weekly_scan':
        // Last 7 days for weekly sync
        const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
        return {
          after: sevenDaysAgo.toISOString().split('T')[0],
        };
      
      case 'incremental':
        // Since last sync, or last 7 days if no previous sync
        const lastSyncDate = lastSync 
          ? new Date(lastSync)
          : new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
        
        return {
          after: lastSyncDate.toISOString().split('T')[0],
        };
      
      default:
        return {
          after: new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
        };
    }
  }

  /**
   * Get sync status for user
   */
  async getSyncStatus(userId: string) {
    const supabase = createClient();

    const { data: emailAccount } = await supabase
      .from('user_email_accounts' as any)
      .select('*')
      .eq('user_id', userId)
      .eq('provider', 'gmail')
      .single();

    if (!emailAccount) {
      return { connected: false };
    }

    const { data: latestSync } = await supabase
      .from('email_sync_logs' as any)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const { data: pendingCount } = await supabase
      .from('detected_subscriptions' as any)
      .select('id', { count: 'exact' })
      .eq('user_id', userId)
      .eq('status', 'pending');

    const emailAccountData = emailAccount as any;
    const latestSyncData = latestSync as any;
    
    return {
      connected: true,
      emailAddress: emailAccountData.email_address,
      lastSync: emailAccountData.last_sync_at,
      syncEnabled: emailAccountData.sync_enabled,
      latestSyncStatus: latestSyncData?.status,
      pendingDetections: pendingCount?.length || 0
    };
  }
}
