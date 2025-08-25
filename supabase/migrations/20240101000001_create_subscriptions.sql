-- Enhanced subscriptions table migration
-- This migration adds additional fields and constraints for subscription management

-- Add additional columns to subscriptions table if they don't exist
ALTER TABLE subscriptions 
ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS reminder_days_before INTEGER DEFAULT 3 CHECK (reminder_days_before >= 0),
ADD COLUMN IF NOT EXISTS auto_renewal BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS last_payment_date DATE,
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50),
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Create subscription_reminders table for managing notifications
CREATE TABLE IF NOT EXISTS subscription_reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    reminder_date DATE NOT NULL,
    reminder_type VARCHAR(20) NOT NULL DEFAULT 'billing' CHECK (reminder_type IN ('billing', 'trial_ending', 'renewal')),
    is_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create subscription_history table for tracking changes
CREATE TABLE IF NOT EXISTS subscription_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    field_name VARCHAR(50) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    changed_by UUID REFERENCES auth.users(id),
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for the new tables
CREATE INDEX IF NOT EXISTS idx_subscription_reminders_subscription_id ON subscription_reminders(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_reminders_reminder_date ON subscription_reminders(reminder_date);
CREATE INDEX IF NOT EXISTS idx_subscription_reminders_is_sent ON subscription_reminders(is_sent);
CREATE INDEX IF NOT EXISTS idx_subscription_history_subscription_id ON subscription_history(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_history_changed_at ON subscription_history(changed_at);

-- Create function to automatically create reminders when subscription is created/updated
CREATE OR REPLACE FUNCTION create_subscription_reminder()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete existing reminders for this subscription
    DELETE FROM subscription_reminders 
    WHERE subscription_id = NEW.id AND is_sent = false;
    
    -- Create new reminder if subscription is active
    IF NEW.is_active = true AND NEW.next_billing_date IS NOT NULL THEN
        INSERT INTO subscription_reminders (subscription_id, reminder_date, reminder_type)
        VALUES (
            NEW.id,
            NEW.next_billing_date - INTERVAL '1 day' * COALESCE(NEW.reminder_days_before, 3),
            'billing'
        );
        
        -- Create trial ending reminder if applicable
        IF NEW.has_free_trial = true AND NEW.trial_end_date IS NOT NULL AND NEW.trial_end_date > CURRENT_DATE THEN
            INSERT INTO subscription_reminders (subscription_id, reminder_date, reminder_type)
            VALUES (
                NEW.id,
                NEW.trial_end_date - INTERVAL '2 days',
                'trial_ending'
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic reminder creation
CREATE TRIGGER subscription_reminder_trigger
    AFTER INSERT OR UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION create_subscription_reminder();

-- Create function to log subscription changes
CREATE OR REPLACE FUNCTION log_subscription_changes()
RETURNS TRIGGER AS $$
DECLARE
    field_record RECORD;
BEGIN
    -- Only log if this is an update
    IF TG_OP = 'UPDATE' THEN
        -- Check each field for changes
        IF OLD.name != NEW.name THEN
            INSERT INTO subscription_history (subscription_id, field_name, old_value, new_value)
            VALUES (NEW.id, 'name', OLD.name, NEW.name);
        END IF;
        
        IF OLD.cost != NEW.cost THEN
            INSERT INTO subscription_history (subscription_id, field_name, old_value, new_value)
            VALUES (NEW.id, 'cost', OLD.cost::text, NEW.cost::text);
        END IF;
        
        IF OLD.billing_cycle != NEW.billing_cycle THEN
            INSERT INTO subscription_history (subscription_id, field_name, old_value, new_value)
            VALUES (NEW.id, 'billing_cycle', OLD.billing_cycle, NEW.billing_cycle);
        END IF;
        
        IF OLD.is_active != NEW.is_active THEN
            INSERT INTO subscription_history (subscription_id, field_name, old_value, new_value)
            VALUES (NEW.id, 'is_active', OLD.is_active::text, NEW.is_active::text);
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for subscription change logging
CREATE TRIGGER subscription_history_trigger
    AFTER UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION log_subscription_changes();
