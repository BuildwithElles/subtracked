'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MetricCard } from '@/components/dashboard/metric-card';
import { BudgetProgress } from '@/components/dashboard/budget-progress';
import { Button } from '@/components/ui/button';
import { DollarSign, CreditCard, TrendingUp, Calendar, CheckCircle } from 'lucide-react';

export default function Dashboard() {
  const searchParams = useSearchParams();
  const [showOnboardingSuccess, setShowOnboardingSuccess] = useState(false);

  useEffect(() => {
    if (searchParams.get('onboarded') === 'true') {
      setShowOnboardingSuccess(true);
      // Hide success message after 8 seconds
      const timer = setTimeout(() => {
        setShowOnboardingSuccess(false);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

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
