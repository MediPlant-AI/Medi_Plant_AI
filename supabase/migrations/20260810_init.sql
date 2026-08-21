-- 1. Create Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    email TEXT,
    phone TEXT,
    avatar TEXT,
    location TEXT,
    bio TEXT,
    total_scans INTEGER DEFAULT 0,
    accuracy NUMERIC DEFAULT 100.0,
    saved_plants INTEGER DEFAULT 0,
    questions_asked INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Allow users to read their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Allow users to insert/update their own profile"
    ON public.profiles FOR ALL
    USING (auth.uid() = id);

-- 2. Create Saved Plants Table
CREATE TABLE IF NOT EXISTS public.saved_plants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plant_id TEXT NOT NULL,
    saved_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, plant_id)
);

-- Enable RLS for saved_plants
ALTER TABLE public.saved_plants ENABLE ROW LEVEL SECURITY;

-- Saved Plants Policies
CREATE POLICY "Allow users to manage their own saved plants"
    ON public.saved_plants FOR ALL
    USING (auth.uid() = user_id);

-- 3. Create History Table
CREATE TABLE IF NOT EXISTS public.history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plant_id TEXT,
    common_name TEXT,
    scientific_name TEXT,
    image TEXT,
    confidence NUMERIC,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for history
ALTER TABLE public.history ENABLE ROW LEVEL SECURITY;

-- History Policies
CREATE POLICY "Allow users to manage their own history"
    ON public.history FOR ALL
    USING (auth.uid() = user_id);

-- 4. Automatically Sync Auth Users to Profiles (Optional Helper trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, avatar, total_scans, accuracy, saved_plants, questions_asked)
    VALUES (
        new.id,
        coalesce(new.raw_user_meta_data->>'full_name', 'MediPlant User'),
        new.email,
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop',
        0,
        100.0,
        0,
        0
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Storage Buckets configuration
-- Run this to initialize buckets in the storage schema
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('avatars', 'avatars', true),
    ('scans', 'scans', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for Avatars bucket (public read, owner write)
CREATE POLICY "Public read access for avatars"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

CREATE POLICY "Owner write access for avatars"
    ON storage.objects FOR ALL
    USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage Policies for Scans bucket (private owner-only read/write)
CREATE POLICY "Owner access for scans"
    ON storage.objects FOR ALL
    USING (bucket_id = 'scans' AND auth.uid()::text = (storage.foldername(name))[1]);
