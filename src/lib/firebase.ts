import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

function normalizeEnv(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

// Keep direct static import.meta.env.VITE_* expressions so Vite replaces them at build time.
const apiKey = normalizeEnv(import.meta.env.VITE_FIREBASE_API_KEY);
const authDomain = normalizeEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
const projectId = normalizeEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const storageBucket = normalizeEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
const messagingSenderId = normalizeEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);
const appId = normalizeEnv(import.meta.env.VITE_FIREBASE_APP_ID);
const databaseUrl = normalizeEnv(import.meta.env.VITE_FIREBASE_DATABASE_URL) || undefined;
const firestoreDatabaseId = normalizeEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID) || undefined;

const REQUIRED_CLIENT_ENV = [
  ['VITE_FIREBASE_API_KEY', apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', authDomain],
  ['VITE_FIREBASE_PROJECT_ID', projectId],
  ['VITE_FIREBASE_APP_ID', appId],
] as const;

export const missingFirebaseEnvVars: string[] = REQUIRED_CLIENT_ENV.filter(([, value]) => !value).map(
  ([key]) => key
);

export const activeFirebaseConfig: FirebaseOptions & {
  firestoreDatabaseId?: string;
} = {
  apiKey,
  authDomain,
  projectId,
  ...(storageBucket ? { storageBucket } : {}),
  ...(messagingSenderId ? { messagingSenderId } : {}),
  appId,
  ...(databaseUrl ? { databaseURL: databaseUrl } : {}),
  ...(firestoreDatabaseId ? { firestoreDatabaseId } : {}),
};

export const activeProjectId = projectId;
export const hasStorageBucket = Boolean(storageBucket);

let initializedApp: FirebaseApp | null = null;
let initializedAuth: Auth | null = null;
let initializedDb: Firestore | null = null;
let initializedStorage: FirebaseStorage | null = null;
let initErrorMessage: string | null = null;

function createFirestoreInstance(app: FirebaseApp, databaseId?: string): Firestore {
  try {
    return databaseId
      ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, databaseId)
      : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch {
    // Firestore was already initialized on this app instance (e.g., module reload).
    return databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  }
}

if (missingFirebaseEnvVars.length === 0) {
  try {
    initializedApp = getApps().length > 0 ? getApp() : initializeApp(activeFirebaseConfig);
    initializedAuth = getAuth(initializedApp);
    initializedDb = createFirestoreInstance(initializedApp, firestoreDatabaseId);
    initializedStorage = storageBucket ? getStorage(initializedApp) : null;
  } catch (error) {
    initErrorMessage =
      error instanceof Error ? error.message : 'Failed to initialize Firebase SDK.';
    console.error('[NEUROPLAY] Firebase initialization error:', initErrorMessage);
  }
}

export const firebaseInitError: string | null = initErrorMessage;
export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0 && !initErrorMessage;

export const firebaseApp: FirebaseApp | null = initializedApp;
export const auth: Auth = initializedAuth as unknown as Auth;
export const db: Firestore = initializedDb as unknown as Firestore;
export const storage: FirebaseStorage = initializedStorage as unknown as FirebaseStorage;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId ?? null,
          email: provider.email ?? null,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!isFirebaseConfigured || !firebaseApp) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (code === 'not-found' || msg.includes('does not exist')) {
      console.error(
        `[NEUROPLAY] Cloud Firestore database "${firestoreDatabaseId || '(default)'}" does not exist for project "${activeProjectId}". Create it in Firebase Console → Build → Firestore Database.`
      );
      return false;
    }
    if (code === 'unavailable' || msg.includes('the client is offline')) {
      console.error(
        `[NEUROPLAY] Firestore could not connect for project "${activeProjectId}". Verify the (default) Firestore database exists in Firebase Console and check your network connection.`
      );
      return false;
    }
    // Permission errors mean the Firestore database IS reachable and rules are enforced.
    return true;
  }
}
