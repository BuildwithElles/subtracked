interface Subscription {
  id: string;
  name: string;
  cost: number;
  billing_cycle: string;
  category: string;
  next_billing_date: string | null;
  is_trial: boolean | null;
  trial_end_date?: string | null;
  is_active: boolean | null;
  created_at: string | null;
}

interface Budget {
  monthly_limit: number;
  current_spend: number;
  percentage_used: number;
}

export interface Recommendation {
  id: string;
  type: 'cost_saving' | 'budget_warning' | 'trial_ending' | 'unused_service' | 'duplicate_service' | 'upgrade_opportunity';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  potential_savings?: number;
  action_text: string;
  subscription_id?: string;
  category?: string;
  confidence: number; // 0-100
  created_at: string;
}

export class AIRecommendationService {
  
  /**
   * Generate personalized recommendations based on user's subscriptions and spending patterns
   */
  static async generateRecommendations(
    subscriptions: Subscription[], 
    budget?: Budget
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];
    const now = new Date();

    // 1. Trial Ending Recommendations
    recommendations.push(...this.getTrialEndingRecommendations(subscriptions));

    // 2. Budget Warning Recommendations
    if (budget) {
      recommendations.push(...this.getBudgetRecommendations(subscriptions, budget));
    }

    // 3. Cost Saving Recommendations
    recommendations.push(...this.getCostSavingRecommendations(subscriptions));

    // 4. Duplicate Service Detection
    recommendations.push(...this.getDuplicateServiceRecommendations(subscriptions));

    // 5. Unused Service Detection
    recommendations.push(...this.getUnusedServiceRecommendations(subscriptions));

    // 6. Upgrade Opportunity Recommendations
    recommendations.push(...this.getUpgradeRecommendations(subscriptions));

    // Sort by priority and confidence
    return recommendations
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return b.confidence - a.confidence;
      })
      .slice(0, 10); // Return top 10 recommendations
  }

  private static getTrialEndingRecommendations(subscriptions: Subscription[]): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    subscriptions.forEach(sub => {
      if (sub.is_trial && sub.trial_end_date) {
        const trialEndDate = new Date(sub.trial_end_date);
        
        if (trialEndDate <= nextWeek && trialEndDate > now) {
          const daysLeft = Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          
          recommendations.push({
            id: `trial-ending-${sub.id}`,
            type: 'trial_ending',
            priority: 'high',
            title: `${sub.name} trial ending soon`,
            description: `Your free trial ends in ${daysLeft} day${daysLeft > 1 ? 's' : ''}. Decide whether to continue or cancel to avoid charges.`,
            action_text: 'Review Subscription',
            subscription_id: sub.id,
            category: sub.category || 'Other',
            confidence: 95,
            created_at: now.toISOString(),
          });
        }
      }
    });

    return recommendations;
  }

  private static getBudgetRecommendations(subscriptions: Subscription[], budget: Budget): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const now = new Date();

    // Budget exceeded warning
    if (budget.percentage_used >= 100) {
      const overage = budget.current_spend - budget.monthly_limit;
      recommendations.push({
        id: 'budget-exceeded',
        type: 'budget_warning',
        priority: 'high',
        title: 'Monthly budget exceeded',
        description: `You've exceeded your budget by $${overage.toFixed(2)}. Consider canceling unused subscriptions or adjusting your budget.`,
        potential_savings: overage,
        action_text: 'Review Budget',
        confidence: 100,
        created_at: now.toISOString(),
      });
    }
    // Budget approaching warning
    else if (budget.percentage_used >= 80) {
      const remaining = budget.monthly_limit - budget.current_spend;
      recommendations.push({
        id: 'budget-warning',
        type: 'budget_warning',
        priority: 'medium',
        title: 'Approaching budget limit',
        description: `You've used ${budget.percentage_used.toFixed(1)}% of your monthly budget. Only $${remaining.toFixed(2)} remaining.`,
        action_text: 'Review Spending',
        confidence: 90,
        created_at: now.toISOString(),
      });
    }

    return recommendations;
  }

  private static getCostSavingRecommendations(subscriptions: Subscription[]): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const now = new Date();

    subscriptions.forEach(sub => {
      // Suggest annual billing for monthly subscriptions
      if (sub.billing_cycle === 'monthly' && sub.cost >= 10) {
        const monthlyCost = sub.cost * 12;
        const estimatedAnnualCost = monthlyCost * 0.85; // Assume 15% discount
        const potentialSavings = monthlyCost - estimatedAnnualCost;

        if (potentialSavings >= 12) { // Only suggest if savings >= $12
          recommendations.push({
            id: `annual-billing-${sub.id}`,
            type: 'cost_saving',
            priority: 'medium',
            title: `Switch ${sub.name} to annual billing`,
            description: `Save up to $${potentialSavings.toFixed(2)} per year by switching to annual billing instead of monthly.`,
            potential_savings: potentialSavings,
            action_text: 'Check Annual Plans',
            subscription_id: sub.id,
            category: sub.category || 'Other',
            confidence: 75,
            created_at: now.toISOString(),
          });
        }
      }

      // Suggest cheaper alternatives for expensive subscriptions
      if (sub.cost >= 50) {
        const alternatives = this.getCheaperAlternatives(sub);
        if (alternatives.length > 0) {
          const potentialSavings = sub.cost * 0.3; // Assume 30% savings
          recommendations.push({
            id: `cheaper-alternative-${sub.id}`,
            type: 'cost_saving',
            priority: 'low',
            title: `Consider alternatives to ${sub.name}`,
            description: `You might save up to $${potentialSavings.toFixed(2)}/month with similar services like ${alternatives.join(', ')}.`,
            potential_savings: potentialSavings,
            action_text: 'Explore Alternatives',
            subscription_id: sub.id,
            category: sub.category || 'Other',
            confidence: 60,
            created_at: now.toISOString(),
          });
        }
      }
    });

    return recommendations;
  }

  private static getDuplicateServiceRecommendations(subscriptions: Subscription[]): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const now = new Date();
    const categoryGroups: { [key: string]: Subscription[] } = {};

    // Group subscriptions by category
    subscriptions.forEach(sub => {
      const category = sub.category || 'Other';
      if (!categoryGroups[category]) {
        categoryGroups[category] = [];
      }
      categoryGroups[category].push(sub);
    });

    // Look for potential duplicates in each category
    Object.entries(categoryGroups).forEach(([category, subs]) => {
      if (subs.length >= 2) {
        // Check for specific duplicate patterns
        const duplicates = this.findDuplicateServices(subs);
        
        duplicates.forEach(duplicate => {
          const totalCost = duplicate.services.reduce((sum, sub) => sum + sub.cost, 0);
          const cheapestService = duplicate.services.reduce((min, sub) => sub.cost < min.cost ? sub : min);
          const potentialSavings = totalCost - cheapestService.cost;

          recommendations.push({
            id: `duplicate-${duplicate.type}-${Date.now()}`,
            type: 'duplicate_service',
            priority: 'medium',
            title: `Multiple ${duplicate.type} subscriptions detected`,
            description: `You have ${duplicate.services.length} ${duplicate.type} services. Consider keeping only ${cheapestService.name} to save $${potentialSavings.toFixed(2)}/month.`,
            potential_savings: potentialSavings,
            action_text: 'Review Subscriptions',
            category: category,
            confidence: 80,
            created_at: now.toISOString(),
          });
        });
      }
    });

    return recommendations;
  }

  private static getUnusedServiceRecommendations(subscriptions: Subscription[]): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const now = new Date();
    const sixMonthsAgo = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);

    subscriptions.forEach(sub => {
      if (!sub.created_at) return;
      const createdDate = new Date(sub.created_at);
      
      // If subscription is old but still active, it might be unused
      if (createdDate < sixMonthsAgo && sub.is_active) {
        // Use heuristics to identify potentially unused services
        const unusedScore = this.calculateUnusedScore(sub);
        
        if (unusedScore >= 70) {
          recommendations.push({
            id: `unused-${sub.id}`,
            type: 'unused_service',
            priority: 'medium',
            title: `${sub.name} might be unused`,
            description: `You've had ${sub.name} for several months. If you're not using it regularly, consider canceling to save $${sub.cost.toFixed(2)}/${sub.billing_cycle}.`,
            potential_savings: sub.cost,
            action_text: 'Review Usage',
            subscription_id: sub.id,
            category: sub.category || 'Other',
            confidence: unusedScore,
            created_at: now.toISOString(),
          });
        }
      }
    });

    return recommendations;
  }

  private static getUpgradeRecommendations(subscriptions: Subscription[]): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const now = new Date();

    subscriptions.forEach(sub => {
      // Suggest upgrades for basic plans that might provide better value
      if (this.isBasicPlan(sub) && sub.cost <= 20) {
        const upgradeValue = this.calculateUpgradeValue(sub);
        
        if (upgradeValue.score >= 70) {
          recommendations.push({
            id: `upgrade-${sub.id}`,
            type: 'upgrade_opportunity',
            priority: 'low',
            title: `Consider upgrading ${sub.name}`,
            description: `${upgradeValue.reason} An upgrade might provide better value for your usage patterns.`,
            action_text: 'View Upgrade Options',
            subscription_id: sub.id,
            category: sub.category || 'Other',
            confidence: upgradeValue.score,
            created_at: now.toISOString(),
          });
        }
      }
    });

    return recommendations;
  }

  // Helper methods
  private static getCheaperAlternatives(subscription: Subscription): string[] {
    const alternatives: { [key: string]: string[] } = {
      'Entertainment': ['Netflix', 'Hulu', 'Disney+', 'Amazon Prime', 'Apple TV+'],
      'Software': ['Google Workspace', 'Microsoft 365', 'Notion', 'Airtable'],
      'Music': ['Spotify', 'Apple Music', 'YouTube Music', 'Amazon Music'],
      'Cloud Storage': ['Google Drive', 'Dropbox', 'iCloud', 'OneDrive'],
      'Design': ['Canva', 'Adobe Creative Cloud', 'Figma', 'Sketch'],
    };

    const categoryAlternatives = alternatives[subscription.category] || [];
    return categoryAlternatives.filter(alt => 
      !alt.toLowerCase().includes(subscription.name.toLowerCase().split(' ')[0])
    ).slice(0, 3);
  }

  private static findDuplicateServices(subscriptions: Subscription[]): Array<{type: string, services: Subscription[]}> {
    const duplicates: Array<{type: string, services: Subscription[]}> = [];
    
    // Define service type patterns
    const servicePatterns = {
      'streaming': ['netflix', 'hulu', 'disney', 'amazon prime', 'apple tv'],
      'music': ['spotify', 'apple music', 'youtube music', 'amazon music'],
      'cloud storage': ['google drive', 'dropbox', 'icloud', 'onedrive'],
      'productivity': ['microsoft 365', 'google workspace', 'notion', 'airtable'],
      'design': ['adobe', 'canva', 'figma', 'sketch'],
    };

    Object.entries(servicePatterns).forEach(([type, patterns]) => {
      const matchingServices = subscriptions.filter(sub =>
        patterns.some(pattern => sub.name.toLowerCase().includes(pattern))
      );

      if (matchingServices.length >= 2) {
        duplicates.push({ type, services: matchingServices });
      }
    });

    return duplicates;
  }

  private static calculateUnusedScore(subscription: Subscription): number {
    let score = 0;
    
    // Base score for old subscriptions
    if (!subscription.created_at) return 0;
    const createdDate = new Date(subscription.created_at);
    const monthsOld = (Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
    
    if (monthsOld >= 6) score += 30;
    if (monthsOld >= 12) score += 20;
    
    // Higher score for expensive services (more impact if unused)
    if (subscription.cost >= 20) score += 25;
    if (subscription.cost >= 50) score += 15;
    
    // Category-based scoring (some services more likely to be unused)
    const unusualCategories = ['Utilities', 'Business', 'Developer Tools'];
    if (subscription.category && unusualCategories.includes(subscription.category)) {
      score += 20;
    }
    
    return Math.min(score, 100);
  }

  private static isBasicPlan(subscription: Subscription): boolean {
    const basicKeywords = ['basic', 'starter', 'free', 'lite', 'essential'];
    return basicKeywords.some(keyword => 
      subscription.name.toLowerCase().includes(keyword)
    );
  }

  private static calculateUpgradeValue(subscription: Subscription): {score: number, reason: string} {
    let score = 0;
    let reason = '';
    
    if (subscription.cost <= 10) {
      score += 40;
      reason = 'Low-cost plans often have limitations that upgrades can address.';
    }
    
    if (subscription.category === 'Software' || subscription.category === 'Business') {
      score += 30;
      reason = 'Business tools often provide significant value improvements with upgrades.';
    }
    
    return { score: Math.min(score, 100), reason };
  }
}

export default AIRecommendationService;
