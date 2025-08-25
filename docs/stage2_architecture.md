    // If not in cache, fetch from database
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select(`
        *,
        categories (
          id,
          name,
          color,
          icon
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Cache the results for 5 minutes
    await cacheService.cacheUserSubscriptions(user.id, subscriptions || [], 300);

    return NextResponse.json({ 
      subscriptions: subscriptions || [],
      cached: false,
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validatedData = subscriptionSchema.parse(body);

    const subscriptionData = {
      ...validatedData,
      user_id: user.id,
      next_billing_date: new Date(validatedData.next_billing_date).toISOString().split('T')[0],
      trial_end_date: validatedData.is_trial && validatedData.trial_end_date 
        ? new Date(validatedData.trial_end_date).toISOString().split('T')[0]
        : null,
    };

    const { data: subscription, error } = await supabase
      .from('subscriptions')
      .insert([subscriptionData])
      .select(`
        *,
        categories (
          id,
          name,
          color,
          icon
        )
      `)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Invalidate cache after creating new subscription
    await cacheService.invalidateUserCache(user.id);

    return NextResponse.json({ subscription }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: 'Invalid data', 
        details: error.errors 
      }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}
```

### Performance Monitoring Hook (hooks/use-performance.ts)
```typescript
'use client';

import { useEffect, useCallback } from 'react';

interface PerformanceMetrics {
  navigationTiming: PerformanceNavigationTiming | null;
  paintTiming: { [key: string]: number };
  resourceTiming: PerformanceResourceTiming[];
}

interface UsePerformanceReturn {
  measurePageLoad: () => void;
  measureUserInteraction: (eventName: string, startTime?: number) => void;
  sendPerformanceData: (metrics: Partial<PerformanceMetrics>) => void;
}

export function usePerformance(): UsePerformanceReturn {
  const measurePageLoad = useCallback(() => {
    // Wait for page to fully load
    window.addEventListener('load', () => {
      setTimeout(() => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        const paintEntries = performance.getEntriesByType('paint');
        
        const paintTiming = paintEntries.reduce((acc, entry) => {
          acc[entry.name] = entry.startTime;
          return acc;
        }, {} as { [key: string]: number });

        const metrics: PerformanceMetrics = {
          navigationTiming: navigation,
          paintTiming,
          resourceTiming: performance.getEntriesByType('resource') as PerformanceResourceTiming[],
        };

        sendPerformanceData(metrics);
      }, 0);
    });
  }, []);

  const measureUserInteraction = useCallback((eventName: string, startTime?: number) => {
    const endTime = performance.now();
    const duration = startTime ? endTime - startTime : 0;

    // Send interaction timing
    if (typeof window !== 'undefined' && 'gtag' in window) {
      (window as any).gtag('event', 'timing_complete', {
        name: eventName,
        value: Math.round(duration),
      });
    }

    console.log(`Performance: ${eventName} took ${duration.toFixed(2)}ms`);
  }, []);

  const sendPerformanceData = useCallback((metrics: Partial<PerformanceMetrics>) => {
    // In production, send to analytics service
    if (process.env.NODE_ENV === 'development') {
      console.group('Performance Metrics');
      
      if (metrics.navigationTiming) {
        const { navigationTiming } = metrics;
        console.log('Page Load Time:', navigationTiming.loadEventEnd - navigationTiming.navigationStart);
        console.log('DOM Content Loaded:', navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart);
        console.log('First Byte:', navigationTiming.responseStart - navigationTiming.navigationStart);
      }
      
      if (metrics.paintTiming) {
        console.log('First Paint:', metrics.paintTiming['first-paint']);
        console.log('First Contentful Paint:', metrics.paintTiming['first-contentful-paint']);
      }
      
      console.groupEnd();
    }

    // Send to PostHog or other analytics service
    if (typeof window !== 'undefined' && (window as any).posthog) {
      (window as any).posthog.capture('performance_metrics', {
        ...metrics,
        url: window.location.pathname,
      });
    }
  }, []);

  useEffect(() => {
    measurePageLoad();
  }, [measurePageLoad]);

  return {
    measurePageLoad,
    measureUserInteraction,
    sendPerformanceData,
  };
}
```

## 6. Enhanced UI Components

### Smart Notification Center (components/notifications/notification-center.tsx)
```typescript
'use client';

import React, { useState, useEffect } from 'react';
import { Bell, X, Check, AlertTriangle, Calendar, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { createClient } from '@/lib/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface Notification {
  id: string;
  type: 'trial_ending' | 'budget_warning' | 'upcoming_charge' | 'budget_exceeded';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  related_subscription_id?: string;
}

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const supabase = createClient();

  useEffect(() => {
    fetchNotifications();
    
    // Listen for real-time notifications
    const handleNewNotification = (event: any) => {
      const notification = event.detail.new;
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
    };

    window.addEventListener('notification-received', handleNewNotification);
    return () => {
      window.removeEventListener('notification-received', handleNewNotification);
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      setNotifications(data || []);
      setUnreadCount(data?.filter(n => !n.is_read).length || 0);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to mark notification as read',
        variant: 'destructive',
      });
    }
  };

  const markAllAsRead = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (error) throw error;

      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);

      toast({
        title: 'Success',
        description: 'All notifications marked as read',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to mark all notifications as read',
        variant: 'destructive',
      });
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      toast({
        title: 'Success',
        description: 'Notification deleted',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete notification',
        variant: 'destructive',
      });
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'trial_ending':
        return <Calendar className="h-4 w-4 text-yellow-500" />;
      case 'budget_warning':
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'budget_exceeded':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'upcoming_charge':
        return <CreditCard className="h-4 w-4 text-blue-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent className="w-80" align="end">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={markAllAsRead}
              className="text-xs"
            >
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />
        
        <ScrollArea className="h-96">
          {loading ? (
            <div className="p-4 text-center text-sm text-gray-500">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-gray-500">
              No notifications yet
            </div>
          ) : (
            <div className="space-y-1">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 hover:bg-gray-50 cursor-pointer border-l-2 ${
                    notification.is_read 
                      ? 'border-transparent bg-gray-50' 
                      : 'border-blue-500 bg-blue-50'
                  }`}
                  onClick={() => !notification.is_read && markAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    {getNotificationIcon(notification.type)}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`text-sm font-medium ${
                          notification.is_read ? 'text-gray-600' : 'text-gray-900'
                        }`}>
                          {notification.title}
                        </p>
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(notification.id);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <p className={`text-xs mt-1 ${
                        notification.is_read ? 'text-gray-500' : 'text-gray-700'
                      }`}>
                        {notification.message}
                      </p>
                      
                      <p className="text-xs text-gray-400 mt-2">
                        {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    
                    {!notification.is_read && (
                      <div className="h-2 w-2 bg-blue-500 rounded-full mt-2" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        
        {notifications.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="justify-center">
              <span className="text-sm text-gray-500">View all notifications</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### Enhanced Budget Progress Component (components/dashboard/budget-progress.tsx)
```typescript
'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, TrendingUp, Target, Plus } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

interface BudgetProgressProps {
  currentSpend: number;
  monthlyLimit: number;
  currency?: string;
  previousMonthSpend?: number;
  projectedSpend?: number;
}

export function BudgetProgress({
  currentSpend,
  monthlyLimit,
  currency = 'USD',
  previousMonthSpend,
  projectedSpend,
}: BudgetProgressProps) {
  const percentage = monthlyLimit > 0 ? (currentSpend / monthlyLimit) * 100 : 0;
  const remaining = Math.max(monthlyLimit - currentSpend, 0);
  const isOverBudget = currentSpend > monthlyLimit;
  const isNearLimit = percentage >= 80 && percentage < 100;

  const getStatusColor = () => {
    if (isOverBudget) return 'text-red-600';
    if (isNearLimit) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getProgressColor = () => {
    if (isOverBudget) return 'bg-red-500';
    if (isNearLimit) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStatusBadge = () => {
    if (isOverBudget) {
      return (
        <Badge variant="destructive" className="flex items-center space-x-1">
          <AlertTriangle className="h-3 w-3" />
          <span>Over Budget</span>
        </Badge>
      );
    }
    if (isNearLimit) {
      return (
        <Badge variant="secondary" className="flex items-center space-x-1 bg-yellow-100 text-yellow-800">
          <AlertTriangle className="h-3 w-3" />
          <span>Near Limit</span>
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="flex items-center space-x-1 bg-green-100 text-green-800">
        <Target className="h-3 w-3" />
        <span>On Track</span>
      </Badge>
    );
  };

  const monthOverMonthChange = previousMonthSpend 
    ? ((currentSpend - previousMonthSpend) / previousMonthSpend) * 100
    : 0;

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Monthly Budget</CardTitle>
          {getStatusBadge()}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Main Progress Display */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Current Spend</span>
            <span className={getStatusColor()}>
              {formatCurrency(currentSpend, currency)} of {formatCurrency(monthlyLimit, currency)}
            </span>
          </div>
          
          <Progress 
            value={Math.min(percentage, 100)} 
            className="h-3"
            indicatorClassName={getProgressColor()}
          />
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{percentage.toFixed(1)}% used</span>
            <span>{formatCurrency(remaining, currency)} remaining</span>
          </div>
        </div>

        {/* Additional Metrics */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          {/* Month-over-Month Comparison */}
          {previousMonthSpend && (
            <div className="space-y-1">
              <div className="flex items-center space-x-1 text-xs text-gray-500">
                <TrendingUp className="h-3 w-3" />
                <span>vs Last Month</span>
              </div>
              <div className={`text-sm font-medium ${
                monthOverMonthChange > 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                {monthOverMonthChange > 0 ? '+' : ''}{monthOverMonthChange.toFixed(1)}%
              </div>
            </div>
          )}

          {/* Projected Spend */}
          {projectedSpend && (
            <div className="space-y-1">
              <div className="flex items-center space-x-1 text-xs text-gray-500">
                <Target className="h-3 w-3" />
                <span>Projected</span>
              </div>
              <div className={`text-sm font-medium ${
                projectedSpend > monthlyLimit ? 'text-red-600' : 'text-gray-900'
              }`}>
                {formatCurrency(projectedSpend, currency)}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          <Link href="/budget" className="flex-1">
            <Button variant="outline" size="sm" className="w-full">
              Adjust Budget
            </Button>
          </Link>
          
          <Link href="/subscriptions/new" className="flex-1">
            <Button size="sm" className="w-full">
              <Plus className="h-4 w-4 mr-1" />
              Add Subscription
            </Button>
          </Link>
        </div>

        {/* Warning Messages */}
        {isOverBudget && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium text-red-800">Budget Exceeded</span>
            </div>
            <p className="text-xs text-red-600 mt-1">
              You've exceeded your budget by {formatCurrency(currentSpend - monthlyLimit, currency)}. 
              Consider canceling unused subscriptions.
            </p>
          </div>
        )}

        {isNearLimit && !isOverBudget && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="text-sm font-medium text-yellow-800">Approaching Budget Limit</span>
            </div>
            <p className="text-xs text-yellow-600 mt-1">
              You're close to your budget limit. Monitor upcoming charges carefully.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

## 7. Enhanced Package.json & Dependencies

### Updated Package.json (package.json additions)
```json
{
  "dependencies": {
    // Stage 1 dependencies remain...
    
    // Stage 2 additions:
    "resend": "^2.0.0",
    "@react-email/components": "^0.0.12",
    "react-email": "^1.9.5",
    "@upstash/redis": "^1.25.1",
    "date-fns": "^2.30.0",
    "recharts": "^2.8.0",
    "@radix-ui/react-scroll-area": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-progress": "^1.0.3"
  },
  "devDependencies": {
    // Stage 1 devDependencies remain...
    
    // Stage 2 additions:
    "@types/react-email": "^1.0.0"
  },
  "scripts": {
    // Stage 1 scripts remain...
    
    // Stage 2 additions:
    "email:dev": "email dev",
    "email:build": "email export",
    "email:preview": "email preview",
    "functions:deploy": "supabase functions deploy",
    "functions:serve": "supabase functions serve",
    "cache:clear": "node scripts/clear-cache.js",
    "analytics:test": "node scripts/test-analytics.js"
  }
}
```

## 8. Testing Enhancements

### Advanced E2E Tests (tests/e2e/notifications.spec.ts)
```typescript
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

test.describe('Notifications System', () => {
  let supabase: any;

  test.beforeAll(() => {
    supabase = createClient(supabaseUrl, supabaseKey);
  });

  test.beforeEach(async ({ page }) => {
    // Login as test user
    await page.goto('/login');
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.click('[data-testid="login-button"]');
    await expect(page).toHaveURL('/dashboard');
  });

  test('should display trial ending notification', async ({ page }) => {
    // Create a trial subscription ending in 3 days
    const trialEndDate = new Date();
    trialEndDate.setDate(trialEndDate.getDate() + 3);

    await supabase.from('subscriptions').insert({
      user_id: 'test-user-id',
      name: 'Test Trial Service',
      cost: 9.99,
      billing_cycle: 'monthly',
      next_billing_date: trialEndDate.toISOString().split('T')[0],
      is_trial: true,
      trial_end_date: trialEndDate.toISOString().split('T')[0],
    });

    // Trigger notification creation (this would normally be done by cron job)
    await supabase.from('notifications').insert({
      user_id: 'test-user-id',
      type: 'trial_ending',
      title: 'Trial ending in 3 days',
      message: 'Your Test Trial Service trial ends on ' + trialEndDate.toDateString(),
    });

    // Refresh page to see notification
    await page.reload();

    // Check notification bell shows unread count
    await expect(page.locator('[data-testid="notification-bell"]')).toContainText('1');

    // Click notification bell
    await page.click('[data-testid="notification-bell"]');

    // Verify notification appears
    await expect(page.locator('[data-testid="notification-item"]')).toContainText('Trial ending in 3 days');
    await expect(page.locator('[data-testid="notification-item"]')).toContainText('Test Trial Service');
  });

  test('should send budget warning when approaching limit', async ({ page }) => {
    // Set user budget to $50
    await supabase.from('budgets').upsert({
      user_id: 'test-user-id',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      monthly_limit: 50.00,
      current_spend: 42.00, // 84% of budget
    });

    // Navigate to budget page
    await page.click('[data-testid="nav-budget"]');

    // Verify budget warning is displayed
    await expect(page.locator('[data-testid="budget-warning"]')).toBeVisible();
    await expect(page.locator('[data-testid="budget-warning"]')).toContainText('Approaching Budget Limit');
  });

  test('should mark notification as read when clicked', async ({ page }) => {
    // Create unread notification
    await supabase.from('notifications').insert({
      user_id: 'test-user-id',
      type: 'upcoming_charge',
      title: 'Upcoming charges',
      message: 'You have 3 subscriptions charging this week',
      is_read: false,
    });

    await page.reload();

    // Notification bell should show unread count
    await expect(page.locator('[data-testid="notification-bell"]')).toContainText('1');

    // Click notification bell
    await page.click('[data-testid="notification-bell"]');

    // Click on the notification
    await page.click('[data-testid="notification-item"]');

    // Notification should be marked as read (bell count should disappear)
    await expect(page.locator('[data-testid="notification-bell"]')).not.toContainText('1');
  });

  test.afterEach(async () => {
    // Cleanup test data
    await supabase.from('notifications').delete().eq('user_id', 'test-user-id');
    await supabase.from('subscriptions').delete().eq('user_id', 'test-user-id');
    await supabase.from('budgets').delete().eq('user_id', 'test-user-id');
  });
});
```

## 9. Stage 2 Summary

### What We've Added in Stage 2

✅ **Email & Notification System**
- Complete email template system with React Email
- Resend integration for reliable email delivery
- In-app notification center with real-time updates
- Smart notification scheduling based on user preferences

✅ **Background Jobs & Automation**
- Supabase Edge Functions for scheduled tasks
- Daily notification processing (trials, budget warnings, upcoming charges)
- Database triggers for real-time budget updates
- Automated cleanup of old notifications

✅ **Real-time Features**
- WebSocket integration for live dashboard updates
- Real-time notification delivery
- Live budget progress updates
- Subscription change notifications

✅ **Advanced Analytics**
- Spending trend analysis with interactive charts
- Category breakdown with pie charts
- Subscription insights and recommendations
- Performance metrics and monitoring

✅ **Performance Optimization**
- Redis caching for frequently accessed data
- Optimized API routes with cache invalidation
- Performance monitoring and metrics
- Bundle optimization strategies

✅ **Enhanced UI Components**
- Smart notification center with read/unread states
- Advanced budget progress with warnings
- Interactive analytics dashboard
- Real-time status indicators

### Key Features Now Available
- **Proactive Intelligence**: Users get timely alerts about trials ending, budget limits, and upcoming charges
- **Real-time Experience**: Dashboard updates live as users make changes
- **Performance**: Fast loading times with intelligent caching
- **Advanced Analytics**: Users can see spending trends and category breakdowns
### Key Features Now Available
- **Proactive Intelligence**: Users get timely alerts about trials ending, budget limits, and upcoming charges
- **Real-time Experience**: Dashboard updates live as users make changes
- **Performance**: Fast loading times with intelligent caching
- **Advanced Analytics**: Users can see spending trends and category breakdowns
- **Professional Email System**: Branded email notifications with proper templates
- **Smart Budgeting**: Automatic budget tracking with intelligent warnings

### Development Commands for Stage 2

```bash
# Email Development
npm run email:dev          # Start email template development server
npm run email:preview      # Preview email templates
npm run email:build        # Build email templates

# Supabase Edge Functions
npm run functions:serve    # Serve functions locally
npm run functions:deploy   # Deploy functions to Supabase
supabase functions new notification-processor  # Create new function

# Caching & Performance
npm run cache:clear        # Clear Redis cache
npm run analytics:test     # Test analytics queries

# Database Operations
npm run db:migrate         # Apply new migrations
npm run db:types          # Update TypeScript types

# Testing
npm run test:e2e          # Run enhanced E2E tests
npm run test:notifications # Test notification system
```

### Configuration Files Added

```
📧 Email Templates: lib/email/templates/
⚡ Background Jobs: supabase/functions/
🔄 Real-time: lib/realtime/context.tsx
📊 Analytics: hooks/use-analytics.ts
⚡ Caching: lib/cache/redis.ts
🔔 Notifications: components/notifications/
```

### Database Enhancements

```sql
-- New triggers for real-time budget updates
-- Scheduled jobs via pg_cron for daily notifications
-- Enhanced notification types and tracking
-- Performance indexes for analytics queries
```

## 10. Stage 2 Testing & Deployment

### Deployment Checklist

```bash
# Environment Variables to Add
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@subtracker.com
REDIS_URL=your_redis_url
REDIS_PASSWORD=your_redis_password
CRON_SECRET=your_secure_cron_secret
NEXT_PUBLIC_ENABLE_REALTIME=true
NEXT_PUBLIC_APP_URL=https://your-domain.com

# Supabase Configuration
- Deploy Edge Functions
- Set up pg_cron extension
- Configure email domain authentication
- Enable real-time subscriptions

# Monitoring Setup
- Configure Sentry for error tracking
- Set up performance monitoring
- Enable Redis monitoring
- Configure email delivery tracking
```

### Performance Benchmarks

Stage 2 targets:
- **Dashboard Load**: < 1.5 seconds (improved from 2s)
- **Real-time Updates**: < 100ms latency
- **Email Delivery**: < 30 seconds for notifications
- **Cache Hit Rate**: > 80% for frequently accessed data
- **Background Jobs**: Process all daily notifications in < 5 minutes

### Stage 2 Complete! 🎉

Your Subtracker application now includes:

🧠 **Intelligence**: Smart notifications and proactive alerts
⚡ **Performance**: Optimized with caching and real-time updates  
📊 **Analytics**: Advanced insights and trend analysis
📧 **Communication**: Professional email system
🔄 **Automation**: Background job processing
📱 **UX**: Enhanced user interface with real-time features

The application is now a comprehensive subscription management platform that actively helps users manage their spending through intelligent alerts, real-time updates, and detailed analytics.

---

## Ready for Stage 3?

Stage 3 will add:
- **Team Collaboration**: Multi-user workspaces with role-based permissions
- **Production Polish**: Advanced security, monitoring, and deployment
- **International Support**: Multi-language and multi-currency
- **PWA Features**: Offline functionality and push notifications
- **Advanced Integrations**: API access and third-party connections

When ready, request **Stage 3** for the final production-ready architecture!# Subtracker Stage 2 Architecture - Intelligence & User Experience

## Stage 2 Overview

Building on the solid foundation from Stage 1, Stage 2 transforms Subtracker into an intelligent subscription management platform with proactive notifications, real-time updates, advanced analytics, and optimized performance.

## 1. Email & Notification System

### Enhanced Environment Variables (.env.local additions)
```bash
# Stage 1 variables remain the same...

# Email Service (Resend)
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@subtracker.com

# Background Jobs
CRON_SECRET=your_secure_cron_secret_key

# Redis Cache (for performance)
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your_redis_password

# Real-time Features
NEXT_PUBLIC_ENABLE_REALTIME=true

# Email Templates
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Email Service Configuration (lib/email/resend.ts)
```typescript
import { Resend } from 'resend';

if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY environment variable is required');
}

export const resend = new Resend(process.env.RESEND_API_KEY);

export const EMAIL_CONFIG = {
  from: process.env.RESEND_FROM_EMAIL || 'noreply@subtracker.com',
  replyTo: 'support@subtracker.com',
} as const;
```

### Email Templates (lib/email/templates/)

#### Trial Ending Template (lib/email/templates/trial-ending.tsx)
```typescript
import {
  Html,
  Body,
  Container,
  Text,
  Button,
  Heading,
  Hr,
  Section,
  Preview,
} from '@react-email/components';
import { formatDate } from '@/lib/utils';

interface TrialEndingEmailProps {
  userName: string;
  subscriptionName: string;
  trialEndDate: string;
  cost: number;
  currency: string;
  manageUrl: string;
}

export function TrialEndingEmail({
  userName,
  subscriptionName,
  trialEndDate,
  cost,
  currency,
  manageUrl,
}: TrialEndingEmailProps) {
  const daysLeft = Math.ceil(
    (new Date(trialEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Html>
      <Preview>Your {subscriptionName} trial ends in {daysLeft} day{daysLeft !== 1 ? 's' : ''}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Trial Ending Soon</Heading>
          
          <Text style={text}>Hi {userName},</Text>
          
          <Text style={text}>
            Your free trial for <strong>{subscriptionName}</strong> is ending soon.
          </Text>

          <Section style={alertBox}>
            <Text style={alertText}>
              <strong>Trial ends:</strong> {formatDate(trialEndDate)} ({daysLeft} day{daysLeft !== 1 ? 's' : ''} left)
            </Text>
            <Text style={alertText}>
              <strong>Next charge:</strong> {currency === 'USD' ? '$' : currency}{cost.toFixed(2)}
            </Text>
          </Section>

          <Text style={text}>
            If you want to continue using {subscriptionName}, no action is needed. 
            You'll be charged automatically when your trial ends.
          </Text>

          <Text style={text}>
            To cancel or modify your subscription:
          </Text>

          <Section style={buttonContainer}>
            <Button style={button} href={manageUrl}>
              Manage Subscription
            </Button>
          </Section>

          <Hr style={hr} />
          
          <Text style={footer}>
            This notification was sent from Subtracker. 
            You can update your notification preferences in your account settings.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// Email styles
const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
};

const h1 = {
  color: '#333',
  fontSize: '24px',
  fontWeight: 'bold',
  margin: '40px 0',
  padding: '0',
  textAlign: 'center' as const,
};

const text = {
  color: '#333',
  fontSize: '16px',
  margin: '24px 0',
  padding: '0 40px',
};

const alertBox = {
  backgroundColor: '#fef3c7',
  border: '1px solid #f59e0b',
  borderRadius: '8px',
  margin: '32px 40px',
  padding: '16px',
};

const alertText = {
  color: '#92400e',
  fontSize: '16px',
  margin: '8px 0',
};

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '32px 0',
};

const button = {
  backgroundColor: '#6366f1',
  borderRadius: '8px',
  color: '#ffffff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  width: '200px',
  padding: '12px 0',
};

const hr = {
  borderColor: '#e6e6e6',
  margin: '40px 0',
};

const footer = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
  padding: '0 40px',
};
```

#### Budget Warning Template (lib/email/templates/budget-warning.tsx)
```typescript
import {
  Html,
  Body,
  Container,
  Text,
  Button,
  Heading,
  Hr,
  Section,
  Preview,
} from '@react-email/components';
import { formatCurrency } from '@/lib/utils';

interface BudgetWarningEmailProps {
  userName: string;
  currentSpend: number;
  budgetLimit: number;
  currency: string;
  percentageUsed: number;
  manageUrl: string;
  isOverBudget: boolean;
}

export function BudgetWarningEmail({
  userName,
  currentSpend,
  budgetLimit,
  currency,
  percentageUsed,
  manageUrl,
  isOverBudget,
}: BudgetWarningEmailProps) {
  const warningType = isOverBudget ? 'exceeded' : 'approaching';
  const remaining = Math.max(budgetLimit - currentSpend, 0);

  return (
    <Html>
      <Preview>
        You've {warningType} your monthly subscription budget ({percentageUsed.toFixed(0)}%)
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>
            Budget {isOverBudget ? 'Exceeded' : 'Warning'}
          </Heading>
          
          <Text style={text}>Hi {userName},</Text>
          
          <Text style={text}>
            You've {warningType} your monthly subscription budget of {formatCurrency(budgetLimit, currency)}.
          </Text>

          <Section style={isOverBudget ? dangerBox : warningBox}>
            <Text style={isOverBudget ? dangerText : warningText}>
              <strong>Current spending:</strong> {formatCurrency(currentSpend, currency)}
            </Text>
            <Text style={isOverBudget ? dangerText : warningText}>
              <strong>Budget limit:</strong> {formatCurrency(budgetLimit, currency)}
            </Text>
            <Text style={isOverBudget ? dangerText : warningText}>
              <strong>Budget used:</strong> {percentageUsed.toFixed(1)}%
            </Text>
            {!isOverBudget && (
              <Text style={warningText}>
                <strong>Remaining:</strong> {formatCurrency(remaining, currency)}
              </Text>
            )}
          </Section>

          <Text style={text}>
            {isOverBudget 
              ? 'Consider reviewing your subscriptions to reduce monthly spending.'
              : 'You might want to review your upcoming charges and consider pausing or canceling unnecessary subscriptions.'
            }
          </Text>

          <Section style={buttonContainer}>
            <Button style={button} href={manageUrl}>
              Review Subscriptions
            </Button>
          </Section>

          <Hr style={hr} />
          
          <Text style={footer}>
            You can adjust your budget limits and notification preferences in your account settings.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// Additional styles for budget warnings
const warningBox = {
  backgroundColor: '#fef3c7',
  border: '1px solid #f59e0b',
  borderRadius: '8px',
  margin: '32px 40px',
  padding: '16px',
};

const dangerBox = {
  backgroundColor: '#fee2e2',
  border: '1px solid #ef4444',
  borderRadius: '8px',
  margin: '32px 40px',
  padding: '16px',
};

const warningText = {
  color: '#92400e',
  fontSize: '16px',
  margin: '8px 0',
};

const dangerText = {
  color: '#dc2626',
  fontSize: '16px',
  margin: '8px 0',
};

// Reuse other styles from trial-ending.tsx
const main = { /* same as above */ };
const container = { /* same as above */ };
// ... other shared styles
```

### Email Service Functions (lib/email/service.ts)
```typescript
import { resend, EMAIL_CONFIG } from './resend';
import { TrialEndingEmail } from './templates/trial-ending';
import { BudgetWarningEmail } from './templates/budget-warning';
import { UpcomingChargesEmail } from './templates/upcoming-charges';

export interface SendTrialEndingEmailParams {
  to: string;
  userName: string;
  subscriptionName: string;
  trialEndDate: string;
  cost: number;
  currency: string;
}

export interface SendBudgetWarningEmailParams {
  to: string;
  userName: string;
  currentSpend: number;
  budgetLimit: number;
  currency: string;
  percentageUsed: number;
  isOverBudget: boolean;
}

export interface SendUpcomingChargesEmailParams {
  to: string;
  userName: string;
  upcomingCharges: Array<{
    name: string;
    cost: number;
    currency: string;
    billingDate: string;
  }>;
  totalAmount: number;
}

class EmailService {
  private getManageUrl(path: string = '/subscriptions'): string {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return `${baseUrl}${path}`;
  }

  async sendTrialEndingEmail(params: SendTrialEndingEmailParams) {
    try {
      const { data, error } = await resend.emails.send({
        from: EMAIL_CONFIG.from,
        to: params.to,
        replyTo: EMAIL_CONFIG.replyTo,
        subject: `Your ${params.subscriptionName} trial ends soon`,
        react: TrialEndingEmail({
          ...params,
          manageUrl: this.getManageUrl('/subscriptions'),
        }),
      });

      if (error) {
        console.error('Failed to send trial ending email:', error);
        throw new Error(`Email send failed: ${error.message}`);
      }

      console.log('Trial ending email sent:', data?.id);
      return { success: true, id: data?.id };
    } catch (error) {
      console.error('Email service error:', error);
      throw error;
    }
  }

  async sendBudgetWarningEmail(params: SendBudgetWarningEmailParams) {
    try {
      const subject = params.isOverBudget 
        ? 'Budget exceeded - Review your subscriptions'
        : 'Budget warning - Approaching your limit';

      const { data, error } = await resend.emails.send({
        from: EMAIL_CONFIG.from,
        to: params.to,
        replyTo: EMAIL_CONFIG.replyTo,
        subject,
        react: BudgetWarningEmail({
          ...params,
          manageUrl: this.getManageUrl('/budget'),
        }),
      });

      if (error) {
        console.error('Failed to send budget warning email:', error);
        throw new Error(`Email send failed: ${error.message}`);
      }

      console.log('Budget warning email sent:', data?.id);
      return { success: true, id: data?.id };
    } catch (error) {
      console.error('Email service error:', error);
      throw error;
    }
  }

  async sendUpcomingChargesEmail(params: SendUpcomingChargesEmailParams) {
    try {
      const { data, error } = await resend.emails.send({
        from: EMAIL_CONFIG.from,
        to: params.to,
        replyTo: EMAIL_CONFIG.replyTo,
        subject: 'Upcoming subscription charges - Next 7 days',
        react: UpcomingChargesEmail({
          ...params,
          manageUrl: this.getManageUrl('/subscriptions'),
        }),
      });

      if (error) {
        console.error('Failed to send upcoming charges email:', error);
        throw new Error(`Email send failed: ${error.message}`);
      }

      console.log('Upcoming charges email sent:', data?.id);
      return { success: true, id: data?.id };
    } catch (error) {
      console.error('Email service error:', error);
      throw error;
    }
  }

  async sendTestEmail(to: string) {
    try {
      const { data, error } = await resend.emails.send({
        from: EMAIL_CONFIG.from,
        to,
        subject: 'Test email from Subtracker',
        html: '<p>This is a test email to verify your email configuration.</p>',
      });

      if (error) {
        throw new Error(`Test email failed: ${error.message}`);
      }

      return { success: true, id: data?.id };
    } catch (error) {
      console.error('Test email error:', error);
      throw error;
    }
  }
}

export const emailService = new EmailService();
```

## 2. Background Jobs & Automation

### Supabase Edge Functions Structure
```
supabase/functions/
├── shared/                           # Shared utilities
│   ├── database.ts                   # Database connection helper
│   ├── email-service.ts              # Email service wrapper
│   ├── types.ts                      # Shared types
│   └── utils.ts                      # Utility functions
├── daily-notifications/              # Daily notification processor
│   └── index.ts
├── trial-alerts/                     # Trial ending alerts
│   └── index.ts
├── budget-checks/                    # Budget monitoring
│   └── index.ts
├── upcoming-charges/                 # Weekly charge notifications
│   └── index.ts
└── cleanup-notifications/            # Clean up old notifications
    └── index.ts
```

### Daily Notifications Edge Function (supabase/functions/daily-notifications/index.ts)
```typescript
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../shared/cors.ts';
import { emailService } from '../shared/email-service.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface ProcessingResult {
  trialsProcessed: number;
  budgetWarningsSent: number;
  upcomingChargesSent: number;
  errors: string[];
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Verify cron secret
    const cronSecret = req.headers.get('authorization')?.replace('Bearer ', '');
    if (cronSecret !== Deno.env.get('CRON_SECRET')) {
      return new Response('Unauthorized', { status: 401 });
    }

    const result: ProcessingResult = {
      trialsProcessed: 0,
      budgetWarningsSent: 0,
      upcomingChargesSent: 0,
      errors: [],
    };

    // Process trial ending notifications
    await processTrialEndingNotifications(result);

    // Process budget warnings
    await processBudgetWarnings(result);

    // Process upcoming charges
    await processUpcomingCharges(result);

    console.log('Daily notifications completed:', result);

    return new Response(JSON.stringify({
      success: true,
      processed: result,
      timestamp: new Date().toISOString(),
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Daily notifications error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function processTrialEndingNotifications(result: ProcessingResult) {
  const today = new Date();
  const alertDays = [7, 3, 1]; // Alert 7, 3, and 1 days before trial end

  for (const days of alertDays) {
    const alertDate = new Date(today);
    alertDate.setDate(today.getDate() + days);
    const alertDateStr = alertDate.toISOString().split('T')[0];

    // Find subscriptions with trials ending on this date
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select(`
        id,
        name,
        cost,
        currency,
        trial_end_date,
        users!inner (
          id,
          email,
          full_name
        )
      `)
      .eq('is_trial', true)
      .eq('is_active', true)
      .eq('trial_end_date', alertDateStr);

    if (error) {
      result.errors.push(`Trial query error: ${error.message}`);
      continue;
    }

    for (const subscription of subscriptions || []) {
      try {
        // Check if we already sent this notification
        const { data: existingNotification } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', subscription.users.id)
          .eq('type', 'trial_ending')
          .eq('related_subscription_id', subscription.id)
          .gte('created_at', today.toISOString().split('T')[0])
          .single();

        if (existingNotification) {
          continue; // Already sent today
        }

        // Send email notification
        await emailService.sendTrialEndingEmail({
          to: subscription.users.email,
          userName: subscription.users.full_name || 'there',
          subscriptionName: subscription.name,
          trialEndDate: subscription.trial_end_date,
          cost: subscription.cost,
          currency: subscription.currency,
        });

        // Create in-app notification
        await supabase.from('notifications').insert({
          user_id: subscription.users.id,
          type: 'trial_ending',
          title: `Trial ending in ${days} day${days !== 1 ? 's' : ''}`,
          message: `Your ${subscription.name} trial ends on ${subscription.trial_end_date}. You'll be charged $${subscription.cost} if you don't cancel.`,
          related_subscription_id: subscription.id,
        });

        result.trialsProcessed++;
      } catch (error) {
        result.errors.push(`Trial notification error for ${subscription.name}: ${error.message}`);
      }
    }
  }
}

async function processBudgetWarnings(result: ProcessingResult) {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  // Get users with budgets and their current spending
  const { data: budgets, error } = await supabase
    .from('budgets')
    .select(`
      *,
      users!inner (
        id,
        email,
        full_name
      )
    `)
    .eq('month', currentMonth)
    .eq('year', currentYear);

  if (error) {
    result.errors.push(`Budget query error: ${error.message}`);
    return;
  }

  for (const budget of budgets || []) {
    try {
      // Calculate current month's spending
      const { data: subscriptions } = await supabase
        .from('subscriptions')
        .select('cost, billing_cycle')
        .eq('user_id', budget.user_id)
        .eq('is_active', true);

      const monthlyTotal = subscriptions?.reduce((total, sub) => {
        return total + calculateMonthlyCost(sub.cost, sub.billing_cycle);
      }, 0) || 0;

      const percentageUsed = (monthlyTotal / budget.monthly_limit) * 100;

      // Update budget with current spend
      await supabase
        .from('budgets')
        .update({ current_spend: monthlyTotal })
        .eq('id', budget.id);

      // Check if we should send warnings
      const shouldWarnAt80 = percentageUsed >= 80 && percentageUsed < 100;
      const shouldWarnAt100 = percentageUsed >= 100;

      if (shouldWarnAt80 || shouldWarnAt100) {
        const notificationType = shouldWarnAt100 ? 'budget_exceeded' : 'budget_warning';
        
        // Check if we already sent this type of notification today
        const today = new Date().toISOString().split('T')[0];
        const { data: existingNotification } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', budget.user_id)
          .eq('type', notificationType)
          .gte('created_at', today)
          .single();

        if (!existingNotification) {
          // Send email notification
          await emailService.sendBudgetWarningEmail({
            to: budget.users.email,
            userName: budget.users.full_name || 'there',
            currentSpend: monthlyTotal,
            budgetLimit: budget.monthly_limit,
            currency: 'USD', // TODO: Get from user preferences
            percentageUsed,
            isOverBudget: shouldWarnAt100,
          });

          // Create in-app notification
          await supabase.from('notifications').insert({
            user_id: budget.user_id,
            type: notificationType,
            title: shouldWarnAt100 ? 'Budget Exceeded' : 'Budget Warning',
            message: shouldWarnAt100 
              ? `You've exceeded your monthly budget by $${(monthlyTotal - budget.monthly_limit).toFixed(2)}`
              : `You've used ${percentageUsed.toFixed(0)}% of your monthly budget`,
          });

          result.budgetWarningsSent++;
        }
      }
    } catch (error) {
      result.errors.push(`Budget warning error for user ${budget.user_id}: ${error.message}`);
    }
  }
}

async function processUpcomingCharges(result: ProcessingResult) {
  const today = new Date();
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);
  
  const nextWeekStr = nextWeek.toISOString().split('T')[0];

  // Group upcoming charges by user
  const { data: upcomingCharges, error } = await supabase
    .from('subscriptions')
    .select(`
      id,
      name,
      cost,
      currency,
      next_billing_date,
      users!inner (
        id,
        email,
        full_name
      )
    `)
    .eq('is_active', true)
    .lte('next_billing_date', nextWeekStr)
    .gte('next_billing_date', today.toISOString().split('T')[0]);

  if (error) {
    result.errors.push(`Upcoming charges query error: ${error.message}`);
    return;
  }

  // Group by user
  const chargesByUser = new Map();
  
  for (const charge of upcomingCharges || []) {
    const userId = charge.users.id;
    if (!chargesByUser.has(userId)) {
      chargesByUser.set(userId, {
        user: charge.users,
        charges: [],
        totalAmount: 0,
      });
    }
    
    const userCharges = chargesByUser.get(userId);
    userCharges.charges.push({
      name: charge.name,
      cost: charge.cost,
      currency: charge.currency,
      billingDate: charge.next_billing_date,
    });
    userCharges.totalAmount += charge.cost;
  }

  // Send notifications for each user
  for (const [userId, userData] of chargesByUser) {
    try {
      // Check if we already sent upcoming charges notification this week
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay()); // Start of week
      
      const { data: existingNotification } = await supabase
        .from('notifications')
        .select('id')
        .eq('user_id', userId)
        .eq('type', 'upcoming_charges')
        .gte('created_at', weekStart.toISOString())
        .single();

      if (!existingNotification) {
        await emailService.sendUpcomingChargesEmail({
          to: userData.user.email,
          userName: userData.user.full_name || 'there',
          upcomingCharges: userData.charges,
          totalAmount: userData.totalAmount,
        });

        // Create in-app notification
        await supabase.from('notifications').insert({
          user_id: userId,
          type: 'upcoming_charges',
          title: 'Upcoming charges this week',
          message: `You have ${userData.charges.length} subscription${userData.charges.length !== 1 ? 's' : ''} charging this week (total: $${userData.totalAmount.toFixed(2)})`,
        });

        result.upcomingChargesSent++;
      }
    } catch (error) {
      result.errors.push(`Upcoming charges error for user ${userId}: ${error.message}`);
    }
  }
}

function calculateMonthlyCost(cost: number, billingCycle: string): number {
  switch (billingCycle) {
    case 'weekly':
      return cost * 4.33;
    case 'monthly':
      return cost;
    case 'quarterly':
      return cost / 3;
    case 'yearly':
      return cost / 12;
    default:
      return cost;
  }
}
```

### Database Triggers for Real-time Budget Updates

#### Budget Update Trigger (add to database migrations)
```sql
-- Create function to update budget spending when subscriptions change
CREATE OR REPLACE FUNCTION update_budget_spending()
RETURNS TRIGGER AS $$
DECLARE
    monthly_total DECIMAL(10,2) := 0;
    current_month INTEGER := EXTRACT(MONTH FROM CURRENT_DATE);
    current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE);
BEGIN
    -- Calculate total monthly spending for the user
    SELECT COALESCE(SUM(calculate_monthly_cost(cost, billing_cycle)), 0)
    INTO monthly_total
    FROM subscriptions
    WHERE user_id = COALESCE(NEW.user_id, OLD.user_id)
      AND is_active = true;

    -- Update or create budget record
    INSERT INTO budgets (user_id, month, year, monthly_limit, current_spend)
    VALUES (
        COALESCE(NEW.user_id, OLD.user_id),
        current_month,
        current_year,
        0, -- Will be set by user
        monthly_total
    )
    ON CONFLICT (user_id, month, year)
    DO UPDATE SET 
        current_spend = monthly_total,
        updated_at = NOW();

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers for subscription changes
CREATE TRIGGER update_budget_on_subscription_change
    AFTER INSERT OR UPDATE OR DELETE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_budget_spending();
```

### Cron Jobs Setup (add to supabase/migrations/)
```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily notifications at 9 AM UTC
SELECT cron.schedule(
    'daily-notifications',
    '0 9 * * *',
    $$
    SELECT net.http_post(
        url := 'https://your-project-ref.supabase.co/functions/v1/daily-notifications',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || 'your-cron-secret'
        ),
        body := jsonb_build_object('source', 'cron')
    );
    $$
);

-- Schedule weekly cleanup at 2 AM UTC on Sundays
SELECT cron.schedule(
    'weekly-cleanup',
    '0 2 * * 0',
    $$
    DELETE FROM notifications 
    WHERE created_at < NOW() - INTERVAL '30 days' 
      AND is_read = true;
    $$
);
```

## 3. Real-time Updates & WebSocket Integration

### Real-time Context Provider (lib/realtime/context.tsx)
```typescript
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { toast } from '@/hooks/use-toast';

interface RealtimeContextType {
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
}

const RealtimeContext = createContext<RealtimeContextType>({
  isConnected: false,
  connectionStatus: 'disconnected',
});

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return context;
}

interface RealtimeProviderProps {
  children: React.ReactNode;
}

export function RealtimeProvider({ children }: RealtimeProviderProps) {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const supabase = createClient();

  useEffect(() => {
    if (!user || !process.env.NEXT_PUBLIC_ENABLE_REALTIME) {
      return;
    }

    setConnectionStatus('connecting');

    // Subscribe to user's data changes
    const subscriptionChannel = supabase
      .channel(`user-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subscriptions',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('Subscription change:', payload);
          // Trigger refetch in relevant components
          window.dispatchEvent(new CustomEvent('subscription-changed', { detail: payload }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'budgets',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('Budget change:', payload);
          window.dispatchEvent(new CustomEvent('budget-changed', { detail: payload }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('New notification:', payload);
          // Show toast notification for new in-app notifications
          const notification = payload.new as any;
          toast({
            title: notification.title,
            description: notification.message,
            duration: 5000,
          });
          window.dispatchEvent(new CustomEvent('notification-received', { detail: payload }));
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
        
        switch (status) {
          case 'SUBSCRIBED':
            setIsConnected(true);
            setConnectionStatus('connected');
            break;
          case 'CHANNEL_ERROR':
          case 'TIMED_OUT':
          case 'CLOSED':
            setIsConnected(false);
            setConnectionStatus('error');
            break;
          default:
            setIsConnected(false);
            setConnectionStatus('connecting');
        }
      });

    return () => {
      subscriptionChannel.unsubscribe();
    };
  }, [user, supabase]);

  return (
    <RealtimeContext.Provider value={{ isConnected, connectionStatus }}>
      {children}
    </RealtimeContext.Provider>
  );
}
```

### Enhanced Subscription Hook with Real-time (hooks/use-subscriptions.ts - updated)
```typescript
'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from '@/hooks/use-toast';

// Previous interfaces remain the same...

export function useSubscriptions(): UseSubscriptionsReturn {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('subscriptions')
        .select(`
          *,
          categories (
            id,
            name,
            color,
            icon
          )
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      setSubscriptions(data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch subscriptions';
      setError(message);
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Listen for real-time updates
  useEffect(() => {
    const handleSubscriptionChange = () => {
      fetchSubscriptions();
    };

    window.addEventListener('subscription-changed', handleSubscriptionChange);
    return () => {
      window.removeEventListener('subscription-changed', handleSubscriptionChange);
    };
  }, []);

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  // Rest of the methods remain the same...
  const addSubscription = async (subscriptionData: Omit<Subscription, 'id'>): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error: insertError } = await supabase
        .from('subscriptions')
        .insert([{ ...subscriptionData, user_id: user.id }])
        .select(`
          *,
          categories (
            id,
            name,
            color,
            icon
          )
        `)
        .single();

      if (insertError) throw insertError;

      // Real-time will handle the UI update, but we can also update locally for immediate feedback
      setSubscriptions(prev => [data, ...prev]);
      
      toast({
        title: 'Success',
        description: 'Subscription added successfully',
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add subscription';
      setError(message);
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
      return false;
    }
  };

  // updateSubscription and deleteSubscription methods remain similar with real-time integration

  return {
    subscriptions,
    loading,
    error,
    refetch: fetchSubscriptions,
    addSubscription,
    updateSubscription,
    deleteSubscription,
  };
}
```

## 4. Advanced Analytics & Visualizations

### Analytics Hook (hooks/use-analytics.ts)
```typescript
'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { calculateMonthlyCost, formatCurrency } from '@/lib/utils';

interface SpendingTrend {
  month: string;
  year: number;
  total: number;
  subscriptionCount: number;
}

interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  color: string;
  total: number;
  percentage: number;
  subscriptionCount: number;
}

interface SubscriptionInsight {
  totalActiveSubscriptions: number;
  totalMonthlySpend: number;
  averageSubscriptionCost: number;
  mostExpensiveSubscription: {
    name: string;
    cost: number;
    billingCycle: string;
  } | null;
  trialSubscriptions: number;
  upcomingCharges: {
    nextWeek: number;
    nextMonth: number;
  };
}

interface UseAnalyticsReturn {
  spendingTrends: SpendingTrend[];
  categoryBreakdown: CategoryBreakdown[];
  insights: SubscriptionInsight;
  loading: boolean;
  error: string | null;
  refreshAnalytics: () => Promise<void>;
}

export function useAnalytics(): UseAnalyticsReturn {
  const [spendingTrends, setSpendingTrends] = useState<SpendingTrend[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [insights, setInsights] = useState<SubscriptionInsight>({
    totalActiveSubscriptions: 0,
    totalMonthlySpend: 0,
    averageSubscriptionCost: 0,
    mostExpensiveSubscription: null,
    trialSubscriptions: 0,
    upcomingCharges: { nextWeek: 0, nextMonth: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const supabase = createClient();

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Fetch all active subscriptions with categories
      const { data: subscriptions, error: subsError } = await supabase
        .from('subscriptions')
        .select(`
          *,
          categories (
            id,
            name,
            color
          )
        `)
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (subsError) throw subsError;

      // Calculate spending trends (last 12 months)
      await calculateSpendingTrends(subscriptions || []);

      // Calculate category breakdown
      await calculateCategoryBreakdown(subscriptions || []);

      // Calculate insights
      await calculateInsights(subscriptions || []);

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch analytics';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const calculateSpendingTrends = async (subscriptions: any[]) => {
    const trends: SpendingTrend[] = [];
    const currentDate = new Date();

    // Generate trends for last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(currentDate);
      date.setMonth(currentDate.getMonth() - i);
      
      const month = date.toLocaleDateString('en-US', { month: 'short' });
      const year = date.getFullYear();

      // Calculate total for this month
      // In a real implementation, you'd want historical data
      // For now, we'll use current subscriptions as approximation
      const monthlyTotal = subscriptions.reduce((total, sub) => {
        return total + calculateMonthlyCost(sub.cost, sub.billing_cycle);
      }, 0);

      trends.push({
        month: `${month} ${year}`,
        year,
        total: monthlyTotal,
        subscriptionCount: subscriptions.length,
      });
    }

    setSpendingTrends(trends);
  };

  const calculateCategoryBreakdown = async (subscriptions: any[]) => {
    const categoryTotals = new Map<string, {
      name: string;
      color: string;
      total: number;
      count: number;
    }>();

    let totalSpend = 0;

    // Calculate totals by category
    subscriptions.forEach(sub => {
      const monthlyCost = calculateMonthlyCost(sub.cost, sub.billing_cycle);
      totalSpend += monthlyCost;

      const categoryKey = sub.category_id || 'uncategorized';
      const categoryName = sub.categories?.name || 'Uncategorized';
      const categoryColor = sub.categories?.color || '#6b7280';

      if (categoryTotals.has(categoryKey)) {
        const existing = categoryTotals.get(categoryKey)!;
        existing.total += monthlyCost;
        existing.count += 1;
      } else {
        categoryTotals.set(categoryKey, {
          name: categoryName,
          color: categoryColor,
          total: monthlyCost,
          count: 1,
        });
      }
    });

    // Convert to array with percentages
    const breakdown: CategoryBreakdown[] = Array.from(categoryTotals.entries())
      .map(([categoryId, data]) => ({
        categoryId,
        categoryName: data.name,
        color: data.color,
        total: data.total,
        percentage: totalSpend > 0 ? (data.total / totalSpend) * 100 : 0,
        subscriptionCount: data.count,
      }))
      .sort((a, b) => b.total - a.total);

    setCategoryBreakdown(breakdown);
  };

  const calculateInsights = async (subscriptions: any[]) => {
    const totalMonthlySpend = subscriptions.reduce((total, sub) => {
      return total + calculateMonthlyCost(sub.cost, sub.billing_cycle);
    }, 0);

    const averageSubscriptionCost = subscriptions.length > 0 
      ? totalMonthlySpend / subscriptions.length 
      : 0;

    // Find most expensive subscription (monthly equivalent)
    let mostExpensive = null;
    let maxMonthlyCost = 0;

    subscriptions.forEach(sub => {
      const monthlyCost = calculateMonthlyCost(sub.cost, sub.billing_cycle);
      if (monthlyCost > maxMonthlyCost) {
        maxMonthlyCost = monthlyCost;
        mostExpensive = {
          name: sub.name,
          cost: sub.cost,
          billingCycle: sub.billing_cycle,
        };
      }
    });

    // Count trial subscriptions
    const trialSubscriptions = subscriptions.filter(sub => sub.is_trial).length;

    // Calculate upcoming charges
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const upcomingNextWeek = subscriptions.filter(sub => {
      const billingDate = new Date(sub.next_billing_date);
      return billingDate >= today && billingDate <= nextWeek;
    }).length;

    const upcomingNextMonth = subscriptions.filter(sub => {
      const billingDate = new Date(sub.next_billing_date);
      return billingDate >= today && billingDate <= nextMonth;
    }).length;

    setInsights({
      totalActiveSubscriptions: subscriptions.length,
      totalMonthlySpend,
      averageSubscriptionCost,
      mostExpensiveSubscription: mostExpensive,
      trialSubscriptions,
      upcomingCharges: {
        nextWeek: upcomingNextWeek,
        nextMonth: upcomingNextMonth,
      },
    });
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return {
    spendingTrends,
    categoryBreakdown,
    insights,
    loading,
    error,
    refreshAnalytics: fetchAnalytics,
  };
}
```

### Analytics Dashboard Component (components/dashboard/analytics-dashboard.tsx)
```typescript
'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { useAnalytics } from '@/hooks/use-analytics';
import { formatCurrency } from '@/lib/utils';
import { TrendingUp, TrendingDown, DollarSign, Calendar, Target, AlertCircle } from 'lucide-react';

export function AnalyticsDashboard() {
  const { spendingTrends, categoryBreakdown, insights, loading, error } = useAnalytics();

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-2 text-red-600">
            <AlertCircle className="h-5 w-5" />
            <span>Error loading analytics: {error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Key Insights Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Monthly Spend</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(insights.totalMonthlySpend)}
            </div>
            <p className="text-xs text-muted-foreground">
              {insights.totalActiveSubscriptions} active subscription{insights.totalActiveSubscriptions !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Cost</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(insights.averageSubscriptionCost)}
            </div>
            <p className="text-xs text-muted-foreground">
              Per subscription monthly
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Trials Active</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.trialSubscriptions}</div>
            <p className="text-xs text-muted-foreground">
              Free trials running
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Week</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.upcomingCharges.nextWeek}</div>
            <p className="text-xs text-muted-foreground">
              Upcoming charges
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Spending Trends Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Spending Trends</CardTitle>
            <p className="text-sm text-muted-foreground">
              Monthly subscription costs over time
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={spendingTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="month" 
                    fontSize={12}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis fontSize={12} />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), 'Spend']}
                    labelFormatter={(label) => `Month: ${label}`}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="total" 
                    stroke="#6366f1" 
                    strokeWidth={2}
                    dot={{ fill: '#6366f1', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <p className="text-sm text-muted-foreground">
              Monthly spend breakdown by category
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={2}
                    dataKey="total"
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), 'Spend']}
                    labelFormatter={(label) => `Category: ${label}`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Category Legend */}
            <div className="mt-4 space-y-2">
              {categoryBreakdown.slice(0, 5).map((category) => (
                <div key={category.categoryId} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="text-sm font-medium">{category.categoryName}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">
                      {formatCurrency(category.total)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {category.percentage.toFixed(1)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Most Expensive Subscription */}
      {insights.mostExpensiveSubscription && (
        <Card>
          <CardHeader>
            <CardTitle>Highest Cost Subscription</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">
                  {insights.mostExpensiveSubscription.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Billed {insights.mostExpensiveSubscription.billingCycle}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">
                  {formatCurrency(insights.mostExpensiveSubscription.cost)}
                </div>
                <Badge variant="secondary">
                  {formatCurrency(
                    calculateMonthlyCost(
                      insights.mostExpensiveSubscription.cost,
                      insights.mostExpensiveSubscription.billingCycle
                    )
                  )}/month
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Helper function (should be imported from utils)
function calculateMonthlyCost(cost: number, billingCycle: string): number {
  switch (billingCycle) {
    case 'weekly':
      return cost * 4.33;
    case 'monthly':
      return cost;
    case 'quarterly':
      return cost / 3;
    case 'yearly':
      return cost / 12;
    default:
      return cost;
  }
}
```

## 5. Performance Optimization & Caching

### Redis Cache Setup (lib/cache/redis.ts)
```typescript
import { Redis } from '@upstash/redis';

// Initialize Redis client
const redis = process.env.REDIS_URL 
  ? new Redis({
      url: process.env.REDIS_URL,
      token: process.env.REDIS_PASSWORD,
    })
  : null;

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

class CacheService {
  private isEnabled(): boolean {
    return redis !== null && process.env.NODE_ENV === 'production';
  }

  private getKey(key: string, prefix?: string): string {
    return prefix ? `${prefix}:${key}` : key;
  }

  async get<T>(key: string, options?: CacheOptions): Promise<T | null> {
    if (!this.isEnabled()) return null;

    try {
      const cacheKey = this.getKey(key, options?.prefix);
      const result = await redis!.get(cacheKey);
      return result as T;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set<T>(key: string, value: T, options?: CacheOptions): Promise<boolean> {
    if (!this.isEnabled()) return false;

    try {
      const cacheKey = this.getKey(key, options?.prefix);
      const ttl = options?.ttl || 3600; // Default 1 hour

      await redis!.setex(cacheKey, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  async del(key: string, options?: CacheOptions): Promise<boolean> {
    if (!this.isEnabled()) return false;

    try {
      const cacheKey = this.getKey(key, options?.prefix);
      await redis!.del(cacheKey);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  async invalidatePattern(pattern: string): Promise<boolean> {
    if (!this.isEnabled()) return false;

    try {
      const keys = await redis!.keys(pattern);
      if (keys.length > 0) {
        await redis!.del(...keys);
      }
      return true;
    } catch (error) {
      console.error('Cache invalidate pattern error:', error);
      return false;
    }
  }

  // Subscription-specific cache methods
  async cacheUserSubscriptions(userId: string, subscriptions: any[], ttl: number = 300) {
    return this.set(`subscriptions:${userId}`, subscriptions, { 
      ttl, 
      prefix: 'user' 
    });
  }

  async getUserSubscriptions(userId: string) {
    return this.get<any[]>(`subscriptions:${userId}`, { 
      prefix: 'user' 
    });
  }

  async invalidateUserCache(userId: string) {
    return this.invalidatePattern(`user:*:${userId}`);
  }

  // Budget cache methods
  async cacheUserBudget(userId: string, budget: any, ttl: number = 600) {
    return this.set(`budget:${userId}`, budget, { 
      ttl, 
      prefix: 'user' 
    });
  }

  async getUserBudget(userId: string) {
    return this.get<any>(`budget:${userId}`, { 
      prefix: 'user' 
    });
  }

  // Analytics cache methods
  async cacheAnalytics(userId: string, analytics: any, ttl: number = 1800) { // 30 minutes
    return this.set(`analytics:${userId}`, analytics, { 
      ttl, 
      prefix: 'user' 
    });
  }

  async getAnalytics(userId: string) {
    return this.get<any>(`analytics:${userId}`, { 
      prefix: 'user' 
    });
  }
}

export const cacheService = new CacheService();
```

### Cached API Routes (app/api/subscriptions/route.ts - enhanced)
```typescript
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { cacheService } from '@/lib/cache/redis';

const subscriptionSchema = z.object({
  name: z.string().min(1),
  cost: z.number().positive(),
  billing_cycle: z.enum(['weekly', 'monthly', 'quarterly', 'yearly']),
  next_billing_date: z.string(),
  category_id: z.string().uuid().optional(),
  description: z.string().optional(),
  website_url: z.string().url().optional(),
  is_trial: z.boolean().default(false),
  trial_end_date: z.string().optional(),
});

export async function GET() {
  const supabase = createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Try to get from cache first
    const cachedSubscriptions = await cacheService.getUserSubscriptions(user.id);
    
    if (cachedSubscriptions) {
      console.log('Serving subscriptions from cache');
      return NextResponse.json({ 
        subscriptions: cachedSubscriptions,
        cached: true,
      });
    }

    // If not in cache, fetch from database
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select