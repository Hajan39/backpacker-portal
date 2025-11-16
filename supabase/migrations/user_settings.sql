-- Create user_settings table
-- Stores user preferences, notifications, and privacy settings

CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  notifications JSONB DEFAULT '{
    "email": true,
    "push": false,
    "marketing": false
  }'::jsonb,
  privacy JSONB DEFAULT '{
    "profileVisibility": "public",
    "showEmail": false,
    "showLocation": true
  }'::jsonb,
  preferences JSONB DEFAULT '{
    "theme": "system",
    "language": "en"
  }'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX idx_user_settings_created_at ON user_settings(created_at);

-- Create partial indexes for JSONB fields (for common queries)
CREATE INDEX idx_user_settings_notifications_email ON user_settings USING gin ((notifications->'email'));
CREATE INDEX idx_user_settings_privacy_visibility ON user_settings USING gin ((privacy->'profileVisibility'));

-- Enable Row Level Security
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can only manage their own settings
CREATE POLICY "Users can manage their own settings" ON user_settings
  FOR ALL USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_user_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_user_settings_updated_at();

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON user_settings TO authenticated;
