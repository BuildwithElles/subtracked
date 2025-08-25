-- Seed file for Subtracker application
-- This file contains initial data for development and testing

-- Note: This seed file will be run after migrations during `supabase db reset`

-- The categories are already inserted in the initial migration
-- This seed file can be used for additional test data

-- Insert some example data for development/testing
-- (This will only work if there are actual users in the system)

-- Example: Create a test user and data (commented out for production)
/*
-- This would typically be handled by the auth system, but for local testing:
INSERT INTO auth.users (id, email, created_at, updated_at, email_confirmed_at)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'test@subtracker.com',
    NOW(),
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Create sample subscriptions for the test user
INSERT INTO subscriptions (
    user_id, 
    category_id, 
    name, 
    cost, 
    billing_cycle, 
    next_billing_date,
    description,
    website_url
) VALUES 
(
    '11111111-1111-1111-1111-111111111111',
    (SELECT id FROM categories WHERE name = 'Streaming' LIMIT 1),
    'Netflix',
    15.99,
    'monthly',
    CURRENT_DATE + INTERVAL '30 days',
    'Premium streaming service',
    'https://netflix.com'
),
(
    '11111111-1111-1111-1111-111111111111',
    (SELECT id FROM categories WHERE name = 'Software' LIMIT 1),
    'GitHub Pro',
    4.00,
    'monthly',
    CURRENT_DATE + INTERVAL '15 days',
    'Professional development platform',
    'https://github.com'
),
(
    '11111111-1111-1111-1111-111111111111',
    (SELECT id FROM categories WHERE name = 'Music' LIMIT 1),
    'Spotify Premium',
    9.99,
    'monthly',
    CURRENT_DATE + INTERVAL '20 days',
    'Music streaming service',
    'https://spotify.com'
);

-- Create sample budget for the test user
INSERT INTO budgets (
    user_id,
    name,
    amount,
    period,
    description,
    category_ids
) VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Entertainment Budget',
    50.00,
    'monthly',
    'Budget for streaming and entertainment subscriptions',
    ARRAY[
        (SELECT id FROM categories WHERE name = 'Streaming' LIMIT 1),
        (SELECT id FROM categories WHERE name = 'Music' LIMIT 1)
    ]
);
*/

-- Function to create sample data for any user (useful for testing)
CREATE OR REPLACE FUNCTION create_sample_data(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
    streaming_category_id UUID;
    software_category_id UUID;
    music_category_id UUID;
    sample_subscriptions_created INTEGER := 0;
    sample_budget_id UUID;
    result JSON;
BEGIN
    -- Get category IDs
    SELECT id INTO streaming_category_id FROM categories WHERE name = 'Streaming' LIMIT 1;
    SELECT id INTO software_category_id FROM categories WHERE name = 'Software' LIMIT 1;
    SELECT id INTO music_category_id FROM categories WHERE name = 'Music' LIMIT 1;
    
    -- Create sample subscriptions
    INSERT INTO subscriptions (user_id, category_id, name, cost, billing_cycle, next_billing_date, description, website_url)
    VALUES 
        (user_uuid, streaming_category_id, 'Netflix', 15.99, 'monthly', CURRENT_DATE + INTERVAL '30 days', 'Premium streaming service', 'https://netflix.com'),
        (user_uuid, software_category_id, 'GitHub Pro', 4.00, 'monthly', CURRENT_DATE + INTERVAL '15 days', 'Professional development platform', 'https://github.com'),
        (user_uuid, music_category_id, 'Spotify Premium', 9.99, 'monthly', CURRENT_DATE + INTERVAL '20 days', 'Music streaming service', 'https://spotify.com');
    
    sample_subscriptions_created := 3;
    
    -- Create sample budget
    INSERT INTO budgets (user_id, name, amount, period, description, category_ids)
    VALUES (
        user_uuid,
        'Entertainment Budget',
        50.00,
        'monthly',
        'Budget for streaming and entertainment subscriptions',
        ARRAY[streaming_category_id, music_category_id]
    ) RETURNING id INTO sample_budget_id;
    
    -- Return summary
    result := JSON_BUILD_OBJECT(
        'user_id', user_uuid,
        'sample_subscriptions_created', sample_subscriptions_created,
        'sample_budget_created', sample_budget_id IS NOT NULL,
        'sample_budget_id', sample_budget_id,
        'created_at', NOW()
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Add some helpful comments about the schema
COMMENT ON TABLE categories IS 'Predefined categories for organizing subscriptions';
COMMENT ON TABLE subscriptions IS 'User subscription records with billing and reminder information';
COMMENT ON TABLE budgets IS 'User-defined budgets for controlling subscription spending';
COMMENT ON TABLE subscription_reminders IS 'Automated reminders for upcoming subscription charges';
COMMENT ON TABLE subscription_history IS 'Audit trail for subscription changes';
COMMENT ON TABLE budget_entries IS 'Individual budget allocation and spending entries';
COMMENT ON TABLE budget_alerts IS 'Notifications for budget thresholds and overages';

COMMENT ON FUNCTION create_default_categories(UUID) IS 'Creates default subscription categories for a user';
COMMENT ON FUNCTION setup_new_user(UUID) IS 'Complete setup process for a new user including categories and sample budget';
COMMENT ON FUNCTION create_sample_data(UUID) IS 'Creates sample subscriptions and budget for testing purposes';
COMMENT ON FUNCTION calculate_budget_spending(UUID) IS 'Calculates total spending for a budget based on active subscriptions';
COMMENT ON FUNCTION get_budget_utilization(UUID) IS 'Returns budget utilization percentage';
