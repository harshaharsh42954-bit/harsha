import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, syncUserProfileToFirestore } from '../firebase';
import { setActiveTokenSource } from '../auth/apiClient';

export interface AuthUserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  isGuest: boolean;
  provider: 'google' | 'password' | 'guest';
}

export type AuthLoadingAction = 'google' | 'guest' | 'email' | 'reset' | 'logout' | null;

interface AuthContextValue {
  authReady: boolean;
  user: AuthUserProfile | null;
  showWelcome: boolean;
  loadingAction: AuthLoadingAction;
  authError: string | null;
  authNotice: string | null;
  clearFeedback: () => void;
  loginWithGoogle: () => Promise<void>;
  loginAsGuest: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  logout: () => Promise<void>;
  dismissWelcome: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseUser(fbUser: User): AuthUserProfile {
  const providerId = fbUser.providerData?.[0]?.providerId;
  const provider: AuthUserProfile['provider'] = fbUser.isAnonymous
    ? 'guest'
    : providerId === 'google.com'
    ? 'google'
    : 'password';

  const fallbackName = fbUser.isAnonymous
    ? 'Guest User'
    : fbUser.email
    ? fbUser.email.split('@')[0]
    : 'Smart Meal User';

  return {
    uid: fbUser.uid,
    displayName: fbUser.displayName?.trim() || fallbackName,
    email: fbUser.email || null,
    photoURL: fbUser.photoURL || null,
    isGuest: fbUser.isAnonymous,
    provider,
  };
}

function formatAuthError(error: unknown): string {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'No internet connection detected. Please connect to the internet and try again.';
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completion. Please try again.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Allow pop-ups for this site and retry.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please click Continue with Google again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching the authentication server. Check your connection and retry.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Try logging in or resetting your password.';
    case 'auth/weak-password':
      return 'Password is too weak. Please enter at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication Console for this project.';
    case 'auth/unauthorized-domain':
      return 'This preview domain needs to be added to Authorized Domains in Firebase Authentication.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [loadingAction, setLoadingAction] = useState<AuthLoadingAction>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const interactiveSignInRef = useRef(false);

  // Restore Firebase or HttpOnly cookie guest session across app reloads
  useEffect(() => {
    let mounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;

      if (fbUser) {
        setActiveTokenSource({ type: 'firebase', user: fbUser });
        const profile = mapFirebaseUser(fbUser);
        setUser(profile);
        if (interactiveSignInRef.current) {
          interactiveSignInRef.current = false;
          setShowWelcome(true);
        }
        setAuthReady(true);
        void syncUserProfileToFirestore(fbUser).catch(() => {
          // Handled inside syncUserProfileToFirestore
        });
        return;
      }

      // Check persisted server-signed guest session cookie if no Firebase user is active
      try {
        const res = await fetch('/api/auth/guest/session', {
          credentials: 'same-origin',
          headers: { 'X-Requested-With': 'smart-meal' },
        });
        if (!mounted) return;
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            uid?: string;
            displayName?: string;
            token?: string;
          };
          if (data.authenticated && data.uid && data.token) {
            setActiveTokenSource({ type: 'guest', token: data.token });
            setUser({
              uid: data.uid,
              displayName: data.displayName || 'Guest User',
              email: null,
              photoURL: null,
              isGuest: true,
              provider: 'guest',
            });
            setAuthReady(true);
            return;
          }
        }
      } catch {
        // Offline or server unavailable; user will see login screen
      }

      if (!mounted) return;
      setActiveTokenSource(null);
      setUser(null);
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const clearFeedback = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('You appear to be offline. Connect to the internet to sign in with Google.');
      return;
    }

    setLoadingAction('google');
    interactiveSignInRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setActiveTokenSource({ type: 'firebase', user: cred.user });
      setUser(mapFirebaseUser(cred.user));
      setShowWelcome(true);
      interactiveSignInRef.current = false;
      void syncUserProfileToFirestore(cred.user).catch(() => {});
    } catch (err) {
      interactiveSignInRef.current = false;
      setAuthError(formatAuthError(err));
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const loginAsGuest = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    setLoadingAction('guest');
    interactiveSignInRef.current = true;

    try {
      // Try Firebase Anonymous Authentication first when enabled
      const cred = await signInAnonymously(auth);
      setActiveTokenSource({ type: 'firebase', user: cred.user });
      setUser(mapFirebaseUser(cred.user));
      setShowWelcome(true);
      interactiveSignInRef.current = false;
      void syncUserProfileToFirestore(cred.user).catch(() => {});
      setLoadingAction(null);
      return;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      // If Firebase Anonymous provider is not toggled on yet or offline, fall back to server-signed HttpOnly guest session
      const shouldFallback =
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation' ||
        code === 'auth/network-request-failed';

      if (!shouldFallback) {
        interactiveSignInRef.current = false;
        setAuthError(formatAuthError(err));
        setLoadingAction(null);
        return;
      }
    }

    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'smart-meal' },
      });
      if (!res.ok) {
        throw new Error('Unable to start guest session. Please check your connection.');
      }
      const data = (await res.json()) as {
        uid: string;
        displayName?: string;
        token: string;
      };
      setActiveTokenSource({ type: 'guest', token: data.token });
      setUser({
        uid: data.uid,
        displayName: data.displayName || 'Guest User',
        email: null,
        photoURL: null,
        isGuest: true,
        provider: 'guest',
      });
      interactiveSignInRef.current = false;
      setShowWelcome(true);
    } catch (err) {
      interactiveSignInRef.current = false;
      setAuthError(formatAuthError(err));
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim() || !password) {
      setAuthError('Please enter both your email address and password.');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('No internet connection detected. Please reconnect and try again.');
      return;
    }

    setLoadingAction('email');
    interactiveSignInRef.current = true;
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setActiveTokenSource({ type: 'firebase', user: cred.user });
      setUser(mapFirebaseUser(cred.user));
      setShowWelcome(true);
      interactiveSignInRef.current = false;
      void syncUserProfileToFirestore(cred.user).catch(() => {});
    } catch (err) {
      interactiveSignInRef.current = false;
      setAuthError(formatAuthError(err));
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const signupWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    if (!name.trim() || name.trim().length < 2) {
      setAuthError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('No internet connection detected. Please reconnect and try again.');
      return;
    }

    setLoadingAction('email');
    interactiveSignInRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      setActiveTokenSource({ type: 'firebase', user: cred.user });
      setUser({
        ...mapFirebaseUser(cred.user),
        displayName: name.trim().slice(0, 80),
      });
      setShowWelcome(true);
      interactiveSignInRef.current = false;
      void syncUserProfileToFirestore(cred.user).catch(() => {});
    } catch (err) {
      interactiveSignInRef.current = false;
      setAuthError(formatAuthError(err));
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError('Enter your email address first so we can send a password reset link.');
      return false;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('No internet connection detected. Please reconnect and try again.');
      return false;
    }

    setLoadingAction('reset');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice(`Password reset instructions sent to ${email.trim()}. Check your inbox.`);
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoadingAction('logout');
    setAuthError(null);
    setAuthNotice(null);
    interactiveSignInRef.current = false;
    try {
      await signOut(auth).catch(() => {});
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'smart-meal' },
      }).catch(() => {});
    } finally {
      setActiveTokenSource(null);
      setUser(null);
      setShowWelcome(false);
      setLoadingAction(null);
    }
  }, []);

  const dismissWelcome = useCallback(() => {
    setShowWelcome(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        showWelcome,
        loadingAction,
        authError,
        authNotice,
        clearFeedback,
        loginWithGoogle,
        loginAsGuest,
        loginWithEmail,
        signupWithEmail,
        sendPasswordReset,
        logout,
        dismissWelcome,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
