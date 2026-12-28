import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { hasStorageBucket, isFirebaseConfigured, storage } from '@/src/lib/firebase';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Validates and uploads a user avatar or group banner image to Firebase Storage.
 * Returns the public download URL.
 */
export async function uploadImageAsset(params: {
  file: File;
  folder: 'avatars' | 'groups';
  entityId: string;
}): Promise<string> {
  if (!ALLOWED_TYPES.has(params.file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  if (params.file.size > MAX_BYTES) {
    throw new Error('Image must be 2 MB or smaller.');
  }
  if (!isFirebaseConfigured || !hasStorageBucket || !storage) {
    throw new Error(
      'Firebase Storage is unavailable. Verify VITE_FIREBASE_STORAGE_BUCKET is set for your Firebase project.'
    );
  }

  const ext = params.file.type === 'image/png' ? 'png' : params.file.type === 'image/webp' ? 'webp' : 'jpg';
  const safeId = params.entityId.replace(/[^a-zA-Z0-9_\-]/g, '');
  const fileRef = ref(storage, `${params.folder}/${safeId}_${Date.now()}.${ext}`);

  await uploadBytes(fileRef, params.file, { contentType: params.file.type });
  return getDownloadURL(fileRef);
}
