'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Calendar, DollarSign, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

// Mock data for now - will be replaced with API calls
const mockSubscriptions = [
  {
    id: '1',
    name: 'Netflix',
    cost: 15.99,
    billing_cycle: 'monthly',
    next_billing_date: '2024-01-15',
    category: 'Entertainment',
    is_active: true,
    is_trial: false,
  },
  {
    id: '2', 
    name: 'Spotify Premium',
    cost: 9.99,
    billing_cycle: 'monthly',
    next_billing_date: '2024-01-20',
    category: 'Entertainment',
    is_active: true,
    is_trial: false,
  },
  {
    id: '3',
    name: 'Adobe Creative Cloud',
    cost: 52.99,
    billing_cycle: 'monthly',
    next_billing_date: '2024-01-25',
    category: 'Productivity',
    is_active: true,
    is_trial: true,
    trial_end_date: '2024-01-30',
  },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getDaysUntilBilling(dateString: string) {
  const today = new Date();
  const billingDate = new Date(dateString);
  const diffTime = billingDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

export default function SubscriptionsPage() {
  const searchParams = useSearchParams();
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  useEffect(() => {
    if (searchParams.get('created') === 'true') {
      setShowSuccessMessage(true);
      // Hide success message after 5 seconds
      const timer = setTimeout(() => {
        setShowSuccessMessage(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const totalMonthlySpend = mockSubscriptions
    .filter(sub => sub.is_active && sub.billing_cycle === 'monthly')
    .reduce((sum, sub) => sum + sub.cost, 0);

  const activeSubscriptions = mockSubscriptions.filter(sub => sub.is_active);
  const trialSubscriptions = mockSubscriptions.filter(sub => sub.is_trial && sub.is_active);

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-muted-foreground">
            Manage all your active subscriptions
          </p>
        </div>
        <Link href="/subscriptions/new">
          <Button className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Subscription
          </Button>
        </Link>
      </div>

      {/* Success Message */}
      {showSuccessMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <h3 className="text-sm font-medium text-green-800">
                Subscription Created Successfully
              </h3>
              <p className="text-sm text-green-700">
                Your new subscription has been added to your list.
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSuccessMessage(false)}
              className="text-green-600 hover:text-green-800"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Monthly</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalMonthlySpend)}</div>
            <p className="text-xs text-muted-foreground">
              From {activeSubscriptions.length} active subscriptions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeSubscriptions.length}</div>
            <p className="text-xs text-muted-foreground">
              Currently subscribed services
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Free Trials</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{trialSubscriptions.length}</div>
            <p className="text-xs text-muted-foreground">
              Active trial subscriptions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Subscriptions List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Your Subscriptions</h2>
        
        {mockSubscriptions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="text-center space-y-3">
                <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                  <Plus className="h-6 w-6 text-gray-400" />
                </div>
                <div>
                  <h3 className="text-lg font-medium">No subscriptions yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Get started by adding your first subscription
                  </p>
                </div>
                <Link href="/subscriptions/new">
                  <Button>Add Your First Subscription</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {mockSubscriptions.map((subscription) => {
              const daysUntilBilling = getDaysUntilBilling(subscription.next_billing_date);
              const isTrialEnding = subscription.is_trial && subscription.trial_end_date && 
                getDaysUntilBilling(subscription.trial_end_date) <= 7;

              return (
                <Card key={subscription.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                          <span className="text-lg font-semibold text-gray-600">
                            {subscription.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{subscription.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {subscription.category}
                            {subscription.is_trial && (
                              <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                                Trial
                              </span>
                            )}
                            {isTrialEnding && (
                              <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-800">
                                Trial Ending Soon
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      
                      <div className="text-right space-y-1">
                        <div className="text-2xl font-bold">
                          {formatCurrency(subscription.cost)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          per {subscription.billing_cycle.replace('ly', '')}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Next: {formatDate(subscription.next_billing_date)}
                          {daysUntilBilling <= 7 && daysUntilBilling > 0 && (
                            <span className="text-orange-600 font-medium">
                              {' '}({daysUntilBilling} days)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
