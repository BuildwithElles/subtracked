import { google } from 'googleapis';
import { createClient } from '@/lib/supabase/server';

// Gmail OAuth configuration
const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/userinfo.email'
];

const REDIRECT_URI = process.env.NEXT_PUBLIC_APP_URL + '/api/auth/gmail/callback';

export class GmailOAuthService {
  private oauth2Client: any;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GMAIL_CLIENT_ID,
      process.env.GMAIL_CLIENT_SECRET,
      REDIRECT_URI
    );
  }

  /**
   * Generate OAuth URL for user to authorize Gmail access
   */
  generateAuthUrl(userId: string): string {
    const authUrl = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: GMAIL_SCOPES,
      state: userId, // Pass user ID to identify user after OAuth
      prompt: 'consent' // Force consent screen to get refresh token
    });

    return authUrl;
  }

  /**
   * Exchange authorization code for access tokens
   */
  async exchangeCodeForTokens(code: string): Promise<{
    access_token: string;
    refresh_token?: string;
    expiry_date?: number;
  }> {
    const { tokens } = await this.oauth2Client.getAccessToken(code);
    return tokens;
  }

  /**
   * Store encrypted tokens in database
   */
  async storeUserTokens(
    userId: string, 
    tokens: any, 
    userEmail: string
  ): Promise<string> {
    const supabase = createClient();
    
    // In production, you'd encrypt these tokens
    const encryptedAccessToken = this.encryptToken(tokens.access_token);
    const encryptedRefreshToken = tokens.refresh_token ? this.encryptToken(tokens.refresh_token) : null;
    
    const expiresAt = tokens.expiry_date 
      ? new Date(tokens.expiry_date).toISOString()
      : null;

    const { data, error } = await supabase
      .from('user_email_accounts' as any)
      .upsert({
        user_id: userId,
        email_address: userEmail,
        provider: 'gmail',
        access_token: encryptedAccessToken,
        refresh_token: encryptedRefreshToken,
        token_expires_at: expiresAt,
        sync_enabled: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,email_address,provider'
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to store Gmail tokens: ${error.message}`);
    }

    return (data as any).id;
  }

  /**
   * Get stored tokens for a user
   */
  async getUserTokens(userId: string): Promise<{
    access_token: string;
    refresh_token?: string;
    expiry_date?: number;
  } | null> {
    const supabase = createClient();
    
    const { data, error } = await supabase
      .from('user_email_accounts' as any)
      .select('access_token, refresh_token, token_expires_at')
      .eq('user_id', userId)
      .eq('provider', 'gmail')
      .eq('sync_enabled', true)
      .single();

    if (error || !data) {
      return null;
    }

    const tokenData = data as any;
    
    return {
      access_token: this.decryptToken(tokenData.access_token),
      refresh_token: tokenData.refresh_token ? this.decryptToken(tokenData.refresh_token) : undefined,
      expiry_date: tokenData.token_expires_at ? new Date(tokenData.token_expires_at).getTime() : undefined
    };
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(userId: string): Promise<string | null> {
    const tokens = await this.getUserTokens(userId);
    if (!tokens?.refresh_token) {
      return null;
    }

    this.oauth2Client.setCredentials({
      refresh_token: tokens.refresh_token
    });

    try {
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      
      // Update stored tokens
      const supabase = createClient();
      await supabase
        .from('user_email_accounts' as any)
        .update({
          access_token: this.encryptToken(credentials.access_token!),
          token_expires_at: credentials.expiry_date 
            ? new Date(credentials.expiry_date).toISOString() 
            : null,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .eq('provider', 'gmail');

      return credentials.access_token!;
    } catch (error) {
      console.error('Failed to refresh Gmail token:', error);
      return null;
    }
  }

  /**
   * Get authenticated Gmail client for user
   */
  async getGmailClient(userId: string) {
    let tokens = await this.getUserTokens(userId);
    
    if (!tokens) {
      throw new Error('No Gmail tokens found for user');
    }

    // Check if token is expired
    if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
      const newAccessToken = await this.refreshAccessToken(userId);
      if (!newAccessToken) {
        throw new Error('Failed to refresh expired Gmail token');
      }
      tokens.access_token = newAccessToken;
    }

    this.oauth2Client.setCredentials(tokens);
    return google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  /**
   * Get user's Gmail email address
   */
  async getUserEmail(userId: string): Promise<string | null> {
    try {
      const gmail = await this.getGmailClient(userId);
      const profile = await gmail.users.getProfile({ userId: 'me' });
      return profile.data.emailAddress || null;
    } catch (error) {
      console.error('Failed to get user Gmail address:', error);
      return null;
    }
  }

  /**
   * Basic token encryption (in production, use proper encryption)
   */
  private encryptToken(token: string): string {
    // In production, use proper encryption with a secret key
    // For now, we'll use base64 encoding as a placeholder
    return Buffer.from(token).toString('base64');
  }

  /**
   * Basic token decryption (in production, use proper decryption)
   */
  private decryptToken(encryptedToken: string): string {
    // In production, use proper decryption with a secret key
    // For now, we'll use base64 decoding as a placeholder
    return Buffer.from(encryptedToken, 'base64').toString();
  }

  /**
   * Revoke user's Gmail access
   */
  async revokeAccess(userId: string): Promise<void> {
    const tokens = await this.getUserTokens(userId);
    if (!tokens) return;

    try {
      // Revoke the token with Google
      await this.oauth2Client.revokeToken(tokens.access_token);
    } catch (error) {
      console.error('Failed to revoke Gmail token:', error);
    }

    // Remove from database
    const supabase = createClient();
    await supabase
      .from('user_email_accounts' as any)
      .delete()
      .eq('user_id', userId)
      .eq('provider', 'gmail');
  }
}
