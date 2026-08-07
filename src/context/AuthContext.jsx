import React, {createContext, useContext, useState, useEffect, useCallback, useMemo} from 'react';
import auth from '@react-native-firebase/auth';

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

export function AuthProvider({children}) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if Firebase is available/configured. If not, use mock mode.
  const [useMock, setUseMock] = useState(false);

  useEffect(() => {
    try {
      // Firebase auth state listener
      const subscriber = auth().onAuthStateChanged((firebaseUser) => {
        if (firebaseUser) {
          // Map Firebase User to our app user shape
          setUser({
            uid: firebaseUser.uid,
            fullName: firebaseUser.displayName || 'MediPlant User',
            email: firebaseUser.email,
            phone: firebaseUser.phoneNumber || '',
            location: 'Not Specified',
            bio: '',
            avatar: firebaseUser.photoURL || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop',
            stats: {
              totalScans: 0,
              accuracy: 100.0,
              savedPlants: 0,
              questionsAsked: 0,
            },
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return subscriber; // unsubscribe on unmount
    } catch (err) {
      // If Firebase Auth initialization fails (e.g. missing configurations on device), fall back to Mock
      console.warn('Firebase Auth failed to initialize, falling back to mock user session', err);
      setUseMock(true);
      setUser(DEFAULT_MOCK_USER);
      setLoading(false);
    }
  }, []);

  const login = useCallback(async ({email, password}) => {
    setLoading(true);
    setError(null);
    try {
      if (useMock) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        setUser({...DEFAULT_MOCK_USER, email});
        return DEFAULT_MOCK_USER;
      } else {
        const userCredential = await auth().signInWithEmailAndPassword(email, password);
        return userCredential.user;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [useMock]);

  const register = useCallback(async ({fullName, email, password}) => {
    setLoading(true);
    setError(null);
    try {
      if (useMock) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        const newUser = {
          ...DEFAULT_MOCK_USER,
          uid: `mock-user-${Date.now()}`,
          fullName,
          email,
          stats: {totalScans: 0, accuracy: 0, savedPlants: 0, questionsAsked: 0},
        };
        setUser(newUser);
        return newUser;
      } else {
        const userCredential = await auth().createUserWithEmailAndPassword(email, password);
        await userCredential.user.updateProfile({displayName: fullName});
        return userCredential.user;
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
        await auth().signOut();
      }
    } finally {
      setLoading(false);
    }
  }, [useMock]);

  const resetPassword = useCallback(async (email) => {
    if (useMock) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return true;
    } else {
      return auth().sendPasswordResetEmail(email);
    }
  }, [useMock]);

  const updateProfile = useCallback(async (updates) => {
    if (useMock) {
      setUser((prev) => ({...prev, ...updates}));
      return {...user, ...updates};
    } else {
      const currentUser = auth().currentUser;
      if (currentUser) {
        if (updates.fullName) {
          await currentUser.updateProfile({displayName: updates.fullName});
        }
        setUser((prev) => ({...prev, ...updates}));
      }
      return updates;
    }
  }, [useMock, user]);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    loading,
    error,
    login,
    register,
    logout,
    resetPassword,
    updateProfile,
  }), [user, loading, error, login, register, logout, resetPassword, updateProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export default AuthContext;
