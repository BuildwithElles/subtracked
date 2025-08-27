'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Brain, 
  TrendingDown, 
  AlertTriangle, 
  Clock, 
  Trash2, 
  Copy, 
  TrendingUp,
  DollarSign,
  Target,
  CheckCircle,
  X,
  RefreshCw,
  Lightbulb,
  Zap,
  Shield
} from 'lucide-react';

interface Recommendation {
  id: string;
  type: 'cost_saving' | 'budget_warning' | 'trial_ending' | 'unused_service' | 'duplicate_service' | 'upgrade_opportunity';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  potential_savings?: number;
  action_text: string;
  subscription_id?: string;
  category?: string;
  confidence: number;
  created_at: string;
}

interface RecommendationSummary {
  total_recommendations: number;
  high_priority: number;
  medium_priority: number;
  low_priority: number;
  total_potential_savings: number;
  categories: {
    cost_saving: number;
    budget_warning: number;
    trial_ending: number;
    unused_service: number;
    duplicate_service: number;
    upgrade_opportunity: number;
  };
}

interface Budget {
  monthly_limit: number;
  current_spend: number;
  percentage_used: number;
}

interface RecommendationsData {
  recommendations: Recommendation[];
  summary: RecommendationSummary;
  budget: Budget | null;
  generated_at: string;
}

export default function RecommendationsPage() {
  const [data, setData] = useState<RecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedRecommendations, setDismissedRecommendations] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const response = await fetch('/api/recommendations');
      
      if (!response.ok) {
        throw new Error('Failed to fetch recommendations');
      }

      const recommendationsData: RecommendationsData = await response.json();
      setData(recommendationsData);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recommendations');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRecommendationAction = async (recommendationId: string, action: 'dismiss' | 'accept' | 'remind_later') => {
    try {
      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recommendation_id: recommendationId,
          action,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to record action');
      }

      if (action === 'dismiss') {
        setDismissedRecommendations(prev => new Set(prev).add(recommendationId));
      }

    } catch (err) {
      console.error('Error recording recommendation action:', err);
    }
  };

  const getRecommendationIcon = (type: Recommendation['type']) => {
    switch (type) {
      case 'cost_saving':
        return TrendingDown;
      case 'budget_warning':
        return AlertTriangle;
      case 'trial_ending':
        return Clock;
      case 'unused_service':
        return Trash2;
      case 'duplicate_service':
        return Copy;
      case 'upgrade_opportunity':
        return TrendingUp;
      default:
        return Lightbulb;
    }
  };

  const getPriorityColor = (priority: Recommendation['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const getTypeColor = (type: Recommendation['type']) => {
    switch (type) {
      case 'cost_saving':
        return 'bg-green-100 text-green-800';
      case 'budget_warning':
        return 'bg-red-100 text-red-800';
      case 'trial_ending':
        return 'bg-orange-100 text-orange-800';
      case 'unused_service':
        return 'bg-gray-100 text-gray-800';
      case 'duplicate_service':
        return 'bg-purple-100 text-purple-800';
      case 'upgrade_opportunity':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Analyzing your subscriptions...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <CardTitle>Error Loading Recommendations</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => fetchRecommendations()} className="w-full">
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const visibleRecommendations = data?.recommendations.filter(rec => 
    !dismissedRecommendations.has(rec.id)
  ) || [];

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center space-x-3">
            <Brain className="h-8 w-8 text-purple-600" />
            <span>AI Recommendations</span>
          </h1>
          <p className="text-muted-foreground">
            Personalized insights to optimize your subscriptions and spending
          </p>
        </div>
        <Button 
          onClick={() => fetchRecommendations(true)} 
          disabled={refreshing}
          variant="outline"
        >
          {refreshing ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      {data && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Recommendations</CardTitle>
              <Lightbulb className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.summary.total_recommendations}</div>
              <p className="text-xs text-muted-foreground">
                {data.summary.high_priority} high priority
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Potential Savings</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${data.summary.total_potential_savings.toFixed(0)}
              </div>
              <p className="text-xs text-muted-foreground">Per month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cost Optimizations</CardTitle>
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.summary.categories.cost_saving}</div>
              <p className="text-xs text-muted-foreground">Available</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Urgent Actions</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {data.summary.categories.trial_ending + data.summary.categories.budget_warning}
              </div>
              <p className="text-xs text-muted-foreground">Need attention</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Budget Status */}
      {data?.budget && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Target className="h-5 w-5" />
              <span>Budget Analysis</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Limit</p>
                <p className="text-2xl font-bold">${data.budget.monthly_limit.toFixed(0)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Current Spend</p>
                <p className="text-2xl font-bold">${data.budget.current_spend.toFixed(0)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Usage</p>
                <p className="text-2xl font-bold">{data.budget.percentage_used.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Your Recommendations</h2>
          {dismissedRecommendations.size > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDismissedRecommendations(new Set())}
            >
              Show Dismissed ({dismissedRecommendations.size})
            </Button>
          )}
        </div>

        {visibleRecommendations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-semibold mb-2">All Caught Up!</h3>
              <p className="text-muted-foreground text-center">
                No new recommendations at this time. Your subscriptions look well optimized!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {visibleRecommendations.map((recommendation) => {
              const Icon = getRecommendationIcon(recommendation.type);
              
              return (
                <Card key={recommendation.id} className="relative">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        <div className="p-2 bg-gray-100 rounded-lg">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <CardTitle className="text-lg">{recommendation.title}</CardTitle>
                            <Badge className={getPriorityColor(recommendation.priority)}>
                              {recommendation.priority}
                            </Badge>
                            <Badge variant="secondary" className={getTypeColor(recommendation.type)}>
                              {recommendation.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <CardDescription className="text-base">
                            {recommendation.description}
                          </CardDescription>
                        </div>
                      </div>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRecommendationAction(recommendation.id, 'dismiss')}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {recommendation.potential_savings && (
                          <div className="flex items-center space-x-2 text-green-600">
                            <DollarSign className="h-4 w-4" />
                            <span className="font-medium">
                              Save ${recommendation.potential_savings.toFixed(0)}/month
                            </span>
                          </div>
                        )}
                        
                        <div className="flex items-center space-x-2 text-muted-foreground">
                          <Shield className="h-4 w-4" />
                          <span className="text-sm">
                            {recommendation.confidence}% confidence
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRecommendationAction(recommendation.id, 'remind_later')}
                        >
                          Remind Later
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleRecommendationAction(recommendation.id, 'accept')}
                        >
                          <Zap className="h-4 w-4 mr-2" />
                          {recommendation.action_text}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Info */}
      {data && (
        <div className="text-center text-sm text-muted-foreground">
          <p>
            Recommendations generated at {new Date(data.generated_at).toLocaleString()}
          </p>
          <p className="mt-1">
            AI analysis based on your subscription patterns and spending history
          </p>
        </div>
      )}
    </div>
  );
}

