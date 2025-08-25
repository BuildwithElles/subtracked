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

    // Get current month/year
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // JavaScript months are 0-indexed
    const currentYear = now.getFullYear();

    // Get user's budget for current month
    const { data: budget, error } = await supabase
      .from('budgets')
      .select(`
        id,
        month,
        year,
        monthly_limit,
        current_spend,
        created_at,
        updated_at
      `)
      .eq('user_id', user.id)
      .eq('month', currentMonth)
      .eq('year', currentYear)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No budget found, return default values
        return NextResponse.json({
          budget: {
            monthly_limit: 0,
            current_spend: 0,
            remaining: 0,
            percentage_used: 0
          },
          exists: false
        });
      }
      
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch budget' },
        { status: 500 }
      );
    }

    // Calculate derived values
    const currentSpend = budget.current_spend || 0;
    const remaining = Math.max(0, budget.monthly_limit - currentSpend);
    const percentageUsed = budget.monthly_limit > 0 
      ? Math.round((currentSpend / budget.monthly_limit) * 100) 
      : 0;

    return NextResponse.json({
      budget: {
        id: budget.id,
        monthly_limit: budget.monthly_limit,
        current_spend: currentSpend,
        remaining,
        percentage_used: percentageUsed,
        created_at: budget.created_at,
        updated_at: budget.updated_at
      },
      exists: true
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
    
    // Validate monthly_limit
    if (typeof body.monthly_limit !== 'number' || body.monthly_limit < 0) {
      return NextResponse.json(
        { error: 'Monthly limit must be a non-negative number' },
        { status: 400 }
      );
    }

    // Get current month/year
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // JavaScript months are 0-indexed
    const currentYear = now.getFullYear();

    // Check if budget already exists for current month
    const { data: existingBudget, error: checkError } = await supabase
      .from('budgets')
      .select('id, current_spend')
      .eq('user_id', user.id)
      .eq('month', currentMonth)
      .eq('year', currentYear)
      .single();

    let budget;
    let isUpdate = false;

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('Database error:', checkError);
      return NextResponse.json(
        { error: 'Failed to check existing budget' },
        { status: 500 }
      );
    }

    if (existingBudget) {
      // Update existing budget
      isUpdate = true;
      const { data: updatedBudget, error: updateError } = await supabase
        .from('budgets')
        .update({
          monthly_limit: body.monthly_limit,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('month', currentMonth)
        .eq('year', currentYear)
        .select()
        .single();

      if (updateError) {
        console.error('Database error:', updateError);
        return NextResponse.json(
          { error: 'Failed to update budget' },
          { status: 500 }
        );
      }

      budget = updatedBudget;
    } else {
      // Create new budget
      const { data: newBudget, error: createError } = await supabase
        .from('budgets')
        .insert([{
          user_id: user.id,
          month: currentMonth,
          year: currentYear,
          monthly_limit: body.monthly_limit,
          current_spend: 0
        }])
        .select()
        .single();

      if (createError) {
        console.error('Database error:', createError);
        return NextResponse.json(
          { error: 'Failed to create budget' },
          { status: 500 }
        );
      }

      budget = newBudget;
    }

    // Calculate derived values
    const currentSpend = budget.current_spend || 0;
    const remaining = Math.max(0, budget.monthly_limit - currentSpend);
    const percentageUsed = budget.monthly_limit > 0 
      ? Math.round((currentSpend / budget.monthly_limit) * 100) 
      : 0;

    return NextResponse.json(
      { 
        message: isUpdate ? 'Budget updated successfully' : 'Budget created successfully',
        budget: {
          id: budget.id,
          monthly_limit: budget.monthly_limit,
          current_spend: currentSpend,
          remaining,
          percentage_used: percentageUsed,
          created_at: budget.created_at,
          updated_at: budget.updated_at
        }
      },
      { status: isUpdate ? 200 : 201 }
    );

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  // PUT method can be used as an alias for POST for budget updates
  return POST(request);
}
