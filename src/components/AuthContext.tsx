import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  type User,
} from 'firebase/auth';
import { auth, testFirestoreConnection } from '@/src/lib/firebase';
import { startRtdbPresence } from '@/src/lib/presence';
import {
  ensureUserProfile,
  isUsernameAvailable,
  setOnlineStatus,
  type PublicProfile,
  type UserPrivate,
} from '@/src/services/firestoreService';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: PublicProfile | null;
  privateAccount: UserPrivate | null;
  isConfigured: boolean;
  isReady: boolean;
  justAuthenticated: 'login' | 'signup' | null;
  clearJustAuthenticated: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signUpWithEmail: (params: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  profile: null,
  privateAccount: null,
  isConfigured: true,
  isReady: false,
  justAuthenticated: null,
  clearJustAuthenticated: () => {},
  loginWithGoogle: async () => {},
  loginWithEmail: async () => {},
  signUpWithEmail: async () => {},
  sendResetEmail: async () => {},
  resendVerification: async () => {},
  refreshProfile: async () => {},
  signOut: async () => {},
});

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console. Please use "Continue with Google" below, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Use at least 8 characters with letters, numbers, and symbols.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
  }
  return error instanceof Error ? error.message : 'Authentication request failed.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [privateAccount, setPrivateAccount] = useState<UserPrivate | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [justAuthenticated, setJustAuthenticated] = useState<'login' | 'signup' | null>(null);
  const clearJustAuthenticated = useCallback(() => setJustAuthenticated(null), []);

  const hydrateProfile = useCallback(async (user: User, preferredUsername?: string) => {
    const result = await ensureUserProfile({
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || user.email?.split('@')[0] || 'Player',
      preferredUsername,
    });
    setPrivateAccount(result.privateData);
    setProfile(result.publicData);
    await setOnlineStatus(user.uid, 'online');
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    let stopPresence: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (stopPresence) {
        stopPresence();
        stopPresence = null;
      }
      setFirebaseUser(user);
      if (user) {
        stopPresence = startRtdbPresence(user.uid);
        try {
          await hydrateProfile(user);
        } catch (err) {
          console.error('Failed to hydrate profile:', err);
        }
      } else {
        setProfile(null);
        setPrivateAccount(null);
      }
      setIsReady(true);
    });

    return () => {
      if (stopPresence) stopPresence();
      unsubscribe();
    };
  }, [hydrateProfile]);

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      await hydrateProfile(cred.user);
      setJustAuthenticated('login');
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const loginWithEmail = async (email: string, password: string, rememberMe: boolean) => {
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await hydrateProfile(cred.user);
      setJustAuthenticated('login');
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const signUpWithEmail = async (params: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => {
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password
      );
      // Verify username uniqueness once authenticated (never weakening Firestore rules for guests)
      const available = await isUsernameAvailable(params.username.trim());
      if (!available) {
        await deleteUser(cred.user).catch(() => {});
        throw new Error('That username is already taken. Please choose another username.');
      }
      await updateProfile(cred.user, { displayName: params.fullName.trim() });
      await sendEmailVerification(cred.user).catch(() => {});
      await hydrateProfile(cred.user, params.username.trim());
      setJustAuthenticated('signup');
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const sendResetEmail = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    await hydrateProfile(auth.currentUser);
  };

  const signOut = async () => {
    if (auth.currentUser) {
      await setOnlineStatus(auth.currentUser.uid, 'offline');
    }
    await firebaseSignOut(auth);
    setFirebaseUser(null);
    setProfile(null);
    setPrivateAccount(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateAccount,
        isConfigured: true,
        isReady,
        justAuthenticated,
        clearJustAuthenticated,
        loginWithGoogle,
        loginWithEmail,
        signUpWithEmail,
        sendResetEmail,
        resendVerification,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
