import { getDatabase, onDisconnect, ref, serverTimestamp, set } from 'firebase/database';
import { activeFirebaseConfig, firebaseApp, isFirebaseConfigured } from '@/src/lib/firebase';

/**
 * Optional Firebase Realtime Database presence helper.
 * Activates automatically when VITE_FIREBASE_DATABASE_URL is configured;
 * otherwise returns a no-op cleanup so WebSocket + Firestore presence continues smoothly.
 */
export function startRtdbPresence(uid: string): () => void {
  const databaseUrl = activeFirebaseConfig.databaseURL?.trim();
  if (!isFirebaseConfigured || !firebaseApp || !databaseUrl) {
    return () => {};
  }

  try {
    const rtdb = getDatabase(firebaseApp, databaseUrl);
    const statusRef = ref(rtdb, `presence/${uid}`);
    const offlinePayload = { state: 'offline', lastChanged: serverTimestamp() };
    const onlinePayload = { state: 'online', lastChanged: serverTimestamp() };

    void onDisconnect(statusRef).set(offlinePayload);
    void set(statusRef, onlinePayload);

    return () => {
      void set(statusRef, offlinePayload).catch(() => {});
    };
  } catch {
    return () => {};
  }
}
