-- Create profiles table (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  height_m DECIMAL(4,2),
  weight_kg DECIMAL(5,1),
  max_heart_rate INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create daily_recovery table
CREATE TABLE public.daily_recovery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  recovery_score INTEGER CHECK (recovery_score >= 0 AND recovery_score <= 100),
  hrv_ms DECIMAL(5,1),
  resting_hr INTEGER,
  spo2_percentage DECIMAL(4,1),
  skin_temp_celsius DECIMAL(4,1),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create daily_sleep table
CREATE TABLE public.daily_sleep (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_hours DECIMAL(4,2),
  deep_sleep_hours DECIMAL(4,2),
  rem_sleep_hours DECIMAL(4,2),
  light_sleep_hours DECIMAL(4,2),
  awake_hours DECIMAL(4,2),
  performance_percentage INTEGER CHECK (performance_percentage >= 0 AND performance_percentage <= 100),
  efficiency_percentage INTEGER CHECK (efficiency_percentage >= 0 AND efficiency_percentage <= 100),
  consistency_percentage INTEGER CHECK (consistency_percentage >= 0 AND consistency_percentage <= 100),
  respiratory_rate DECIMAL(4,1),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create daily_strain table
CREATE TABLE public.daily_strain (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  strain_score DECIMAL(4,1) CHECK (strain_score >= 0 AND strain_score <= 21),
  calories_burned INTEGER,
  avg_heart_rate INTEGER,
  max_heart_rate INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create workouts table
CREATE TABLE public.workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  workout_type TEXT NOT NULL,
  strain_score DECIMAL(4,1),
  calories INTEGER,
  duration_minutes INTEGER,
  avg_heart_rate INTEGER,
  max_heart_rate INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create daily_nutrition table (for manual kcal and protein tracking)
CREATE TABLE public.daily_nutrition (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein_grams INTEGER NOT NULL DEFAULT 0,
  target_calories INTEGER DEFAULT 2500,
  target_protein_grams INTEGER DEFAULT 180,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_recovery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_sleep ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_strain ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_nutrition ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for daily_recovery
CREATE POLICY "Users can view their own recovery data"
  ON public.daily_recovery FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own recovery data"
  ON public.daily_recovery FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own recovery data"
  ON public.daily_recovery FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own recovery data"
  ON public.daily_recovery FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for daily_sleep
CREATE POLICY "Users can view their own sleep data"
  ON public.daily_sleep FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sleep data"
  ON public.daily_sleep FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sleep data"
  ON public.daily_sleep FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sleep data"
  ON public.daily_sleep FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for daily_strain
CREATE POLICY "Users can view their own strain data"
  ON public.daily_strain FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own strain data"
  ON public.daily_strain FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own strain data"
  ON public.daily_strain FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own strain data"
  ON public.daily_strain FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for workouts
CREATE POLICY "Users can view their own workouts"
  ON public.workouts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own workouts"
  ON public.workouts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workouts"
  ON public.workouts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own workouts"
  ON public.workouts FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for daily_nutrition
CREATE POLICY "Users can view their own nutrition data"
  ON public.daily_nutrition FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own nutrition data"
  ON public.daily_nutrition FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own nutrition data"
  ON public.daily_nutrition FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own nutrition data"
  ON public.daily_nutrition FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_daily_nutrition_updated_at
  BEFORE UPDATE ON public.daily_nutrition
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to handle new user signup (creates profile automatically)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create indexes for better performance
CREATE INDEX idx_daily_recovery_user_date ON public.daily_recovery(user_id, date DESC);
CREATE INDEX idx_daily_sleep_user_date ON public.daily_sleep(user_id, date DESC);
CREATE INDEX idx_daily_strain_user_date ON public.daily_strain(user_id, date DESC);
CREATE INDEX idx_workouts_user_date ON public.workouts(user_id, date DESC);
CREATE INDEX idx_daily_nutrition_user_date ON public.daily_nutrition(user_id, date DESC);