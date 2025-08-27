'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MetricCard } from '@/components/dashboard/metric-card';
import { BudgetProgress } from '@/components/dashboard/budget-progress';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, CreditCard, TrendingUp, Calendar, CheckCircle, Sparkles, Mail, ArrowRight, Brain, Lightbulb } from 'lucide-react';

export default function Dashboard() {
  const searchParams = useSearchParams();
  const [showOnboardingSuccess, setShowOnboardingSuccess] = useState(false);
  const [pendingDetections, setPendingDetections] = useState(0);
  const [emailSyncStatus, setEmailSyncStatus] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recommendationsSummary, setRecommendationsSummary] = useState<any>(null);

  useEffect(() => {
    if (searchParams.get('onboarded') === 'true') {
      setShowOnboardingSuccess(true);
      // Hide success message after 8 seconds
      const timer = setTimeout(() => {
        setShowOnboardingSuccess(false);
      }, 8000);
      return () => clearTimeout(timer);
    }
    
    // Fetch email sync data
    fetchEmailSyncData();
    // Fetch AI recommendations
    fetchRecommendations();
  }, [searchParams]);

  const fetchEmailSyncData = async () => {
    try {
      // Fetch email sync status
      const syncResponse = await fetch('/api/email-sync');
      if (syncResponse.ok) {
        const syncData = await syncResponse.json();
        setEmailSyncStatus(syncData);
      }

      // Fetch pending detections count
      const detectionsResponse = await fetch('/api/detected-subscriptions?status=pending');
      if (detectionsResponse.ok) {
        const detectionsData = await detectionsResponse.json();
        setPendingDetections(detectionsData.count || 0);
      }
    } catch (error) {
      console.error('Failed to fetch email sync data:', error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch('/api/recommendations?limit=3');
      if (response.ok) {
        const data = await response.json();
        setRecommendations(data.recommendations || []);
        setRecommendationsSummary(data.summary || null);
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
    }
  };

  // Placeholder data - will be replaced with real data from API
  const mockData = {
    monthlySpend: 127.50,
    activeSubscriptions: 8,
    budgetLimit: 200,
    currentSpend: 127.50,
    trialCount: 2,
  };

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your subscriptions and spending
        </p>
      </div>

      {/* Onboarding Success Message */}
      {showOnboardingSuccess && (
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-800">
                🎉 Welcome to Subtracker!
              </h3>
              <p className="text-green-700 mt-1">
                Your account is all set up and ready to go. You can now start adding your subscriptions 
                and tracking your spending to stay within your budget.
              </p>
              <div className="mt-3 flex space-x-3">
                <Button 
                  size="sm" 
                  onClick={() => document.getElementById('add-subscription')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Add Your First Subscription
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowOnboardingSuccess(false)}
                >
                  Got it
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Monthly Spend"
          value={`$${mockData.monthlySpend.toFixed(2)}`}
          description="Current month total"
          icon={DollarSign}
          trend={{ value: 12.5, isPositive: false }}
        />
        <MetricCard
          title="Active Subscriptions"
          value={mockData.activeSubscriptions}
          description="Currently subscribed"
          icon={CreditCard}
        />
        <MetricCard
          title="Budget Usage"
          value={`${Math.round((mockData.currentSpend / mockData.budgetLimit) * 100)}%`}
          description="Of monthly budget"
          icon={TrendingUp}
          trend={{ value: 8.2, isPositive: false }}
        />
        <MetricCard
          title="Trials Ending"
          value={mockData.trialCount}
          description="In next 7 days"
          icon={Calendar}
        />
      </div>

      {/* Email Sync & Detected Subscriptions */}
      {(emailSyncStatus?.connected || pendingDetections > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {emailSyncStatus?.connected && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Mail className="h-5 w-5 mr-2" />
                  Email Sync Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Connected Account:</span>
                  <span className="text-sm font-medium">{emailSyncStatus.emailAddress}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Last Sync:</span>
                  <span className="text-sm">
                    {emailSyncStatus.lastSync 
                      ? new Date(emailSyncStatus.lastSync).toLocaleDateString()
                      : 'Never'
                    }
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status:</span>
                  <span className={`text-sm font-medium ${
                    emailSyncStatus.syncEnabled ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {emailSyncStatus.syncEnabled ? 'Active' : 'Paused'}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {pendingDetections > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Sparkles className="h-5 w-5 mr-2" />
                  Detected Subscriptions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-2xl font-bold text-purple-600">{pendingDetections}</p>
                <p className="text-sm text-muted-foreground">
                  New subscriptions found in your emails waiting for review
                </p>
                <Button size="sm" className="w-full" asChild>
                  <a href="/detected-subscriptions">
                    Review Detections
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </a>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Budget Progress */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <BudgetProgress
            budgetLimit={mockData.budgetLimit}
            currentSpend={mockData.currentSpend}
            currency="USD"
          />
        </div>
        
        {/* Quick Actions */}
        <div id="add-subscription" className="space-y-4">
          <h3 className="text-lg font-semibold">Quick Actions</h3>
          <div className="space-y-2">
            <button className="w-full p-3 text-left border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="font-medium">Add Subscription</div>
              <div className="text-sm text-muted-foreground">Track a new service</div>
            </button>
            <button className="w-full p-3 text-left border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="font-medium">Set Budget</div>
              <div className="text-sm text-muted-foreground">Update monthly limit</div>
            </button>
            <button className="w-full p-3 text-left border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="font-medium">View Analytics</div>
              <div className="text-sm text-muted-foreground">Spending insights</div>
            </button>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Brain className="h-5 w-5 text-purple-600" />
              <span>AI Recommendations</span>
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Personalized insights to optimize your subscriptions
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {recommendations.slice(0, 3).map((rec, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className="p-2 bg-white rounded-lg shadow-sm">
                  <Lightbulb className="h-4 w-4 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{rec.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                  {rec.potential_savings && (
                    <p className="text-xs text-green-600 font-medium mt-1">
                      💰 Save ${rec.potential_savings.toFixed(0)}/month
                    </p>
                  )}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground">
                {recommendationsSummary?.total_recommendations || 0} total recommendations available
              </p>
              <Button size="sm" variant="outline" asChild>
                <a href="/recommendations">
                  View All
                  <ArrowRight className="h-4 w-4 ml-2" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Subscriptions */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Recent Subscriptions</h3>
        <div className="border rounded-lg p-6 text-center text-muted-foreground">
          <p>No subscriptions yet</p>
          <p className="text-sm mt-1">Get started by adding your first subscription</p>
        </div>
      </div>
    </div>
  );
}
