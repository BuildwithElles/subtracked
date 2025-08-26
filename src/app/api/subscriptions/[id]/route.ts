import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

interface RouteParams {
  params: {
    id: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const supabase = createClient();
    const { id } = params;

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Validate UUID format
    if (!isValidUUID(id)) {
      return NextResponse.json(
        { error: 'Invalid subscription ID format' },
        { status: 400 }
      );
    }

    // Get specific subscription
    const { data: subscription, error } = await supabase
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
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Subscription not found' },
          { status: 404 }
        );
      }
      
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch subscription' },
        { status: 500 }
      );
    }

    return NextResponse.json({ subscription });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const supabase = createClient();
    const { id } = params;

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Validate UUID format
    if (!isValidUUID(id)) {
      return NextResponse.json(
        { error: 'Invalid subscription ID format' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();

    // Validate required fields if provided
    const updates: any = {};

    if (body.name !== undefined) {
      if (!body.name || typeof body.name !== 'string') {
        return NextResponse.json(
          { error: 'Name must be a non-empty string' },
          { status: 400 }
        );
      }
      updates.name = body.name.trim();
    }

    if (body.cost !== undefined) {
      if (typeof body.cost !== 'number' || body.cost <= 0) {
        return NextResponse.json(
          { error: 'Cost must be a positive number' },
          { status: 400 }
        );
      }
      updates.cost = body.cost;
    }

    if (body.billing_cycle !== undefined) {
      if (!['weekly', 'monthly', 'quarterly', 'yearly'].includes(body.billing_cycle)) {
        return NextResponse.json(
          { error: 'Invalid billing cycle' },
          { status: 400 }
        );
      }
      updates.billing_cycle = body.billing_cycle;
    }

    if (body.next_billing_date !== undefined) {
      const nextBillingDate = new Date(body.next_billing_date);
      if (isNaN(nextBillingDate.getTime())) {
        return NextResponse.json(
          { error: 'Invalid next billing date' },
          { status: 400 }
        );
      }
      updates.next_billing_date = body.next_billing_date;
    }

    if (body.category !== undefined) {
      if (!body.category || typeof body.category !== 'string') {
        return NextResponse.json(
          { error: 'Category must be a non-empty string' },
          { status: 400 }
        );
      }
      updates.category = body.category;
    }

    if (body.trial_end_date !== undefined) {
      if (body.trial_end_date) {
        const trialEndDate = new Date(body.trial_end_date);
        if (isNaN(trialEndDate.getTime())) {
          return NextResponse.json(
            { error: 'Invalid trial end date' },
            { status: 400 }
          );
        }
      }
      updates.trial_end_date = body.trial_end_date || null;
    }

    if (body.website_url !== undefined) {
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
      updates.website_url = body.website_url?.trim() || null;
    }

    // Handle optional string fields
    if (body.description !== undefined) {
      updates.description = body.description?.trim() || null;
    }

    if (body.notes !== undefined) {
      updates.notes = body.notes?.trim() || null;
    }

    if (body.is_trial !== undefined) {
      updates.is_trial = Boolean(body.is_trial);
    }

    if (body.is_active !== undefined) {
      updates.is_active = Boolean(body.is_active);
    }

    // Add updated timestamp
    updates.updated_at = new Date().toISOString();

    // Update subscription
    const { data: subscription, error } = await supabase
      .from('subscriptions')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Subscription not found' },
          { status: 404 }
        );
      }
      
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update subscription' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Subscription updated successfully',
      subscription
    });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const supabase = createClient();
    const { id } = params;

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Validate UUID format
    if (!isValidUUID(id)) {
      return NextResponse.json(
        { error: 'Invalid subscription ID format' },
        { status: 400 }
      );
    }

    // Check if subscription exists and belongs to user
    const { data: existingSubscription, error: checkError } = await supabase
      .from('subscriptions')
      .select('id, name')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (checkError) {
      if (checkError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Subscription not found' },
          { status: 404 }
        );
      }
      
      console.error('Database error:', checkError);
      return NextResponse.json(
        { error: 'Failed to check subscription' },
        { status: 500 }
      );
    }

    // Delete subscription
    const { error } = await supabase
      .from('subscriptions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete subscription' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Subscription deleted successfully',
      deleted_subscription: {
        id: existingSubscription.id,
        name: existingSubscription.name
      }
    });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Utility function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

