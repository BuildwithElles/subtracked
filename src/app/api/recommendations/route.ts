import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { AIRecommendationService } from '@/lib/ai/recommendations';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Fetch user's subscriptions with category names
    const { data: subscriptions, error: subscriptionsError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        categories (
          name
        )
      `)
      .eq('user_id', user.id)
      .eq('is_active', true);

    if (subscriptionsError) {
      console.error('Error fetching subscriptions:', subscriptionsError);
      return NextResponse.json(
        { error: 'Failed to fetch subscriptions' },
        { status: 500 }
      );
    }

    // Fetch user's budget information
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    const { data: budgetData, error: budgetError } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', user.id)
      .eq('year', currentYear)
      .eq('month', currentMonth)
      .single();

    let budget = null;
    if (budgetData && !budgetError) {
      // Calculate current spend from subscriptions
      const monthlySubscriptions = subscriptions?.filter(sub => 
        sub.billing_cycle === 'monthly' || 
        (sub.billing_cycle === 'yearly' && new Date(sub.next_billing_date).getMonth() === currentMonth - 1) ||
        (sub.billing_cycle === 'quarterly' && Math.floor((new Date(sub.next_billing_date).getMonth()) / 3) === Math.floor((currentMonth - 1) / 3))
      ) || [];

      const currentSpend = monthlySubscriptions.reduce((total, sub) => {
        if (sub.billing_cycle === 'monthly') {
          return total + sub.cost;
        } else if (sub.billing_cycle === 'yearly') {
          return total + (sub.cost / 12);
        } else if (sub.billing_cycle === 'quarterly') {
          return total + (sub.cost / 3);
        }
        return total;
      }, 0);

      budget = {
        monthly_limit: budgetData.monthly_limit,
        current_spend: currentSpend,
        percentage_used: (currentSpend / budgetData.monthly_limit) * 100,
      };
    }

    // Map database subscriptions to AI service format
    const mappedSubscriptions = (subscriptions || []).map(sub => ({
      id: sub.id,
      name: sub.name,
      cost: sub.cost,
      billing_cycle: sub.billing_cycle,
      category: (sub as any).categories?.name || 'Other',
      next_billing_date: sub.next_billing_date,
      is_trial: (sub as any).is_trial,
      trial_end_date: (sub as any).trial_end_date,
      is_active: sub.is_active,
      created_at: sub.created_at,
    }));

    // Generate AI recommendations
    const recommendations = await AIRecommendationService.generateRecommendations(
      mappedSubscriptions,
      budget || undefined
    );

    // Get recommendation preferences (if any)
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const priority = url.searchParams.get('priority') as 'high' | 'medium' | 'low' | null;

    let filteredRecommendations = recommendations;

    if (priority) {
      filteredRecommendations = recommendations.filter(rec => rec.priority === priority);
    }

    filteredRecommendations = filteredRecommendations.slice(0, limit);

    // Calculate summary statistics
    const summary = {
      total_recommendations: recommendations.length,
      high_priority: recommendations.filter(r => r.priority === 'high').length,
      medium_priority: recommendations.filter(r => r.priority === 'medium').length,
      low_priority: recommendations.filter(r => r.priority === 'low').length,
      total_potential_savings: recommendations
        .filter(r => r.potential_savings)
        .reduce((sum, r) => sum + (r.potential_savings || 0), 0),
      categories: {
        cost_saving: recommendations.filter(r => r.type === 'cost_saving').length,
        budget_warning: recommendations.filter(r => r.type === 'budget_warning').length,
        trial_ending: recommendations.filter(r => r.type === 'trial_ending').length,
        unused_service: recommendations.filter(r => r.type === 'unused_service').length,
        duplicate_service: recommendations.filter(r => r.type === 'duplicate_service').length,
        upgrade_opportunity: recommendations.filter(r => r.type === 'upgrade_opportunity').length,
      },
    };

    return NextResponse.json({
      recommendations: filteredRecommendations,
      summary,
      budget: budget ? {
        monthly_limit: budget.monthly_limit,
        current_spend: budget.current_spend,
        percentage_used: Math.round(budget.percentage_used * 10) / 10,
      } : null,
      generated_at: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error generating recommendations:', error);
    return NextResponse.json(
      { error: 'Failed to generate recommendations' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { recommendation_id, action } = body;

    if (!recommendation_id || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: recommendation_id, action' },
        { status: 400 }
      );
    }

    // Valid actions: 'dismiss', 'accept', 'remind_later'
    const validActions = ['dismiss', 'accept', 'remind_later'];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be one of: dismiss, accept, remind_later' },
        { status: 400 }
      );
    }

    // Store user's action on recommendation (for future ML improvements)
    // This could be stored in a recommendation_actions table for learning purposes
    const actionRecord = {
      user_id: user.id,
      recommendation_id,
      action,
      created_at: new Date().toISOString(),
    };

    // For now, we'll just return success
    // In a production app, you'd store this in a database table
    console.log('Recommendation action recorded:', actionRecord);

    return NextResponse.json({
      success: true,
      message: `Recommendation ${action} successfully`,
      action_recorded: actionRecord,
    });

  } catch (error) {
    console.error('Error recording recommendation action:', error);
    return NextResponse.json(
      { error: 'Failed to record action' },
      { status: 500 }
    );
  }
}
