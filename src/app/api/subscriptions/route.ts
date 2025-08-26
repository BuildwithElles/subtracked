import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's subscriptions
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select(`
        id,
        name,
        cost,
        billing_cycle,
        next_billing_date,
        category,
        description,
        website_url,
        is_trial,
        trial_end_date,
        notes,
        is_active,
        created_at,
        updated_at
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch subscriptions' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      subscriptions: subscriptions || [],
      count: subscriptions?.length || 0
    });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'cost', 'billing_cycle', 'next_billing_date', 'category'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          missing: missingFields
        },
        { status: 400 }
      );
    }

    // Validate data types and values
    if (typeof body.cost !== 'number' || body.cost <= 0) {
      return NextResponse.json(
        { error: 'Cost must be a positive number' },
        { status: 400 }
      );
    }

    if (!['weekly', 'monthly', 'quarterly', 'yearly'].includes(body.billing_cycle)) {
      return NextResponse.json(
        { error: 'Invalid billing cycle' },
        { status: 400 }
      );
    }

    // Validate dates
    const nextBillingDate = new Date(body.next_billing_date);
    if (isNaN(nextBillingDate.getTime())) {
      return NextResponse.json(
        { error: 'Invalid next billing date' },
        { status: 400 }
      );
    }

    if (body.trial_end_date) {
      const trialEndDate = new Date(body.trial_end_date);
      if (isNaN(trialEndDate.getTime())) {
        return NextResponse.json(
          { error: 'Invalid trial end date' },
          { status: 400 }
        );
      }
    }

    // Validate URL if provided
    if (body.website_url) {
      try {
        new URL(body.website_url);
      } catch {
        return NextResponse.json(
          { error: 'Invalid website URL' },
          { status: 400 }
        );
      }
    }

    // Prepare subscription data
    const subscriptionData = {
      user_id: user.id,
      name: body.name.trim(),
      cost: body.cost,
      billing_cycle: body.billing_cycle,
      next_billing_date: body.next_billing_date,
      category: body.category,
      description: body.description?.trim() || null,
      website_url: body.website_url?.trim() || null,
      is_trial: Boolean(body.is_trial),
      trial_end_date: body.trial_end_date || null,
      notes: body.notes?.trim() || null,
      is_active: true,
    };

    // Insert subscription
    const { data: subscription, error } = await supabase
      .from('subscriptions')
      .insert([subscriptionData])
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create subscription' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { 
        message: 'Subscription created successfully',
        subscription 
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

