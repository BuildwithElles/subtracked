-- Create default categories function
-- This migration adds a function to create default categories for users

-- Create function to create default categories for a user
CREATE OR REPLACE FUNCTION create_default_categories(user_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    categories_created INTEGER := 0;
    category_record RECORD;
    default_categories CONSTANT JSON := '[
        {"name": "Streaming", "color": "#ef4444", "icon": "play-circle"},
        {"name": "Software", "color": "#3b82f6", "icon": "monitor"},
        {"name": "Music", "color": "#8b5cf6", "icon": "music"},
        {"name": "Cloud Storage", "color": "#06b6d4", "icon": "cloud"},
        {"name": "Gaming", "color": "#10b981", "icon": "gamepad-2"},
        {"name": "News & Media", "color": "#f59e0b", "icon": "newspaper"},
        {"name": "Productivity", "color": "#84cc16", "icon": "briefcase"},
        {"name": "Health & Fitness", "color": "#f97316", "icon": "heart"},
        {"name": "Education", "color": "#6366f1", "icon": "book-open"},
        {"name": "Other", "color": "#6b7280", "icon": "tag"}
    ]'::JSON;
BEGIN
    -- Check if user exists (optional validation)
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = user_uuid) THEN
        RAISE EXCEPTION 'User with UUID % does not exist', user_uuid;
    END IF;
    
    -- Insert default categories if they don't already exist
    FOR category_record IN 
        SELECT 
            (value->>'name')::VARCHAR(100) as name,
            (value->>'color')::VARCHAR(7) as color,
            (value->>'icon')::VARCHAR(50) as icon
        FROM JSON_ARRAY_ELEMENTS(default_categories)
    LOOP
        -- Check if category already exists
        IF NOT EXISTS (
            SELECT 1 FROM categories 
            WHERE name = category_record.name
        ) THEN
            INSERT INTO categories (name, color, icon)
            VALUES (category_record.name, category_record.color, category_record.icon);
            
            categories_created := categories_created + 1;
        END IF;
    END LOOP;
    
    RETURN categories_created;
END;
$$ LANGUAGE plpgsql;

-- Create function to setup initial data for a new user
CREATE OR REPLACE FUNCTION setup_new_user(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
    categories_created INTEGER;
    sample_budget_id UUID;
    result JSON;
BEGIN
    -- Create default categories
    categories_created := create_default_categories(user_uuid);
    
    -- Create a sample budget for the user
    INSERT INTO budgets (user_id, name, amount, period, description, is_active)
    VALUES (
        user_uuid,
        'Monthly Subscriptions Budget',
        100.00,
        'monthly',
        'Default budget for managing monthly subscriptions',
        true
    ) RETURNING id INTO sample_budget_id;
    
    -- Return summary of what was created
    result := JSON_BUILD_OBJECT(
        'user_id', user_uuid,
        'categories_created', categories_created,
        'sample_budget_created', sample_budget_id IS NOT NULL,
        'sample_budget_id', sample_budget_id,
        'setup_completed_at', NOW()
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create function to clean up user data (for testing purposes)
CREATE OR REPLACE FUNCTION cleanup_user_data(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
    subscriptions_deleted INTEGER;
    budgets_deleted INTEGER;
    result JSON;
BEGIN
    -- Delete user's subscriptions (cascades to reminders and history)
    DELETE FROM subscriptions WHERE user_id = user_uuid;
    GET DIAGNOSTICS subscriptions_deleted = ROW_COUNT;
    
    -- Delete user's budgets (cascades to entries and alerts)
    DELETE FROM budgets WHERE user_id = user_uuid;
    GET DIAGNOSTICS budgets_deleted = ROW_COUNT;
    
    -- Return summary of what was deleted
    result := JSON_BUILD_OBJECT(
        'user_id', user_uuid,
        'subscriptions_deleted', subscriptions_deleted,
        'budgets_deleted', budgets_deleted,
        'cleanup_completed_at', NOW()
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create trigger function to automatically setup new users
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Setup initial data for the new user
    PERFORM setup_new_user(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically setup new users
-- Note: This trigger is commented out by default to avoid issues in development
-- Uncomment when ready to enable automatic user setup
/*
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();
*/

-- Create a test function to validate the setup
CREATE OR REPLACE FUNCTION test_user_setup()
RETURNS TABLE (
    test_name TEXT,
    success BOOLEAN,
    message TEXT
) AS $$
DECLARE
    test_user_id UUID := '00000000-0000-0000-0000-000000000001';
    categories_count INTEGER;
    setup_result JSON;
BEGIN
    -- Test 1: Check if default categories exist
    SELECT COUNT(*) INTO categories_count FROM categories;
    
    RETURN QUERY SELECT 
        'Default categories exist'::TEXT,
        categories_count >= 10,
        FORMAT('Found %s categories', categories_count)::TEXT;
    
    -- Test 2: Test create_default_categories function
    BEGIN
        SELECT create_default_categories(test_user_id) INTO categories_count;
        RETURN QUERY SELECT 
            'create_default_categories function'::TEXT,
            true,
            FORMAT('Function executed successfully, would create %s categories', categories_count)::TEXT;
    EXCEPTION WHEN OTHERS THEN
        RETURN QUERY SELECT 
            'create_default_categories function'::TEXT,
            false,
            SQLERRM::TEXT;
    END;
    
    -- Test 3: Test idempotency (running again should create 0 new categories)
    BEGIN
        SELECT create_default_categories(test_user_id) INTO categories_count;
        RETURN QUERY SELECT 
            'Function idempotency'::TEXT,
            categories_count = 0,
            FORMAT('Second run created %s categories (should be 0)', categories_count)::TEXT;
    EXCEPTION WHEN OTHERS THEN
        RETURN QUERY SELECT 
            'Function idempotency'::TEXT,
            false,
            SQLERRM::TEXT;
    END;
END;
$$ LANGUAGE plpgsql;
