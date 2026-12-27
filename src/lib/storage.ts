import { getApp, getApps } from 'firebase/app';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';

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
  if (getApps().length === 0) {
    throw new Error('Firebase is not initialized.');
  }

  const ext = params.file.type === 'image/png' ? 'png' : params.file.type === 'image/webp' ? 'webp' : 'jpg';
  const safeId = params.entityId.replace(/[^a-zA-Z0-9_\-]/g, '');
  const storage = getStorage(getApp());
  const fileRef = ref(storage, `${params.folder}/${safeId}_${Date.now()}.${ext}`);

  await uploadBytes(fileRef, params.file, { contentType: params.file.type });
  return getDownloadURL(fileRef);
}
