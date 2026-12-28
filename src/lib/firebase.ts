import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const REQUIRED_CLIENT_ENV = [
  ['VITE_FIREBASE_API_KEY', import.meta.env.VITE_FIREBASE_API_KEY?.trim() || ''],
  ['VITE_FIREBASE_AUTH_DOMAIN', import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || ''],
  ['VITE_FIREBASE_PROJECT_ID', import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || ''],
  ['VITE_FIREBASE_STORAGE_BUCKET', import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || ''],
  [
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  ],
  ['VITE_FIREBASE_APP_ID', import.meta.env.VITE_FIREBASE_APP_ID?.trim() || ''],
] as const;

export const missingFirebaseEnvVars: string[] = REQUIRED_CLIENT_ENV.filter(([, value]) => !value).map(
  ([key]) => key
);

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

const envMap = Object.fromEntries(REQUIRED_CLIENT_ENV) as Record<
  (typeof REQUIRED_CLIENT_ENV)[number][0],
  string
>;

const databaseUrl = import.meta.env.VITE_FIREBASE_DATABASE_URL?.trim() || undefined;
const firestoreDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim() || undefined;

export const activeFirebaseConfig: FirebaseOptions & {
  firestoreDatabaseId?: string;
} = {
  apiKey: envMap.VITE_FIREBASE_API_KEY,
  authDomain: envMap.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: envMap.VITE_FIREBASE_PROJECT_ID,
  storageBucket: envMap.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: envMap.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: envMap.VITE_FIREBASE_APP_ID,
  ...(databaseUrl ? { databaseURL: databaseUrl } : {}),
  ...(firestoreDatabaseId ? { firestoreDatabaseId } : {}),
};

export const activeProjectId = envMap.VITE_FIREBASE_PROJECT_ID;

export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(activeFirebaseConfig)
  : null;

export const auth: Auth = firebaseApp ? getAuth(firebaseApp) : (null as unknown as Auth);
export const db: Firestore = firebaseApp
  ? firestoreDatabaseId
    ? getFirestore(firebaseApp, firestoreDatabaseId)
    : getFirestore(firebaseApp)
  : (null as unknown as Firestore);
export const storage: FirebaseStorage = firebaseApp
  ? getStorage(firebaseApp)
  : (null as unknown as FirebaseStorage);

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
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore appears offline. Verify your VITE_FIREBASE_* environment variables.');
      return false;
    }
    return true;
  }
}
