import { getApps, getApp } from 'firebase/app';
import { getDatabase, onDisconnect, ref, serverTimestamp, set } from 'firebase/database';
import firebaseConfig from '@/firebase-applet-config.json';

/**
 * Optional Firebase Realtime Database presence helper.
 * Activates automatically when VITE_FIREBASE_DATABASE_URL (or databaseURL in
 * firebase-applet-config.json) is configured; otherwise returns a no-op cleanup
 * so WebSocket + Firestore presence continues smoothly.
 */
export function startRtdbPresence(uid: string): () => void {
  const databaseUrl =
    import.meta.env.VITE_FIREBASE_DATABASE_URL?.trim() ||
    (firebaseConfig as { databaseURL?: string }).databaseURL?.trim();
  if (!databaseUrl || getApps().length === 0) {
    return () => {};
  }

  try {
    const rtdb = getDatabase(getApp(), databaseUrl);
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
