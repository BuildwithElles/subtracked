import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SubscriptionDetectorService } from '@/lib/ai/subscription-detector';

// Helper method to calculate next billing date
function calculateNextBillingDate(billingCycle: string | null): string {
  const now = new Date();
  
  switch (billingCycle) {
    case 'weekly':
      return new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)).toISOString().split('T')[0];
    case 'monthly':
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return nextMonth.toISOString().split('T')[0];
    case 'quarterly':
      const nextQuarter = new Date(now);
      nextQuarter.setMonth(nextQuarter.getMonth() + 3);
      return nextQuarter.toISOString().split('T')[0];
    case 'yearly':
      const nextYear = new Date(now);
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      return nextYear.toISOString().split('T')[0];
    default:
      // Default to monthly
      const defaultNext = new Date(now);
      defaultNext.setMonth(defaultNext.getMonth() + 1);
      return defaultNext.toISOString().split('T')[0];
  }
}

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status') || 'pending';

    const { data: detectedSubscriptions, error } = await supabase
      .from('detected_subscriptions' as any)
      .select(`
        *,
        user_email_accounts!inner(email_address, provider)
      `)
      .eq('user_id', user.id)
      .eq('status', status)
      .order('confidence_score', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch detected subscriptions: ${error.message}`);
    }

    return NextResponse.json({
      detectedSubscriptions: detectedSubscriptions || [],
      count: detectedSubscriptions?.length || 0
    });

  } catch (error) {
    console.error('Get detected subscriptions error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch detected subscriptions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, detectionIds } = body;

    if (!action || !detectionIds || !Array.isArray(detectionIds)) {
      return NextResponse.json(
        { error: 'Missing required fields: action and detectionIds' },
        { status: 400 }
      );
    }

    if (!['approve', 'reject', 'ignore'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be approve, reject, or ignore' },
        { status: 400 }
      );
    }

    const results = [];

    for (const detectionId of detectionIds) {
      try {
        if (action === 'approve') {
          // Create actual subscription from detected subscription
          const { data: detection } = await supabase
            .from('detected_subscriptions' as any)
            .select('*')
            .eq('id', detectionId)
            .eq('user_id', user.id)
            .single();

          if (detection) {
            // Create subscription
            const detectionData = detection as any;
            const { data: newSubscription, error: subscriptionError } = await supabase
              .from('subscriptions')
              .insert({
                user_id: user.id,
                name: detectionData.detected_name,
                cost: detectionData.detected_cost,
                billing_cycle: detectionData.detected_billing_cycle || 'monthly',
                next_billing_date: calculateNextBillingDate(detectionData.detected_billing_cycle),
                category: detectionData.detected_category || 'other',
                website_url: detectionData.detected_website_url,
                is_active: true,
                notes: `Auto-detected from email: ${detectionData.email_subject}`
              })
              .select()
              .single();

            if (subscriptionError) {
              throw subscriptionError;
            }

            // Update detected subscription status and link to created subscription
            await supabase
              .from('detected_subscriptions' as any)
              .update({
                status: 'approved',
                user_reviewed_at: new Date().toISOString(),
                subscription_id: newSubscription.id
              })
              .eq('id', detectionId);

            results.push({
              detectionId,
              action: 'approved',
              subscriptionId: newSubscription.id
            });
          }
        } else {
          // Reject or ignore
          await supabase
            .from('detected_subscriptions' as any)
            .update({
              status: action === 'reject' ? 'rejected' : 'ignored',
              user_reviewed_at: new Date().toISOString()
            })
            .eq('id', detectionId)
            .eq('user_id', user.id);

          results.push({
            detectionId,
            action
          });
        }
      } catch (error) {
        results.push({
          detectionId,
          action: 'failed',
          error: String(error)
        });
      }
    }

    return NextResponse.json({
      message: `Processed ${results.length} detected subscriptions`,
      results
    });

  } catch (error) {
    console.error('Process detected subscriptions error:', error);
    return NextResponse.json(
      { error: 'Failed to process detected subscriptions' },
      { status: 500 }
    );
  }


}
