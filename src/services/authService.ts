/**
 * Provider-agnostic authentication contract for NEUROPLAY.
 *
 * This module intentionally avoids simulating or faking successful logins.
 * To enable live accounts later, connect a real authentication backend
 * (such as Firebase Authentication, Supabase Auth, or a server API) by
 * implementing the AuthAdapter interface below and registering it here.
 */

export interface AuthUser {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  createdAt?: string;
}

export interface SignUpPayload {
  fullName: string;
  email: string;
  username: string;
  password: string;
}

export interface LoginPayload {
  identifier: string; // email or username
  password: string;
  rememberMe: boolean;
}

export interface AuthResult<T = AuthUser> {
  ok: boolean;
  data?: T;
  errorCode?: 'NOT_CONFIGURED' | 'INVALID_CREDENTIALS' | 'NETWORK' | 'VALIDATION';
  message?: string;
}

export interface AuthAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  getCurrentUser(): AuthUser | null;
  onAuthStateChanged(listener: (user: AuthUser | null) => void): () => void;
  signUp(payload: SignUpPayload): Promise<AuthResult<AuthUser>>;
  login(payload: LoginPayload): Promise<AuthResult<AuthUser>>;
  requestPasswordReset(email: string): Promise<AuthResult<null>>;
  signOut(): Promise<void>;
}

const NOT_CONFIGURED_MESSAGE =
  'Live authentication is not connected in this build yet. Connect Firebase Authentication or a secure backend provider inside src/services/authService.ts to enable real account creation and sign-in.';

/**
 * Honest unconfigured adapter used until a live backend auth provider is connected.
 * Every mutation returns ok: false with a clear explanation rather than faking login state.
 */
class UnconfiguredAuthAdapter implements AuthAdapter {
  readonly providerName = 'Not connected';
  readonly isConfigured = false;

  getCurrentUser(): AuthUser | null {
    return null;
  }

  onAuthStateChanged(listener: (user: AuthUser | null) => void): () => void {
    listener(null);
    return () => {};
  }

  async signUp(_payload: SignUpPayload): Promise<AuthResult<AuthUser>> {
    await new Promise((resolve) => setTimeout(resolve, 420));
    return {
      ok: false,
      errorCode: 'NOT_CONFIGURED',
      message: NOT_CONFIGURED_MESSAGE,
    };
  }

  async login(_payload: LoginPayload): Promise<AuthResult<AuthUser>> {
    await new Promise((resolve) => setTimeout(resolve, 420));
    return {
      ok: false,
      errorCode: 'NOT_CONFIGURED',
      message: NOT_CONFIGURED_MESSAGE,
    };
  }

  async requestPasswordReset(_email: string): Promise<AuthResult<null>> {
    await new Promise((resolve) => setTimeout(resolve, 380));
    return {
      ok: false,
      errorCode: 'NOT_CONFIGURED',
      message:
        'Password reset requires a connected authentication provider. No email was sent.',
    };
  }

  async signOut(): Promise<void> {
    // No active session to clear while unconfigured.
  }
}

export const authService: AuthAdapter = new UnconfiguredAuthAdapter();
