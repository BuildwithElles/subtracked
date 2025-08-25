-- Enhanced budgets table migration
-- This migration adds additional functionality for budget management and tracking

-- Add additional columns to budgets table if they don't exist
ALTER TABLE budgets 
ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS spent_amount DECIMAL(10,2) DEFAULT 0 CHECK (spent_amount >= 0),
ADD COLUMN IF NOT EXISTS rollover_unused BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS notification_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS description TEXT;

-- Create budget_entries table for tracking individual budget allocations
CREATE TABLE IF NOT EXISTS budget_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
    entry_type VARCHAR(20) NOT NULL DEFAULT 'allocation' CHECK (entry_type IN ('allocation', 'spent', 'adjustment')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create budget_alerts table for managing budget notifications
CREATE TABLE IF NOT EXISTS budget_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
    alert_type VARCHAR(20) NOT NULL CHECK (alert_type IN ('threshold_reached', 'budget_exceeded', 'period_ending')),
    threshold_percentage DECIMAL(3,2), -- For threshold alerts
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for the new tables
CREATE INDEX IF NOT EXISTS idx_budget_entries_budget_id ON budget_entries(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_entries_subscription_id ON budget_entries(subscription_id);
CREATE INDEX IF NOT EXISTS idx_budget_entries_entry_date ON budget_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_budget_entries_entry_type ON budget_entries(entry_type);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_budget_id ON budget_alerts(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_is_sent ON budget_alerts(is_sent);

-- Create function to calculate budget spending from subscriptions
CREATE OR REPLACE FUNCTION calculate_budget_spending(budget_uuid UUID)
RETURNS DECIMAL AS $$
DECLARE
    total_spending DECIMAL := 0;
    subscription_record RECORD;
BEGIN
    -- Get the budget details
    SELECT * INTO budget_record FROM budgets WHERE id = budget_uuid;
    
    -- Calculate spending based on subscriptions in the budget's categories
    FOR subscription_record IN 
        SELECT s.*, c.id as category_id
        FROM subscriptions s
        LEFT JOIN categories c ON s.category_id = c.id
        WHERE s.user_id = (SELECT user_id FROM budgets WHERE id = budget_uuid)
        AND s.is_active = true
        AND (
            array_length((SELECT category_ids FROM budgets WHERE id = budget_uuid), 1) IS NULL 
            OR c.id = ANY((SELECT category_ids FROM budgets WHERE id = budget_uuid))
        )
    LOOP
        -- Convert subscription cost to monthly equivalent for comparison
        CASE subscription_record.billing_cycle
            WHEN 'weekly' THEN
                total_spending := total_spending + (subscription_record.cost * 4.33); -- Average weeks per month
            WHEN 'monthly' THEN
                total_spending := total_spending + subscription_record.cost;
            WHEN 'quarterly' THEN
                total_spending := total_spending + (subscription_record.cost / 3);
            WHEN 'yearly' THEN
                total_spending := total_spending + (subscription_record.cost / 12);
            ELSE
                total_spending := total_spending + subscription_record.cost; -- Default to monthly
        END CASE;
    END LOOP;
    
    -- Adjust for budget period
    SELECT period INTO budget_period FROM budgets WHERE id = budget_uuid;
    CASE budget_period
        WHEN 'weekly' THEN
            total_spending := total_spending / 4.33;
        WHEN 'monthly' THEN
            -- Already in monthly terms
        WHEN 'quarterly' THEN
            total_spending := total_spending * 3;
        WHEN 'yearly' THEN
            total_spending := total_spending * 12;
    END CASE;
    
    RETURN COALESCE(total_spending, 0);
END;
$$ LANGUAGE plpgsql;

-- Create function to update budget spent amount
CREATE OR REPLACE FUNCTION update_budget_spent_amount()
RETURNS TRIGGER AS $$
DECLARE
    budget_record RECORD;
    calculated_spending DECIMAL;
BEGIN
    -- Update all budgets that might be affected by this subscription change
    FOR budget_record IN 
        SELECT DISTINCT b.*
        FROM budgets b
        WHERE b.user_id = COALESCE(NEW.user_id, OLD.user_id)
        AND b.is_active = true
    LOOP
        calculated_spending := calculate_budget_spending(budget_record.id);
        
        UPDATE budgets 
        SET spent_amount = calculated_spending,
            updated_at = NOW()
        WHERE id = budget_record.id;
        
        -- Check if we need to create alerts
        IF calculated_spending >= (budget_record.amount * budget_record.alert_threshold) THEN
            INSERT INTO budget_alerts (budget_id, alert_type, threshold_percentage)
            VALUES (budget_record.id, 'threshold_reached', budget_record.alert_threshold)
            ON CONFLICT DO NOTHING;
        END IF;
        
        IF calculated_spending > budget_record.amount THEN
            INSERT INTO budget_alerts (budget_id, alert_type)
            VALUES (budget_record.id, 'budget_exceeded')
            ON CONFLICT DO NOTHING;
        END IF;
    END LOOP;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update budget spending when subscriptions change
CREATE TRIGGER update_budget_spending_on_subscription_change
    AFTER INSERT OR UPDATE OR DELETE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_budget_spent_amount();

-- Create function to get budget utilization percentage
CREATE OR REPLACE FUNCTION get_budget_utilization(budget_uuid UUID)
RETURNS DECIMAL AS $$
DECLARE
    budget_amount DECIMAL;
    spent_amount DECIMAL;
BEGIN
    SELECT amount, spent_amount 
    INTO budget_amount, spent_amount
    FROM budgets 
    WHERE id = budget_uuid;
    
    IF budget_amount = 0 THEN
        RETURN 0;
    END IF;
    
    RETURN ROUND((spent_amount / budget_amount) * 100, 2);
END;
$$ LANGUAGE plpgsql;
