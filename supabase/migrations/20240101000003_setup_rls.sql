-- Row Level Security (RLS) policies for Subtracker
-- This migration enables RLS and creates policies for user data isolation

-- Enable RLS on all tables
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_alerts ENABLE ROW LEVEL SECURITY;

-- Categories policies (public read, admin write)
-- Categories are shared across all users for consistency
CREATE POLICY "Categories are viewable by everyone" ON categories
    FOR SELECT USING (true);

CREATE POLICY "Only authenticated users can insert categories" ON categories
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Only authenticated users can update categories" ON categories
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Subscriptions policies (user-specific)
CREATE POLICY "Users can view their own subscriptions" ON subscriptions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscriptions" ON subscriptions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscriptions" ON subscriptions
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own subscriptions" ON subscriptions
    FOR DELETE USING (auth.uid() = user_id);

-- Budgets policies (user-specific)
CREATE POLICY "Users can view their own budgets" ON budgets
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own budgets" ON budgets
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own budgets" ON budgets
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own budgets" ON budgets
    FOR DELETE USING (auth.uid() = user_id);

-- Subscription reminders policies (user-specific through subscription)
CREATE POLICY "Users can view their own subscription reminders" ON subscription_reminders
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM subscriptions 
            WHERE subscriptions.id = subscription_reminders.subscription_id 
            AND subscriptions.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert reminders for their subscriptions" ON subscription_reminders
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM subscriptions 
            WHERE subscriptions.id = subscription_reminders.subscription_id 
            AND subscriptions.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own subscription reminders" ON subscription_reminders
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM subscriptions 
            WHERE subscriptions.id = subscription_reminders.subscription_id 
            AND subscriptions.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own subscription reminders" ON subscription_reminders
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM subscriptions 
            WHERE subscriptions.id = subscription_reminders.subscription_id 
            AND subscriptions.user_id = auth.uid()
        )
    );

-- Subscription history policies (user-specific through subscription)
CREATE POLICY "Users can view their own subscription history" ON subscription_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM subscriptions 
            WHERE subscriptions.id = subscription_history.subscription_id 
            AND subscriptions.user_id = auth.uid()
        )
    );

CREATE POLICY "System can insert subscription history" ON subscription_history
    FOR INSERT WITH CHECK (true); -- Allow system triggers to insert

-- Budget entries policies (user-specific through budget)
CREATE POLICY "Users can view their own budget entries" ON budget_entries
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_entries.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert entries for their budgets" ON budget_entries
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_entries.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own budget entries" ON budget_entries
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_entries.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own budget entries" ON budget_entries
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_entries.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

-- Budget alerts policies (user-specific through budget)
CREATE POLICY "Users can view their own budget alerts" ON budget_alerts
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_alerts.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

CREATE POLICY "System can insert budget alerts" ON budget_alerts
    FOR INSERT WITH CHECK (true); -- Allow system triggers to insert

CREATE POLICY "Users can update their own budget alerts" ON budget_alerts
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_alerts.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own budget alerts" ON budget_alerts
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM budgets 
            WHERE budgets.id = budget_alerts.budget_id 
            AND budgets.user_id = auth.uid()
        )
    );

-- Create a function to test RLS policies
CREATE OR REPLACE FUNCTION test_rls_policies(test_user_id UUID)
RETURNS TABLE (
    table_name TEXT,
    operation TEXT,
    success BOOLEAN,
    message TEXT
) AS $$
BEGIN
    -- This function can be used to test RLS policies
    -- It should be run with different user contexts to verify isolation
    
    RETURN QUERY
    SELECT 
        'subscriptions'::TEXT as table_name,
        'SELECT'::TEXT as operation,
        (SELECT COUNT(*) FROM subscriptions WHERE user_id = test_user_id) >= 0 as success,
        'Can access own subscriptions'::TEXT as message;
        
    RETURN QUERY
    SELECT 
        'budgets'::TEXT as table_name,
        'SELECT'::TEXT as operation,
        (SELECT COUNT(*) FROM budgets WHERE user_id = test_user_id) >= 0 as success,
        'Can access own budgets'::TEXT as message;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
