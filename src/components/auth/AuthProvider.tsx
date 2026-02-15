import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, signIn, signUp, signOut, getProfile, createProfile } from '../../lib/supabase';
import type { Profile } from '../../types/database';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Fetch or create profile for a user (non-blocking)
  const fetchOrCreateProfile = useCallback(async (userId: string, email: string) => {
    try {
      console.log('Fetching profile for user:', userId);
      const profileData = await getProfile(userId);
      console.log('Profile fetched:', profileData);
      setProfile(profileData);
      return profileData;
    } catch (err) {
      console.log('Profile not found, creating one...');
      // Profile doesn't exist, create it
      try {
        const newProfile = await createProfile(userId, email);
        console.log('Profile created:', newProfile);
        setProfile(newProfile);
        return newProfile;
      } catch (createErr) {
        console.error('Error creating profile:', createErr);
        // Still set profile to null but don't block loading
        setProfile(null);
        return null;
      }
    }
  }, []);

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    
    const initAuth = async () => {
      try {
        console.log('Initializing auth...');
        
        // Get initial session
        const { data: { session: initialSession }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Session error:', sessionError);
        }
        
        if (!mounted) return;
        
        console.log('Session check complete:', initialSession ? 'logged in' : 'not logged in');
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        
        // IMPORTANT: Set loading to false BEFORE profile fetch
        // This prevents getting stuck if profile fetch hangs
        setLoading(false);
        
        // Fetch profile in background (non-blocking)
        if (initialSession?.user) {
          fetchOrCreateProfile(initialSession.user.id, initialSession.user.email || '');
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        if (mounted) {
          // Clear any stale session
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      }
    };

    initAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        console.log('Auth state changed:', event);
        if (!mounted) return;
        
        setSession(newSession);
        setUser(newSession?.user ?? null);
        
        // Set loading false immediately
        setLoading(false);
        
        // Fetch profile in background (non-blocking)
        if (event === 'SIGNED_IN' && newSession?.user) {
          fetchOrCreateProfile(newSession.user.id, newSession.user.email || '');
        } else if (event === 'SIGNED_OUT') {
          setProfile(null);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchOrCreateProfile]);

  // Sign in handler
  const handleSignIn = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const { session: newSession } = await signIn(email, password);
      setSession(newSession);
      setUser(newSession.user);
      setLoading(false);
      
      // Fetch profile in background
      if (newSession.user) {
        fetchOrCreateProfile(newSession.user.id, email);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign in';
      setError(message);
      setLoading(false);
      throw err;
    }
  }, [fetchOrCreateProfile]);

  // Sign up handler
  const handleSignUp = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const { user: newUser, session: newSession } = await signUp(email, password);
      
      // If session exists, user is auto-confirmed
      if (newSession) {
        setSession(newSession);
        setUser(newUser);
        setLoading(false);
        
        // Create profile in background
        if (newUser) {
          createProfile(newUser.id, email).then(() => {
            fetchOrCreateProfile(newUser.id, email);
          }).catch(console.error);
        }
        
        return { needsConfirmation: false };
      }
      
      setLoading(false);
      // User needs to confirm email
      return { needsConfirmation: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign up';
      setError(message);
      setLoading(false);
      throw err;
    }
  }, [fetchOrCreateProfile]);

  // Sign out handler
  const handleSignOut = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      await signOut();
      setUser(null);
      setProfile(null);
      setSession(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign out';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const value: AuthContextType = {
    user,
    profile,
    session,
    loading,
    error,
    signIn: handleSignIn,
    signUp: handleSignUp,
    signOut: handleSignOut,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
