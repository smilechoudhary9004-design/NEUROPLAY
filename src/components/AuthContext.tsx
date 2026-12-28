import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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
import {
  activeProjectId,
  auth,
  firebaseInitError,
  isFirebaseConfigured,
  missingFirebaseEnvVars,
  testFirestoreConnection,
} from '@/src/lib/firebase';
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
  profileError: string | null;
  isConfigured: boolean;
  missingEnvVars: string[];
  configError: string | null;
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
  profileError: null,
  isConfigured: isFirebaseConfigured,
  missingEnvVars: missingFirebaseEnvVars,
  configError: firebaseInitError,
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

function unwrapFirestoreErrorMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error;
    }
  } catch {
    // Not JSON; return as-is.
  }
  return raw;
}

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const projectLabel = activeProjectId ? ` (${activeProjectId})` : '';
  const hostname =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this domain';

  if (code === 'auth/operation-not-allowed') {
    return `Email/Password sign-in is disabled for the connected Firebase project${projectLabel}. Enable Email/Password in Firebase Console → Authentication → Sign-in method for that exact project.`;
  }
  if (code === 'auth/unauthorized-domain') {
    return `This domain (${hostname}) is not authorized in Firebase project${projectLabel}. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/missing-password') {
    return 'Please enter your password.';
  }
  if (code === 'auth/user-disabled') {
    return 'This account has been disabled. Please contact support if you believe this is an error.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in method. Try logging in with that provider instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Use at least 8 characters with letters, numbers, and symbols.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a few minutes and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Firebase Authentication. Check your connection and try again.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
  }
  if (code === 'permission-denied') {
    return `Firestore denied access for project${projectLabel}. Confirm firestore.rules are deployed to this exact project.`;
  }

  if (error instanceof Error) {
    const clean = unwrapFirestoreErrorMessage(error.message);
    if (clean.toLowerCase().includes('missing or insufficient permissions')) {
      return `Signed in, but Firestore denied profile access for project${projectLabel}. Confirm firestore.rules are deployed to this project.`;
    }
    return clean;
  }
  return 'Authentication request failed.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [privateAccount, setPrivateAccount] = useState<UserPrivate | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [justAuthenticated, setJustAuthenticated] = useState<'login' | 'signup' | null>(null);
  const signupInProgressRef = useRef(false);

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
    setProfileError(null);
    await setOnlineStatus(user.uid, 'online').catch(() => {});
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setIsReady(true);
      return;
    }
    void testFirestoreConnection();
    let stopPresence: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (stopPresence) {
        stopPresence();
        stopPresence = null;
      }
      setFirebaseUser(user);
      if (user) {
        // Defer hydration while signUpWithEmail validates username uniqueness and updates displayName
        if (signupInProgressRef.current) {
          setIsReady(true);
          return;
        }
        stopPresence = startRtdbPresence(user.uid);
        try {
          await hydrateProfile(user);
        } catch (err) {
          const message = formatAuthError(err);
          console.error('Failed to hydrate profile:', err);
          setProfileError(message);
        }
      } else {
        setProfile(null);
        setPrivateAccount(null);
        setProfileError(null);
      }
      setIsReady(true);
    });

    return () => {
      if (stopPresence) stopPresence();
      unsubscribe();
    };
  }, [hydrateProfile]);

  const requireFirebaseConfigured = () => {
    if (!isFirebaseConfigured) {
      if (firebaseInitError) {
        throw new Error(`Firebase initialization failed: ${firebaseInitError}`);
      }
      throw new Error(
        `Firebase is not configured. Missing environment variables: ${missingFirebaseEnvVars.join(', ')}.`
      );
    }
  };

  const loginWithGoogle = async () => {
    requireFirebaseConfigured();
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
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
    requireFirebaseConfigured();
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      ).catch(() => {});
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
    requireFirebaseConfigured();
    signupInProgressRef.current = true;
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password
      );
      // Verify username uniqueness once authenticated (never weakening Firestore rules for guests)
      let available = true;
      try {
        available = await isUsernameAvailable(params.username.trim());
      } catch (checkErr) {
        await deleteUser(cred.user).catch(() => {});
        throw checkErr;
      }
      if (!available) {
        await deleteUser(cred.user).catch(() => {});
        throw new Error('That username is already taken. Please choose another username.');
      }
      await updateProfile(cred.user, { displayName: params.fullName.trim() }).catch(() => {});
      await sendEmailVerification(cred.user).catch(() => {});
      await hydrateProfile(cred.user, params.username.trim());
      setJustAuthenticated('signup');
    } catch (error) {
      throw new Error(formatAuthError(error));
    } finally {
      signupInProgressRef.current = false;
    }
  };

  const sendResetEmail = async (email: string) => {
    requireFirebaseConfigured();
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const resendVerification = async () => {
    if (!isFirebaseConfigured || !auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshProfile = async () => {
    if (!isFirebaseConfigured || !auth.currentUser) return;
    try {
      await hydrateProfile(auth.currentUser);
    } catch (error) {
      const message = formatAuthError(error);
      setProfileError(message);
      throw new Error(message);
    }
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth.currentUser) {
      await setOnlineStatus(auth.currentUser.uid, 'offline').catch(() => {});
    }
    if (isFirebaseConfigured) {
      await firebaseSignOut(auth);
    }
    setFirebaseUser(null);
    setProfile(null);
    setPrivateAccount(null);
    setProfileError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateAccount,
        profileError,
        isConfigured: isFirebaseConfigured,
        missingEnvVars: missingFirebaseEnvVars,
        configError: firebaseInitError,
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
