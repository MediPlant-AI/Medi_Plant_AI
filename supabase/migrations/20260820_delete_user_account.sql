-- ==============================================================================
-- SUPABASE SQL MIGRATION: Permanent User Account Deletion Function
-- ==============================================================================
-- Run this in your Supabase Dashboard -> SQL Editor
-- 
-- Standard users cannot delete rows directly from auth.users via client SDK.
-- This RPC function uses SECURITY DEFINER privileges to securely allow logged-in
-- users to permanently remove their credentials and data from Supabase.

CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Get ID of currently logged-in authenticated user
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- 1. Clean up user data from public tables
  DELETE FROM public.history WHERE user_id = v_user_id;
  DELETE FROM public.saved_plants WHERE user_id = v_user_id;
  DELETE FROM public.profiles WHERE id = v_user_id;

  -- 2. Delete user from auth.users (permanently removes login credentials)
  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

-- Grant execution permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.delete_user_account() TO authenticated;
