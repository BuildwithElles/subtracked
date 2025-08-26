import { createClient } from '@/lib/supabase/server';

// Types for email analysis
interface EmailContent {
  id: string;
  subject: string;
  sender: string;
  date: Date;
  snippet: string;
  body: string;
}

interface DetectedSubscription {
  name: string;
  cost?: number;
  currency?: string;
  billingCycle?: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  category?: string;
  websiteUrl?: string;
  confidence: number;
  detectionMethod: 'ai_agent' | 'keyword_match' | 'pattern_match';
}

export class SubscriptionDetectorService {
  private readonly SUBSCRIPTION_KEYWORDS = [
    'subscription', 'recurring', 'monthly', 'yearly', 'annual',
    'billing', 'payment', 'invoice', 'receipt', 'charge',
    'renewal', 'auto-pay', 'membership', 'premium', 'pro',
    'trial', 'upgrade', 'downgrade', 'cancel', 'unsubscribe'
  ];

  private readonly SUBSCRIPTION_PATTERNS = [
    /your\s+(\w+)\s+subscription/i,
    /(\w+)\s+subscription\s+renewal/i,
    /payment\s+for\s+(\w+)/i,
    /invoice\s+from\s+(\w+)/i,
    /receipt\s+for\s+your\s+(\w+)/i,
    /\$(\d+\.?\d*)\s*\/\s*(month|year|mo|yr)/i,
    /(\w+)\s+premium\s+plan/i,
    /welcome\s+to\s+(\w+)\s+(pro|premium|plus)/i
  ];

  private readonly PRICE_PATTERNS = [
    /\$(\d+\.?\d*)/g,
    /(\d+\.?\d*)\s*USD/g,
    /(\d+\.?\d*)\s*dollars?/gi,
    /total:?\s*\$?(\d+\.?\d*)/gi,
    /amount:?\s*\$?(\d+\.?\d*)/gi
  ];

  private readonly BILLING_CYCLE_PATTERNS = [
    { pattern: /(monthly|month|\/mo|per month)/i, cycle: 'monthly' as const },
    { pattern: /(yearly|annual|year|\/yr|per year)/i, cycle: 'yearly' as const },
    { pattern: /(weekly|week|\/wk|per week)/i, cycle: 'weekly' as const },
    { pattern: /(quarterly|quarter|\/qtr)/i, cycle: 'quarterly' as const }
  ];

  private readonly CATEGORY_MAPPING = {
    'netflix': 'entertainment',
    'spotify': 'entertainment',
    'hulu': 'entertainment',
    'disney': 'entertainment',
    'amazon prime': 'entertainment',
    'youtube': 'entertainment',
    'adobe': 'software',
    'microsoft': 'software',
    'google': 'software',
    'github': 'software',
    'dropbox': 'software',
    'slack': 'software',
    'zoom': 'software',
    'canva': 'software',
    'figma': 'software',
    'notion': 'software',
    'gym': 'fitness',
    'fitness': 'fitness',
    'electric': 'utilities',
    'gas': 'utilities',
    'water': 'utilities',
    'internet': 'utilities',
    'phone': 'utilities',
    'mobile': 'utilities'
  };

  /**
   * Analyze an email to detect subscription-related content
   */
  async analyzeEmail(email: EmailContent): Promise<DetectedSubscription[]> {
    const detectedSubscriptions: DetectedSubscription[] = [];

    // Method 1: Keyword-based detection
    const keywordResults = this.detectByKeywords(email);
    detectedSubscriptions.push(...keywordResults);

    // Method 2: Pattern-based detection
    const patternResults = this.detectByPatterns(email);
    detectedSubscriptions.push(...patternResults);

    // Method 3: AI-based detection (mock for now - in production use OpenAI/Claude)
    const aiResults = await this.detectByAI(email);
    detectedSubscriptions.push(...aiResults);

    // Deduplicate and merge results
    return this.mergeDetections(detectedSubscriptions);
  }

  /**
   * Keyword-based subscription detection
   */
  private detectByKeywords(email: EmailContent): DetectedSubscription[] {
    const results: DetectedSubscription[] = [];
    const content = `${email.subject} ${email.snippet} ${email.body}`.toLowerCase();
    
    const keywordScore = this.SUBSCRIPTION_KEYWORDS.reduce((score, keyword) => {
      return score + (content.includes(keyword) ? 1 : 0);
    }, 0);

    if (keywordScore >= 2) { // At least 2 subscription-related keywords
      const name = this.extractServiceName(email);
      const cost = this.extractCost(content);
      const billingCycle = this.extractBillingCycle(content);
      const category = this.inferCategory(name);

      results.push({
        name: name || 'Unknown Service',
        cost,
        currency: 'USD',
        billingCycle,
        category,
        confidence: Math.min(keywordScore * 0.15, 0.8), // Max 0.8 for keyword detection
        detectionMethod: 'keyword_match'
      });
    }

    return results;
  }

  /**
   * Pattern-based subscription detection
   */
  private detectByPatterns(email: EmailContent): DetectedSubscription[] {
    const results: DetectedSubscription[] = [];
    const content = `${email.subject} ${email.snippet} ${email.body}`;

    for (const pattern of this.SUBSCRIPTION_PATTERNS) {
      const match = content.match(pattern);
      if (match) {
        const serviceName = match[1] || this.extractServiceName(email);
        const cost = this.extractCost(content);
        const billingCycle = this.extractBillingCycle(content);
        const category = this.inferCategory(serviceName);

        results.push({
          name: serviceName || 'Unknown Service',
          cost,
          currency: 'USD',
          billingCycle,
          category,
          confidence: 0.7, // Higher confidence for pattern matching
          detectionMethod: 'pattern_match'
        });
      }
    }

    return results;
  }

  /**
   * AI-based subscription detection (mock implementation)
   * In production, integrate with OpenAI GPT-4 or Claude
   */
  private async detectByAI(email: EmailContent): Promise<DetectedSubscription[]> {
    // Mock AI detection - in production, you'd call an AI service
    const content = `${email.subject} ${email.snippet}`.toLowerCase();
    
    // Simple heuristic-based "AI" for demo purposes
    const subscriptionIndicators = [
      'thank you for your subscription',
      'payment confirmation',
      'your trial has ended',
      'subscription renewal',
      'billing notification',
      'membership confirmation'
    ];

    const hasIndicator = subscriptionIndicators.some(indicator => 
      content.includes(indicator)
    );

    if (hasIndicator) {
      const name = this.extractServiceName(email);
      const cost = this.extractCost(content);
      const billingCycle = this.extractBillingCycle(content);
      const category = this.inferCategory(name);

      return [{
        name: name || 'AI Detected Service',
        cost,
        currency: 'USD',
        billingCycle,
        category,
        confidence: 0.85, // High confidence for AI detection
        detectionMethod: 'ai_agent'
      }];
    }

    return [];
  }

  /**
   * Extract service name from email
   */
  private extractServiceName(email: EmailContent): string | null {
    const sender = email.sender.toLowerCase();
    
    // Extract from sender domain
    const domainMatch = sender.match(/@([^.]+)\./);
    if (domainMatch) {
      const domain = domainMatch[1];
      // Clean up common domain patterns
      if (!['noreply', 'no-reply', 'mail', 'email', 'notification'].includes(domain)) {
        return this.capitalizeWords(domain);
      }
    }

    // Extract from subject line
    const subjectPatterns = [
      /welcome to (\w+)/i,
      /(\w+) subscription/i,
      /(\w+) membership/i,
      /thank you for choosing (\w+)/i
    ];

    for (const pattern of subjectPatterns) {
      const match = email.subject.match(pattern);
      if (match && match[1]) {
        return this.capitalizeWords(match[1]);
      }
    }

    return null;
  }

  /**
   * Extract cost from content
   */
  private extractCost(content: string): number | undefined {
    for (const pattern of this.PRICE_PATTERNS) {
      const match = content.match(pattern);
      if (match) {
        const price = parseFloat(match[1] || match[0].replace(/[^\d.]/g, ''));
        if (!isNaN(price) && price > 0 && price < 10000) { // Reasonable price range
          return price;
        }
      }
    }
    return undefined;
  }

  /**
   * Extract billing cycle from content
   */
  private extractBillingCycle(content: string): DetectedSubscription['billingCycle'] {
    for (const { pattern, cycle } of this.BILLING_CYCLE_PATTERNS) {
      if (pattern.test(content)) {
        return cycle;
      }
    }
    return undefined;
  }

  /**
   * Infer category from service name
   */
  private inferCategory(serviceName: string | null): string {
    if (!serviceName) return 'other';
    
    const name = serviceName.toLowerCase();
    for (const [service, category] of Object.entries(this.CATEGORY_MAPPING)) {
      if (name.includes(service)) {
        return category;
      }
    }
    return 'other';
  }

  /**
   * Merge and deduplicate detection results
   */
  private mergeDetections(detections: DetectedSubscription[]): DetectedSubscription[] {
    const merged = new Map<string, DetectedSubscription>();

    for (const detection of detections) {
      const key = detection.name.toLowerCase();
      const existing = merged.get(key);

      if (!existing || detection.confidence > existing.confidence) {
        // Merge data from both detections
        merged.set(key, {
          ...detection,
          cost: detection.cost || existing?.cost,
          billingCycle: detection.billingCycle || existing?.billingCycle,
          category: detection.category || existing?.category,
          websiteUrl: detection.websiteUrl || existing?.websiteUrl
        });
      }
    }

    return Array.from(merged.values())
      .filter(detection => detection.confidence > 0.3) // Minimum confidence threshold
      .sort((a, b) => b.confidence - a.confidence); // Sort by confidence
  }

  /**
   * Store detected subscription in database
   */
  async storeDetectedSubscription(
    userId: string,
    emailAccountId: string,
    email: EmailContent,
    detection: DetectedSubscription
  ): Promise<string> {
    const supabase = createClient();

    const { data, error } = await supabase
      .from('detected_subscriptions' as any)
      .insert({
        user_id: userId,
        email_account_id: emailAccountId,
        email_id: email.id,
        email_subject: email.subject,
        email_sender: email.sender,
        email_date: email.date.toISOString(),
        email_snippet: email.snippet,
        detected_name: detection.name,
        detected_cost: detection.cost,
        detected_currency: detection.currency,
        detected_billing_cycle: detection.billingCycle,
        detected_category: detection.category,
        detected_website_url: detection.websiteUrl,
        confidence_score: detection.confidence,
        detection_method: detection.detectionMethod,
        raw_email_content: email.body,
        status: 'pending'
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to store detected subscription: ${error.message}`);
    }

    return (data as any).id;
  }

  /**
   * Get pending detected subscriptions for user
   */
  async getPendingDetections(userId: string) {
    const supabase = createClient();

    const { data, error } = await supabase
      .from('detected_subscriptions' as any)
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('confidence_score', { ascending: false });

    if (error) {
      throw new Error(`Failed to get pending detections: ${error.message}`);
    }

    return data;
  }

  /**
   * Utility function to capitalize words
   */
  private capitalizeWords(str: string): string {
    return str.replace(/\b\w/g, (char) => char.toUpperCase());
  }
}
