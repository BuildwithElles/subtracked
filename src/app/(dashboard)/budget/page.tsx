'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { DollarSign, Target, TrendingUp, AlertTriangle, CheckCircle, Calendar, PieChart, BarChart3, TrendingDown } from 'lucide-react';

interface BudgetData {
  id?: string;
  monthly_limit: number;
  current_spend: number;
  remaining: number;
  percentage_used: number;
  created_at?: string;
  updated_at?: string;
}

interface BudgetResponse {
  budget: BudgetData;
  exists: boolean;
}

export default function BudgetPage() {
  const [budget, setBudget] = useState<BudgetData | null>(null);
  const [budgetExists, setBudgetExists] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [newBudgetLimit, setNewBudgetLimit] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [spendingTrends, setSpendingTrends] = useState<any[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<any[]>([]);
  const [historicalData, setHistoricalData] = useState<any[]>([]);

  // Fetch budget data on component mount
  useEffect(() => {
    fetchBudget();
    fetchAnalyticsData();
  }, []);

  const fetchBudget = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/budget');
      
      if (!response.ok) {
        throw new Error('Failed to fetch budget data');
      }

      const data: BudgetResponse = await response.json();
      setBudget(data.budget);
      setBudgetExists(data.exists);
      setNewBudgetLimit(data.budget.monthly_limit.toString());

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load budget');
      console.error('Budget fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAnalyticsData = async () => {
    try {
      // Simulate fetching analytics data - in real app, this would come from API
      const mockTrends = [
        { month: 'Jan', spending: 120, budget: 200 },
        { month: 'Feb', spending: 135, budget: 200 },
        { month: 'Mar', spending: 110, budget: 200 },
        { month: 'Apr', spending: 127.50, budget: 200 },
      ];
      
      const mockCategoryBreakdown = [
        { category: 'Entertainment', amount: 45.99, percentage: 36, color: '#8b5cf6' },
        { category: 'Software', amount: 29.99, percentage: 24, color: '#06b6d4' },
        { category: 'Music', amount: 19.99, percentage: 16, color: '#10b981' },
        { category: 'Cloud Storage', amount: 15.99, percentage: 12, color: '#f59e0b' },
        { category: 'Other', amount: 15.54, percentage: 12, color: '#6b7280' },
      ];
      
      const mockHistorical = [
        { date: '2024-01', budget: 180, actual: 165, saved: 15 },
        { date: '2024-02', budget: 180, actual: 190, saved: -10 },
        { date: '2024-03', budget: 200, actual: 175, saved: 25 },
        { date: '2024-04', budget: 200, actual: 127.50, saved: 72.50 },
      ];
      
      setSpendingTrends(mockTrends);
      setCategoryBreakdown(mockCategoryBreakdown);
      setHistoricalData(mockHistorical);
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
    }
  };

  const handleUpdateBudget = async () => {
    const budgetLimit = parseFloat(newBudgetLimit);
    
    if (isNaN(budgetLimit) || budgetLimit < 0) {
      setError('Please enter a valid budget amount');
      return;
    }

    try {
      setIsUpdating(true);
      setError(null);
      setSuccessMessage(null);

      const response = await fetch('/api/budget', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          monthly_limit: budgetLimit,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update budget');
      }

      const data = await response.json();
      setBudget(data.budget);
      setBudgetExists(true);
      setSuccessMessage(data.message);

      // Clear success message after 5 seconds
      setTimeout(() => setSuccessMessage(null), 5000);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update budget');
      console.error('Budget update error:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getBudgetStatus = () => {
    if (!budget) return null;
    
    if (budget.percentage_used >= 100) {
      return {
        status: 'exceeded',
        color: 'text-red-600',
        bgColor: 'bg-red-50 border-red-200',
        icon: AlertTriangle,
        message: `You've exceeded your budget by ${formatCurrency(budget.current_spend - budget.monthly_limit)}`,
      };
    } else if (budget.percentage_used >= 80) {
      return {
        status: 'warning',
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-50 border-yellow-200',
        icon: AlertTriangle,
        message: `You're approaching your budget limit with ${formatCurrency(budget.remaining)} remaining`,
      };
    } else {
      return {
        status: 'good',
        color: 'text-green-600',
        bgColor: 'bg-green-50 border-green-200',
        icon: CheckCircle,
        message: `You're on track with ${formatCurrency(budget.remaining)} remaining`,
      };
    }
  };

  const getProgressColor = () => {
    if (!budget) return '';
    if (budget.percentage_used >= 100) return 'bg-red-500';
    if (budget.percentage_used >= 80) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading budget information...</p>
          </div>
        </div>
      </div>
    );
  }

  const budgetStatus = getBudgetStatus();

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Budget Management</h1>
        <p className="text-muted-foreground">
          Set and track your monthly subscription budget
        </p>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <h3 className="text-sm font-medium text-green-800">Success</h3>
              <p className="text-sm text-green-700">{successMessage}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSuccessMessage(null)}
              className="text-green-600 hover:text-green-800"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setError(null)}
              className="text-red-600 hover:text-red-800"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {/* Budget Overview */}
      {budget && budgetExists && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Budget</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budget.monthly_limit)}</div>
              <p className="text-xs text-muted-foreground">Your monthly limit</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Spend</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budget.current_spend)}</div>
              <p className="text-xs text-muted-foreground">This month&apos;s total</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Remaining</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budget.remaining)}</div>
              <p className="text-xs text-muted-foreground">Available to spend</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Budget Progress */}
      {budget && budgetExists && (
        <Card>
          <CardHeader>
            <CardTitle>Budget Progress</CardTitle>
            <CardDescription>Your spending progress for this month</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress</span>
                <span className="font-medium">{budget.percentage_used}%</span>
              </div>
              <Progress 
                value={Math.min(budget.percentage_used, 100)} 
                className="h-3"
                indicatorClassName={getProgressColor()}
              />
            </div>

            {budgetStatus && (
              <div className={`p-4 rounded-lg border ${budgetStatus.bgColor}`}>
                <div className="flex items-center space-x-3">
                  <budgetStatus.icon className={`h-5 w-5 ${budgetStatus.color}`} />
                  <p className={`text-sm font-medium ${budgetStatus.color}`}>
                    {budgetStatus.message}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Enhanced Analytics */}
      {budget && budgetExists && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Spending Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5" />
                <span>Spending Trends</span>
              </CardTitle>
              <CardDescription>Your spending over the last 4 months</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {spendingTrends.map((trend, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{trend.month}</span>
                      <div className="flex items-center space-x-2">
                        <span className={`${trend.spending > trend.budget ? 'text-red-600' : 'text-green-600'}`}>
                          ${trend.spending.toFixed(0)}
                        </span>
                        <span className="text-muted-foreground">/ ${trend.budget}</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          trend.spending > trend.budget ? 'bg-red-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min((trend.spending / trend.budget) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <PieChart className="h-5 w-5" />
                <span>Category Breakdown</span>
              </CardTitle>
              <CardDescription>This month&apos;s spending by category</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {categoryBreakdown.map((category, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: category.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate">{category.category}</span>
                        <span className="text-sm text-muted-foreground">
                          ${category.amount.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <div className="w-full bg-gray-200 rounded-full h-1.5 mr-2">
                          <div 
                            className="h-1.5 rounded-full" 
                            style={{ 
                              width: `${category.percentage}%`, 
                              backgroundColor: category.color 
                            }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {category.percentage}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Historical Performance */}
      {budget && budgetExists && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="h-5 w-5" />
              <span>Budget Performance History</span>
            </CardTitle>
            <CardDescription>Track your budget performance over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-4 text-sm font-medium text-muted-foreground">
                <span>Month</span>
                <span>Budget</span>
                <span>Actual</span>
                <span>Saved</span>
              </div>
              {historicalData.map((data, index) => (
                <div key={index} className="grid grid-cols-4 gap-4 py-2 border-t">
                  <span className="text-sm font-medium">
                    {new Date(data.date + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </span>
                  <span className="text-sm">${data.budget.toFixed(0)}</span>
                  <span className={`text-sm ${data.actual > data.budget ? 'text-red-600' : 'text-green-600'}`}>
                    ${data.actual.toFixed(0)}
                  </span>
                  <span className={`text-sm font-medium ${data.saved >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {data.saved >= 0 ? '+' : ''}${data.saved.toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                <h4 className="font-medium text-blue-800">Performance Summary</h4>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-600">Average Monthly Savings:</span>
                  <span className="ml-2 font-medium text-blue-800">
                    ${(historicalData.reduce((sum, d) => sum + d.saved, 0) / historicalData.length).toFixed(0)}
                  </span>
                </div>
                <div>
                  <span className="text-blue-600">Total Saved:</span>
                  <span className="ml-2 font-medium text-blue-800">
                    ${historicalData.reduce((sum, d) => sum + (d.saved > 0 ? d.saved : 0), 0).toFixed(0)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Budget Settings */}
      <Card>
        <CardHeader>
          <CardTitle>
            {budgetExists ? 'Update Budget Limit' : 'Set Monthly Budget'}
          </CardTitle>
          <CardDescription>
            {budgetExists 
              ? 'Adjust your monthly spending limit' 
              : 'Set your first monthly budget to start tracking your spending'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="budget-limit">Monthly Budget Limit</Label>
            <div className="flex space-x-2">
              <Input
                id="budget-limit"
                type="number"
                step="0.01"
                min="0"
                value={newBudgetLimit}
                onChange={(e) => setNewBudgetLimit(e.target.value)}
                placeholder="Enter your monthly budget"
                disabled={isUpdating}
              />
              <Button 
                onClick={handleUpdateBudget}
                disabled={isUpdating || !newBudgetLimit}
              >
                {isUpdating ? 'Updating...' : (budgetExists ? 'Update Budget' : 'Set Budget')}
              </Button>
            </div>
          </div>

          {!budgetExists && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-700">
                <strong>Tip:</strong> Set a realistic monthly budget based on your income and expenses. 
                You can always adjust it later as your needs change.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Budget History/Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Budget Tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="p-3 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-sm mb-1">Track Regularly</h4>
              <p className="text-xs text-muted-foreground">
                Check your budget weekly to stay on track with your spending goals.
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-sm mb-1">Set Realistic Limits</h4>
              <p className="text-xs text-muted-foreground">
                Your budget should be challenging but achievable based on your income.
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-sm mb-1">Review Subscriptions</h4>
              <p className="text-xs text-muted-foreground">
                Regularly review your subscriptions to cancel unused services.
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-sm mb-1">Plan for Increases</h4>
              <p className="text-xs text-muted-foreground">
                Account for potential price increases when setting your budget.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

