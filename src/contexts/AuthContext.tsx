import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { UserRole } from '../lib/supabase';
import { authApi } from '../lib/api';

interface AuthUser {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, role: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSession();
  }, []);

  async function loadSession() {
    try {
      setError(null);
      const { data: session, error: err } = await authApi.getSession();
      if (err) throw err;
      
      if (session) {
        setUser(session);
      }
    } catch (err) {
      console.error('Error loading session:', err);
      setError(err instanceof Error ? err.message : 'Failed to load session');
    } finally {
      setLoading(false);
    }
  }

  async function signIn(email: string, password: string) {
    try {
      setError(null);
      const { data, error: err } = await authApi.signIn(email, password);
      if (err) throw err;
      if (data) {
        setUser(data);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed';
      setError(message);
      throw err;
    }
  }

  async function signUp(email: string, password: string, fullName: string, role: UserRole) {
    try {
      setError(null);
      const [firstName = '', lastName = ''] = fullName.split(' ');
      const { data, error: err } = await authApi.signUp(
        email,
        password,
        email.split('@')[0],
        firstName,
        lastName,
        role
      );

      if (err) throw err;
      if (data) {
        setUser(data);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      setError(message);
      throw err;
    }
  }

  async function signOut() {
    try {
      setError(null);
      const { error: err } = await authApi.signOut();
      if (err) throw err;
      setUser(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign out failed';
      setError(message);
      throw err;
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}