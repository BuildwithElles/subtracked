-- Enhanced budgets migration with proper function definitions
-- Add budget_entries table for detailed spending tracking
CREATE TABLE public.budget_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    budget_id UUID REFERENCES public.budgets(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
    amount DECIMAL(10,2) NOT NULL,
    entry_date DATE DEFAULT CURRENT_DATE NOT NULL,
    entry_type TEXT DEFAULT 'subscription' CHECK (entry_type IN ('subscription', 'manual', 'adjustment')),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add budget_alerts table for budget threshold notifications
CREATE TABLE public.budget_alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    budget_id UUID REFERENCES public.budgets(id) ON DELETE CASCADE NOT NULL,
    alert_type TEXT NOT NULL CHECK (alert_type IN ('warning_75', 'warning_90', 'exceeded')),
    threshold_percentage DECIMAL(5,2) NOT NULL,
    alert_date DATE DEFAULT CURRENT_DATE NOT NULL,
    is_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_budget_entries_user_id ON budget_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_budget_entries_budget_id ON budget_entries(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_entries_subscription_id ON budget_entries(subscription_id);
CREATE INDEX IF NOT EXISTS idx_budget_entries_entry_date ON budget_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_budget_entries_entry_type ON budget_entries(entry_type);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_budget_id ON budget_alerts(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_is_sent ON budget_alerts(is_sent);

-- Create function to calculate monthly spending for a user
CREATE OR REPLACE FUNCTION calculate_user_monthly_spending(user_uuid UUID)
RETURNS DECIMAL AS $$
DECLARE
    total_spending DECIMAL := 0;
    subscription_record RECORD;
BEGIN
    -- Calculate monthly spending from active subscriptions
    FOR subscription_record IN 
        SELECT cost, billing_cycle
        FROM subscriptions 
        WHERE user_id = user_uuid 
          AND is_active = true
    LOOP
        -- Use the existing calculate_monthly_cost function
        total_spending := total_spending + calculate_monthly_cost(subscription_record.cost, subscription_record.billing_cycle);
    END LOOP;
    
    RETURN COALESCE(total_spending, 0);
END;
$$ LANGUAGE plpgsql;

-- Create function to calculate budget spending (alias for compatibility)
CREATE OR REPLACE FUNCTION calculate_budget_spending(budget_uuid UUID)
RETURNS DECIMAL AS $$
DECLARE
    target_user_id UUID;
BEGIN
    -- Get the user_id for this budget
    SELECT user_id INTO target_user_id FROM budgets WHERE id = budget_uuid;
    
    IF target_user_id IS NULL THEN
        RETURN 0;
    END IF;
    
    -- Use the user monthly spending function
    RETURN calculate_user_monthly_spending(target_user_id);
END;
$$ LANGUAGE plpgsql;

-- Create function to get budget utilization percentage
CREATE OR REPLACE FUNCTION get_budget_utilization(budget_uuid UUID)
RETURNS DECIMAL AS $$
DECLARE
    budget_limit DECIMAL;
    current_spending DECIMAL;
    utilization_percentage DECIMAL;
BEGIN
    -- Get budget details
    SELECT monthly_limit, current_spend 
    INTO budget_limit, current_spending
    FROM budgets 
    WHERE id = budget_uuid;
    
    -- Handle cases where budget doesn't exist or has no limit
    IF budget_limit IS NULL OR budget_limit = 0 THEN
        RETURN 0;
    END IF;
    
    -- Calculate utilization percentage
    utilization_percentage := (COALESCE(current_spending, 0) / budget_limit) * 100;
    
    RETURN ROUND(utilization_percentage, 2);
END;
$$ LANGUAGE plpgsql;

-- Function to update budget current_spend when subscriptions change
CREATE OR REPLACE FUNCTION update_budget_current_spend()
RETURNS TRIGGER AS $$
DECLARE
    current_month INTEGER := EXTRACT(MONTH FROM CURRENT_DATE);
    current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE);
    total_spend DECIMAL(10,2);
    target_user_id UUID;
BEGIN
    -- Get the user_id from the trigger
    target_user_id := COALESCE(NEW.user_id, OLD.user_id);
    
    -- Calculate current monthly spending
    SELECT calculate_user_monthly_spending(target_user_id) INTO total_spend;

    -- Update or create budget for current month
    INSERT INTO public.budgets (user_id, month, year, monthly_limit, current_spend)
    VALUES (target_user_id, current_month, current_year, 0, total_spend)
    ON CONFLICT (user_id, month, year) 
    DO UPDATE SET 
        current_spend = EXCLUDED.current_spend,
        updated_at = NOW();

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger on subscriptions table to update budget current_spend
DROP TRIGGER IF EXISTS update_budget_on_subscription_change ON public.subscriptions;
CREATE TRIGGER update_budget_on_subscription_change
    AFTER INSERT OR UPDATE OR DELETE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_budget_current_spend();

-- Function to check budget thresholds and create alerts
CREATE OR REPLACE FUNCTION check_budget_thresholds()
RETURNS TRIGGER AS $$
DECLARE
    percentage_used DECIMAL(5,2);
BEGIN
    -- Only check if monthly_limit is set and positive
    IF NEW.monthly_limit > 0 THEN
        percentage_used := (NEW.current_spend / NEW.monthly_limit) * 100;

        -- Check for 75% warning
        IF percentage_used >= 75 AND percentage_used < 90 THEN
            INSERT INTO public.budget_alerts (user_id, budget_id, alert_type, threshold_percentage)
            VALUES (NEW.user_id, NEW.id, 'warning_75', 75.0)
            ON CONFLICT DO NOTHING;
            
            INSERT INTO public.notifications (user_id, type, title, message)
            VALUES (NEW.user_id, 'budget_warning', 'Budget Warning - 75%',
                    'You have used 75% of your monthly budget.')
            ON CONFLICT DO NOTHING;
        END IF;

        -- Check for 90% warning
        IF percentage_used >= 90 AND percentage_used < 100 THEN
            INSERT INTO public.budget_alerts (user_id, budget_id, alert_type, threshold_percentage)
            VALUES (NEW.user_id, NEW.id, 'warning_90', 90.0)
            ON CONFLICT DO NOTHING;
            
            INSERT INTO public.notifications (user_id, type, title, message)
            VALUES (NEW.user_id, 'budget_warning', 'Budget Warning - 90%',
                    'You have used 90% of your monthly budget. Consider reviewing your subscriptions.')
            ON CONFLICT DO NOTHING;
        END IF;

        -- Check for budget exceeded
        IF percentage_used >= 100 THEN
            INSERT INTO public.budget_alerts (user_id, budget_id, alert_type, threshold_percentage)
            VALUES (NEW.user_id, NEW.id, 'exceeded', 100.0)
            ON CONFLICT DO NOTHING;
            
            INSERT INTO public.notifications (user_id, type, title, message)
            VALUES (NEW.user_id, 'budget_warning', 'Budget Exceeded',
                    'You have exceeded your monthly budget by $' || ROUND(NEW.current_spend - NEW.monthly_limit, 2) || '.')
            ON CONFLICT DO NOTHING;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on budgets table to check thresholds
DROP TRIGGER IF EXISTS check_budget_thresholds_trigger ON public.budgets;
CREATE TRIGGER check_budget_thresholds_trigger
    AFTER UPDATE ON public.budgets
    FOR EACH ROW
    WHEN (NEW.current_spend IS DISTINCT FROM OLD.current_spend)
    EXECUTE FUNCTION check_budget_thresholds();
