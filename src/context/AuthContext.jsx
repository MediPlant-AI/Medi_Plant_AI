import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config';

const AuthContext = createContext(null);

const DEFAULT_MOCK_USER = {
  uid: 'mock-user-001',
  fullName: 'Shraddha Patil',
  email: 'shraddha@example.com',
  phone: '+91 98765 43210',
  location: 'Pune, Maharashtra',
  bio: 'Ayurveda enthusiast exploring the science behind traditional medicinal plants.',
  avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop',
  stats: {
    totalScans: 24,
    accuracy: 98.65,
    savedPlants: 12,
    questionsAsked: 18,
  },
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // `initializing` is ONLY true during the very first cold-start check for
  // a stored session. AppNavigator uses this (not `loading`) to decide
  // whether to render a blank screen — otherwise every login()/logout()
  // call would also blank + remount the whole navigator, wiping out any
  // local screen state (like an error message) set right before it.
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Flag to indicate registration is in progress – used to suppress auto-login on SIGNED_IN events
  const registeringRef = useRef(false);

  const useMock = useMemo(() => {
    return SUPABASE_URL === 'SUPABASE_URL' || SUPABASE_ANON_KEY === 'SUPABASE_ANON_KEY';
  }, []);

  const fetchProfile = useCallback(async (userId, email, metaFullName) => {
    try {
      const { data: profile, error: fetchErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (fetchErr) {
        console.warn('Failed to fetch profile from Supabase, using auth metadata values:', fetchErr);
        return {
          uid: userId,
          fullName: metaFullName || email?.split('@')[0] || 'User',
          email: email,
          phone: '',
          bio: '',
          location: '',
          avatar: null,
          stats: { totalScans: 0, accuracy: 100.0, savedPlants: 0, questionsAsked: 0 }
        };
      }

      return {
        uid: userId,
        fullName: profile.full_name || metaFullName || email?.split('@')[0] || 'User',
        email: email,
        phone: profile.phone || '',
        bio: profile.bio || '',
        location: profile.location || '',
        avatar: profile.avatar || null,
        stats: {
          totalScans: profile.total_scans || 0,
          accuracy: profile.accuracy ? parseFloat(profile.accuracy) : 100.0,
          savedPlants: profile.saved_plants || 0,
          questionsAsked: profile.questions_asked || 0,
        }
      };
    } catch (err) {
      console.warn('Error fetching profile:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    if (useMock) {
      console.warn('Supabase not configured, using mock user session');
      setUser(null);
      setInitializing(false);
      return;
    }

    // Subscribe to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // If we are in the middle of a registration flow, ignore any SIGNED_IN events
      if (registeringRef.current && event === 'SIGNED_IN') {
        // Prevent auto-login immediately after sign-up
        setInitializing(false);
        return;
      }

      // If the event is SIGNED_UP we deliberately skip setting a user – registration should keep the app on the login screen
      if (event === 'SIGNED_UP') {
        setInitializing(false);
        return;
      }

      if (session?.user) {
        const metaName = session.user.user_metadata?.full_name;
        const mappedUser = await fetchProfile(session.user.id, session.user.email, metaName);
        setUser(mappedUser);
      } else {
        // No active session – ensure user is cleared
        setUser(null);
      }
      setInitializing(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [useMock, fetchProfile]);

  const login = useCallback(async ({ email, password }) => {
    setLoading(true);
    setError(null);
    try {
      if (useMock) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        setUser({ ...DEFAULT_MOCK_USER, email });
        return DEFAULT_MOCK_USER;
      } else {
        const { data, error: authErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authErr) throw authErr;
        const metaName = data.user.user_metadata?.full_name;
        const mappedUser = await fetchProfile(data.user.id, data.user.email, metaName);
        setUser(mappedUser);
        return data.user;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [useMock, fetchProfile]);

  const register = useCallback(async ({ fullName, email, phone, bio, location, password }) => {
    setLoading(true);
    setError(null);
    try {
      if (useMock) {
        // In mock mode: simulate account creation only (no auto-login)
        await new Promise((resolve) => setTimeout(resolve, 600));
        return { success: true };
      } else {
        // Indicate registration in progress to suppress auto-login
        registeringRef.current = true;
        const { data, error: authErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });
        if (authErr) throw authErr;

        const createdUser = data.user;
        if (!createdUser) throw new Error('Sign up failed - no user returned.');

        // Step 2: Save profile row to database
        // Note: If email confirmation is ON in Supabase, this upsert may be
        // blocked by RLS until the user confirms. Disable email confirmation
        // in Supabase Dashboard > Auth > Providers > Email for this to work.
        const { error: profileErr } = await supabase
          .from('profiles')
          .upsert({
            id: createdUser.id,
            full_name: fullName,
            email: email,
            phone: phone || null,
            bio: bio || '',
            location: location || null,
            total_scans: 0,
            accuracy: 100.0,
            saved_plants: 0,
            questions_asked: 0,
          }, { onConflict: 'id' });

        if (profileErr) {
          console.warn('Profile row save failed (may need email confirmation first):', profileErr);
        }

        // Step 3: Sign back out immediately so user must log in manually
        await supabase.auth.signOut();
        // Clear any user state just in case
        setUser(null);
        // Reset registration flag – now we can allow normal auth events
        registeringRef.current = false;


        // Do NOT call setUser() — keep user state null so Login screen stays visible
        return { success: true };
      }
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [useMock]);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      if (useMock) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        setUser(null);
      } else {
        const { error: authErr } = await supabase.auth.signOut();
        if (authErr) throw authErr;
        setUser(null);
      }
    } catch (err) {
      console.warn('Error signing out:', err);
    } finally {
      setLoading(false);
    }
  }, [useMock]);

  const resetPassword = useCallback(async (email) => {
    if (useMock) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return true;
    } else {
      const { error: authErr } = await supabase.auth.resetPasswordForEmail(email);
      if (authErr) throw authErr;
      return true;
    }
  }, [useMock]);

  const updateProfile = useCallback(async (updates) => {
    if (useMock) {
      setUser((prev) => ({ ...prev, ...updates }));
      return { ...user, ...updates };
    } else {
      const session = (await supabase.auth.getSession()).data.session;
      if (session?.user) {
        const dbUpdates = {};
        if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
        if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
        if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
        if (updates.location !== undefined) dbUpdates.location = updates.location;
        if (updates.avatar !== undefined) dbUpdates.avatar = updates.avatar;

        if (Object.keys(dbUpdates).length > 0) {
          const { error: updateErr } = await supabase
            .from('profiles')
            .update(dbUpdates)
            .eq('id', session.user.id);
          if (updateErr) throw updateErr;
        }

        const mappedUser = await fetchProfile(session.user.id, session.user.email);
        setUser(mappedUser);
        return updates;
      }
      return updates;
    }
  }, [useMock, user, fetchProfile]);

  const deleteAccount = useCallback(async (password) => {
    setLoading(true);
    setError(null);
    try {
      if (useMock) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        setUser(null);
        return { success: true };
      }

      const currentUserEmail = user?.email;
      if (!currentUserEmail) {
        throw new Error('User email not found.');
      }

      // Step 1: Re-authenticate / verify password against Supabase database
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: currentUserEmail,
        password: password,
      });

      if (authErr || !authData.user) {
        throw new Error('Incorrect password. Account deletion failed.');
      }

      const userId = authData.user.id;

      // Step 2: Delete user credentials permanently from Supabase Authentication database (auth.users)
      // and remove user data from public tables via stored procedure
      const { error: rpcErr } = await supabase.rpc('delete_user_account');

      if (rpcErr) {
        console.error('RPC delete_user_account failed:', rpcErr);
        // Clean up public table rows manually as secondary measure
        await Promise.allSettled([
          supabase.from('history').delete().eq('user_id', userId),
          supabase.from('saved_plants').delete().eq('user_id', userId),
          supabase.from('profiles').delete().eq('id', userId),
        ]);

        throw new Error(
          rpcErr.message || 'Failed to remove credentials from Supabase authentication database. Please run the SQL migration script in your Supabase Dashboard.'
        );
      }

      // Step 3: Sign out user completely and clear auth state
      await supabase.auth.signOut();
      setUser(null);
      return { success: true };
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [useMock, user]);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    initializing, // true only during the initial cold-start session check
    loading,      // true while a login/register/logout call is in flight
    error,
    login,
    register,
    logout,
    resetPassword,
    updateProfile,
    deleteAccount,
  }), [user, initializing, loading, error, login, register, logout, resetPassword, updateProfile, deleteAccount]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export default AuthContext;
