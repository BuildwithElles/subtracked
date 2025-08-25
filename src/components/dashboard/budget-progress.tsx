'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface BudgetProgressProps {
  budgetLimit: number;
  currentSpend: number;
  currency?: string;
  className?: string;
}

export function BudgetProgress({
  budgetLimit,
  currentSpend,
  currency = 'USD',
  className,
}: BudgetProgressProps) {
  const percentage = budgetLimit > 0 ? (currentSpend / budgetLimit) * 100 : 0;
  const remaining = Math.max(0, budgetLimit - currentSpend);
  
  // Determine status color based on usage
  const getStatusColor = () => {
    if (percentage >= 100) return 'text-red-600';
    if (percentage >= 80) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getProgressColor = () => {
    if (percentage >= 100) return 'bg-red-500';
    if (percentage >= 80) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader>
        <CardTitle className="text-lg">Monthly Budget</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className={cn('font-medium', getStatusColor())}>
              {Math.round(percentage)}%
            </span>
          </div>
          <Progress 
            value={Math.min(percentage, 100)} 
            className="h-2"
            indicatorClassName={getProgressColor()}
          />
        </div>

        {/* Budget Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Spent</p>
            <p className="font-semibold text-lg">
              {formatCurrency(currentSpend)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">
              {percentage >= 100 ? 'Over Budget' : 'Remaining'}
            </p>
            <p className={cn('font-semibold text-lg', getStatusColor())}>
              {percentage >= 100 
                ? formatCurrency(currentSpend - budgetLimit)
                : formatCurrency(remaining)
              }
            </p>
          </div>
        </div>

        {/* Budget Limit */}
        <div className="pt-2 border-t">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Budget Limit</span>
            <span className="font-medium">
              {formatCurrency(budgetLimit)}
            </span>
          </div>
        </div>

        {/* Status Message */}
        {percentage >= 100 && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700 font-medium">
              ⚠️ You&apos;ve exceeded your monthly budget
            </p>
          </div>
        )}
        {percentage >= 80 && percentage < 100 && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-700 font-medium">
              ⚠️ You&apos;re approaching your budget limit
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
