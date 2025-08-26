-- Email integration and subscription detection tables

-- Store user email account connections
CREATE TABLE user_email_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_address TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'gmail', -- gmail, outlook, etc.
  access_token TEXT, -- encrypted OAuth token
  refresh_token TEXT, -- encrypted OAuth refresh token
  token_expires_at TIMESTAMPTZ,
  sync_enabled BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, email_address, provider)
);

-- Store detected subscriptions from emails before user approval
CREATE TABLE detected_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_account_id UUID NOT NULL REFERENCES user_email_accounts(id) ON DELETE CASCADE,
  
  -- Email source information
  email_id TEXT NOT NULL, -- Gmail message ID
  email_subject TEXT,
  email_sender TEXT,
  email_date TIMESTAMPTZ,
  email_snippet TEXT,
  
  -- Detected subscription details
  detected_name TEXT NOT NULL,
  detected_cost DECIMAL(10,2),
  detected_currency TEXT DEFAULT 'USD',
  detected_billing_cycle TEXT, -- monthly, yearly, etc.
  detected_category TEXT,
  detected_website_url TEXT,
  
  -- AI confidence and processing
  confidence_score DECIMAL(3,2), -- 0.00 to 1.00
  detection_method TEXT, -- 'ai_agent', 'keyword_match', 'pattern_match'
  raw_email_content TEXT, -- for reprocessing if needed
  
  -- User decision
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'ignored')),
  user_reviewed_at TIMESTAMPTZ,
  
  -- If approved, link to actual subscription
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(email_account_id, email_id)
);

-- Store email sync history and statistics
CREATE TABLE email_sync_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_account_id UUID NOT NULL REFERENCES user_email_accounts(id) ON DELETE CASCADE,
  
  sync_type TEXT NOT NULL CHECK (sync_type IN ('initial', 'incremental', 'weekly_scan')),
  sync_started_at TIMESTAMPTZ DEFAULT NOW(),
  sync_completed_at TIMESTAMPTZ,
  
  emails_processed INTEGER DEFAULT 0,
  subscriptions_detected INTEGER DEFAULT 0,
  errors_count INTEGER DEFAULT 0,
  
  status TEXT DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),
  error_message TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX idx_user_email_accounts_user_id ON user_email_accounts(user_id);
CREATE INDEX idx_user_email_accounts_sync_enabled ON user_email_accounts(sync_enabled) WHERE sync_enabled = true;

CREATE INDEX idx_detected_subscriptions_user_id ON detected_subscriptions(user_id);
CREATE INDEX idx_detected_subscriptions_status ON detected_subscriptions(status);
CREATE INDEX idx_detected_subscriptions_email_account ON detected_subscriptions(email_account_id);
CREATE INDEX idx_detected_subscriptions_pending ON detected_subscriptions(user_id, status) WHERE status = 'pending';

CREATE INDEX idx_email_sync_logs_user_id ON email_sync_logs(user_id);
CREATE INDEX idx_email_sync_logs_account_id ON email_sync_logs(email_account_id);
CREATE INDEX idx_email_sync_logs_sync_type ON email_sync_logs(sync_type);

-- Enable RLS
ALTER TABLE user_email_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE detected_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_sync_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can manage their own email accounts" ON user_email_accounts
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own detected subscriptions" ON detected_subscriptions
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own sync logs" ON email_sync_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Service role can insert sync logs
CREATE POLICY "Service can manage sync logs" ON email_sync_logs
  FOR ALL USING (auth.role() = 'service_role');

-- Add email sync settings to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_sync_enabled BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_email_sync TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_sync_frequency TEXT DEFAULT 'weekly' CHECK (email_sync_frequency IN ('daily', 'weekly', 'monthly'));

-- Update the updated_at trigger for new tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_email_accounts_updated_at BEFORE UPDATE ON user_email_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_detected_subscriptions_updated_at BEFORE UPDATE ON detected_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
