import { doc, getDoc, setDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';

export const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
export const MAX_IMAGE_INPUT_BYTES = 20 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 16 * 1024 * 1024;
const CHUNK_RAW_BYTES = 524288; // 512 KiB raw (~683 KiB base64, safely under Firestore 1 MiB limit)

const MEDIA_URL_PATTERN = /^\/api\/media\/([A-Za-z0-9_-]{4,128})$/;

export interface UploadedMediaResult {
  assetId: string;
  url: string;
  contentType: string;
  size: number;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function inferImageType(file: File): string {
  if (ALLOWED_IMAGE_TYPES.has(file.type)) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return '';
}

function inferVideoType(file: File): string {
  if (ALLOWED_VIDEO_TYPES.has(file.type)) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  return '';
}

export async function optimizeImageFile(file: File): Promise<{ bytes: Uint8Array; contentType: string; fileName: string }> {
  const mime = inferImageType(file);
  if (!mime) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  if (file.size === 0 || file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error('Image file must be between 1 byte and 20 MB.');
  }

  // Keep already-compact images intact
  if (file.size <= 450 * 1024) {
    const buffer = await file.arrayBuffer();
    return { bytes: new Uint8Array(buffer), contentType: mime, fileName: file.name.slice(0, 180) };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const buffer = await file.arrayBuffer();
      return { bytes: new Uint8Array(buffer), contentType: mime, fileName: file.name.slice(0, 180) };
    }

    ctx.drawImage(img, 0, 0, width, height);
    const outType = mime === 'image/png' ? 'image/webp' : mime;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outType, 0.84));
    if (!blob) {
      const buffer = await file.arrayBuffer();
      return { bytes: new Uint8Array(buffer), contentType: mime, fileName: file.name.slice(0, 180) };
    }

    const finalType = ALLOWED_IMAGE_TYPES.has(blob.type) ? blob.type : 'image/jpeg';
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return {
      bytes,
      contentType: finalType,
      fileName: file.name.slice(0, 180),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function extractVideoPosterBlob(file: File): Promise<Blob | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<Blob | null>((resolve) => {
      const video = document.createElement('video');
      let finished = false;
      const done = (result: Blob | null) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve(result);
      };

      const timer = window.setTimeout(() => done(null), 5000);
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        const targetTime = Math.min(0.5, Math.max(0, (video.duration || 1) * 0.1));
        video.currentTime = targetTime;
      };

      video.onseeked = () => {
        try {
          const vw = video.videoWidth || 0;
          const vh = video.videoHeight || 0;
          if (!vw || !vh) {
            done(null);
            return;
          }
          const maxEdge = 960;
          const scale = Math.min(1, maxEdge / Math.max(vw, vh));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            done(null);
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => done(blob), 'image/jpeg', 0.82);
        } catch {
          done(null);
        }
      };

      video.onerror = () => done(null);
      video.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadPreparedBytes(
  bytes: Uint8Array,
  contentType: string,
  fileName: string,
  onProgress?: (percent: number) => void
): Promise<UploadedMediaResult> {
  if (!auth.currentUser) {
    throw new Error('Please sign in to the Admin Panel before uploading media.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(contentType) && !ALLOWED_VIDEO_TYPES.has(contentType)) {
    throw new Error('Unsupported file format.');
  }
  if (bytes.length === 0 || bytes.length > MAX_VIDEO_BYTES) {
    throw new Error('File must be smaller than 16 MB.');
  }

  const chunkCount = Math.ceil(bytes.length / CHUNK_RAW_BYTES);
  if (chunkCount > 40) {
    throw new Error('File is too large for persistent storage (maximum 16 MB).');
  }

  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 10);
  const assetId = `media-${Date.now().toString(36)}-${randomPart}`;
  const cleanName = (fileName.trim() || 'upload').slice(0, 200);

  const uploadedChunks: number[] = [];
  try {
    onProgress?.(5);
    await setDoc(doc(db, 'mediaAssets', assetId), {
      fileName: cleanName,
      contentType,
      size: bytes.length,
      chunkCount,
      createdAt: serverTimestamp(),
    });

    for (let i = 0; i < chunkCount; i += 1) {
      const start = i * CHUNK_RAW_BYTES;
      const slice = bytes.subarray(start, Math.min(start + CHUNK_RAW_BYTES, bytes.length));
      const base64 = uint8ToBase64(slice);
      await setDoc(doc(db, 'mediaAssets', assetId, 'chunks', String(i)), {
        index: i,
        data: base64,
      });
      uploadedChunks.push(i);
      const pct = Math.min(100, Math.round(((i + 1) / chunkCount) * 95) + 5);
      onProgress?.(pct);
    }

    return {
      assetId,
      url: `/api/media/${assetId}`,
      contentType,
      size: bytes.length,
    };
  } catch (err) {
    // Best-effort cleanup if a partial upload fails
    try {
      const batch = writeBatch(db);
      uploadedChunks.forEach((idx) => {
        batch.delete(doc(db, 'mediaAssets', assetId, 'chunks', String(idx)));
      });
      batch.delete(doc(db, 'mediaAssets', assetId));
      await batch.commit();
    } catch {
      // Ignore cleanup failure
    }
    handleFirestoreError(err, OperationType.WRITE, `mediaAssets/${assetId}`);
  }
}

export async function uploadImageFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedMediaResult> {
  const prepared = await optimizeImageFile(file);
  return uploadPreparedBytes(prepared.bytes, prepared.contentType, prepared.fileName, onProgress);
}

export async function uploadVideoFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedMediaResult & { posterUrl?: string }> {
  const mime = inferVideoType(file);
  if (!mime) {
    throw new Error('Please upload an MP4, WebM, or MOV video file.');
  }
  if (file.size === 0 || file.size > MAX_VIDEO_BYTES) {
    throw new Error('Video file must be smaller than 16 MB. Trim or compress it first, or paste a direct video URL.');
  }

  const buffer = await file.arrayBuffer();
  const uploaded = await uploadPreparedBytes(
    new Uint8Array(buffer),
    mime,
    file.name.slice(0, 180),
    (pct) => onProgress?.(Math.min(90, pct))
  );

  // Extract a real frame from the user's own uploaded video as cover thumbnail
  let posterUrl: string | undefined;
  try {
    const posterBlob = await extractVideoPosterBlob(file);
    if (posterBlob && posterBlob.size > 0) {
      const posterBytes = new Uint8Array(await posterBlob.arrayBuffer());
      const posterRes = await uploadPreparedBytes(
        posterBytes,
        'image/jpeg',
        `${file.name.slice(0, 140)}-cover.jpg`
      );
      posterUrl = posterRes.url;
    }
  } catch {
    // Non-fatal: video still plays without auto-extracted cover frame
  }
  onProgress?.(100);

  return { ...uploaded, posterUrl };
}

export function extractMediaAssetId(url: string | undefined): string | null {
  if (!url) return null;
  const match = url.trim().match(MEDIA_URL_PATTERN);
  return match ? match[1] : null;
}

export async function deleteMediaAssetByUrl(url: string | undefined): Promise<void> {
  const assetId = extractMediaAssetId(url);
  if (!assetId) return;
  try {
    const metaRef = doc(db, 'mediaAssets', assetId);
    const metaSnap = await getDoc(metaRef);
    if (!metaSnap.exists()) return;
    const chunkCount = Number(metaSnap.data()?.chunkCount ?? 0);
    const batch = writeBatch(db);
    for (let i = 0; i < chunkCount; i += 1) {
      batch.delete(doc(db, 'mediaAssets', assetId, 'chunks', String(i)));
    }
    batch.delete(metaRef);
    await batch.commit();
  } catch {
    // Best-effort cleanup so deleting a project always succeeds cleanly
    try {
      await deleteDoc(doc(db, 'mediaAssets', assetId));
    } catch {
      // Ignore
    }
  }
}
