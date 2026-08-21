-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: Fix RLS policies + add total_scans auto-increment trigger
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Fix history RLS: add WITH CHECK so INSERT works correctly
-- (PostgreSQL requires WITH CHECK for permissive INSERT/UPDATE policies)
DROP POLICY IF EXISTS "Allow users to manage their own history" ON public.history;

CREATE POLICY "Allow users to manage their own history"
    ON public.history FOR ALL
    USING      (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 2. Fix saved_plants RLS: same WITH CHECK fix
DROP POLICY IF EXISTS "Allow users to manage their own saved plants" ON public.saved_plants;

CREATE POLICY "Allow users to manage their own saved plants"
    ON public.saved_plants FOR ALL
    USING      (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 3. Fix profiles RLS: add WITH CHECK
DROP POLICY IF EXISTS "Allow users to insert/update their own profile" ON public.profiles;

CREATE POLICY "Allow users to insert/update their own profile"
    ON public.profiles FOR ALL
    USING      (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Auto-increment total_scans in profiles when a history row is inserted
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.increment_total_scans()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.profiles
    SET total_scans = total_scans + 1
    WHERE id = NEW.user_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop if exists so re-runs are safe
DROP TRIGGER IF EXISTS on_history_insert ON public.history;

CREATE TRIGGER on_history_insert
    AFTER INSERT ON public.history
    FOR EACH ROW
    EXECUTE FUNCTION public.increment_total_scans();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Auto-sync saved_plants count in profiles when saved_plants changes
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.sync_saved_plants_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.profiles
        SET saved_plants = saved_plants + 1
        WHERE id = NEW.user_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.profiles
        SET saved_plants = GREATEST(saved_plants - 1, 0)
        WHERE id = OLD.user_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_saved_plants_change ON public.saved_plants;

CREATE TRIGGER on_saved_plants_change
    AFTER INSERT OR DELETE ON public.saved_plants
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_saved_plants_count();

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Ensure plants table exists (if not already created)
--    This table stores the medicinal plant catalogue that history View uses.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.plants (
    id TEXT PRIMARY KEY,            -- e.g. 'Neem', 'Aloevera' (matches model labels)
    common_name TEXT,
    scientific_name TEXT,
    family TEXT,
    image_url TEXT,
    description TEXT,
    benefits TEXT[],
    traditional_uses TEXT[],
    dosage TEXT,
    preparation_methods TEXT[],
    safety TEXT[],
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for plants (public read)
ALTER TABLE public.plants ENABLE ROW LEVEL SECURITY;

-- Allow anyone (including unauthenticated) to read plants catalogue
DROP POLICY IF EXISTS "Public read access for plants" ON public.plants;
CREATE POLICY "Public read access for plants"
    ON public.plants FOR SELECT
    USING (true);
