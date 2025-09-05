-- Enhanced schema for Planner Pro
-- This schema includes additional optimizations and indexes for better performance

-- Create profiles table with enhanced structure
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  timezone text DEFAULT 'UTC',
  preferences jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create enhanced user_data table with better indexing
CREATE TYPE data_type_enum AS ENUM (
  'notes', 
  'goals', 
  'plans', 
  'drawings', 
  'subscriptions', 
  'transactions', 
  'budget_settings',
  'settings'
);

CREATE TABLE IF NOT EXISTS user_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  data_type data_type_enum NOT NULL,
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  version integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, data_type)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_user_data_user_id ON user_data(user_id);
CREATE INDEX IF NOT EXISTS idx_user_data_type ON user_data(data_type);
CREATE INDEX IF NOT EXISTS idx_user_data_updated_at ON user_data(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_data_data_gin ON user_data USING GIN (data);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;

-- Enhanced profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

CREATE POLICY "Users can view own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Enhanced user data policies
DROP POLICY IF EXISTS "Users can view own data" ON user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON user_data;
DROP POLICY IF EXISTS "Users can update own data" ON user_data;
DROP POLICY IF EXISTS "Users can delete own data" ON user_data;

CREATE POLICY "Users can view own data"
  ON user_data
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own data"
  ON user_data
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own data"
  ON user_data
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own data"
  ON user_data
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Enhanced function to handle profile creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, avatar_url, timezone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC')
  );
  
  -- Initialize default user data entries
  INSERT INTO user_data (user_id, data_type, data) VALUES
    (NEW.id, 'notes', '[]'::jsonb),
    (NEW.id, 'goals', '[]'::jsonb),
    (NEW.id, 'plans', '[]'::jsonb),
    (NEW.id, 'drawings', '[]'::jsonb),
    (NEW.id, 'subscriptions', '[]'::jsonb),
    (NEW.id, 'transactions', '[]'::jsonb),
    (NEW.id, 'budget_settings', '{"monthlyBudget": 0, "currency": "USD", "notifications": true, "warningThreshold": 80}'::jsonb),
    (NEW.id, 'settings', '{}'::jsonb);
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the user creation
  RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger for automatic profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Enhanced function to update updated_at timestamp with version increment
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  NEW.version = OLD.version + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_user_data_updated_at ON user_data;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_data_updated_at
  BEFORE UPDATE ON user_data
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function for data validation
CREATE OR REPLACE FUNCTION validate_user_data()
RETURNS trigger AS $$
BEGIN
  -- Validate that data is proper JSON
  IF NEW.data IS NULL THEN
    NEW.data = '[]'::jsonb;
  END IF;
  
  -- Add basic validation based on data type
  CASE NEW.data_type
    WHEN 'budget_settings' THEN
      IF NOT (NEW.data ? 'monthlyBudget' AND NEW.data ? 'currency') THEN
        RAISE EXCEPTION 'Budget settings must include monthlyBudget and currency';
      END IF;
    ELSE
      -- For array types, ensure it's an array
      IF NEW.data_type IN ('notes', 'goals', 'plans', 'drawings', 'subscriptions', 'transactions') THEN
        IF jsonb_typeof(NEW.data) != 'array' THEN
          NEW.data = '[]'::jsonb;
        END IF;
      END IF;
  END CASE;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create validation trigger
CREATE TRIGGER validate_user_data_trigger
  BEFORE INSERT OR UPDATE ON user_data
  FOR EACH ROW EXECUTE FUNCTION validate_user_data();

-- Create views for better data access
CREATE OR REPLACE VIEW user_data_summary AS
SELECT 
  u.user_id,
  p.email,
  p.full_name,
  u.data_type,
  CASE 
    WHEN jsonb_typeof(u.data) = 'array' THEN jsonb_array_length(u.data)
    ELSE 1
  END as item_count,
  u.updated_at,
  u.version
FROM user_data u
JOIN profiles p ON u.user_id = p.id;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON user_data TO authenticated;
GRANT SELECT ON user_data_summary TO authenticated;