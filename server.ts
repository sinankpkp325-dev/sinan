import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'sinankpkp325@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_INPUT_HOSTS = new Set(['instagram.com', 'www.instagram.com', 'm.instagram.com']);
const ALLOWED_FETCH_HOSTS = new Set(['instagram.com', 'www.instagram.com']);
const SHORTCODE_PATTERN = /^[A-Za-z0-9_-]{5,32}$/;

const MEDIA_ID_PATTERN = /^[A-Za-z0-9_-]{4,128}$/;
const ALLOWED_MEDIA_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

interface FirebaseConfigFile {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseConfigFile {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    return JSON.parse(raw) as FirebaseConfigFile;
  } catch {
    return {};
  }
}

const FIREBASE_CONFIG = loadFirebaseConfig();
const FIREBASE_API_KEY = typeof FIREBASE_CONFIG.apiKey === 'string' ? FIREBASE_CONFIG.apiKey : '';
const FIREBASE_PROJECT_ID = typeof FIREBASE_CONFIG.projectId === 'string' ? FIREBASE_CONFIG.projectId : '';
const FIRESTORE_DATABASE_ID =
  typeof FIREBASE_CONFIG.firestoreDatabaseId === 'string' ? FIREBASE_CONFIG.firestoreDatabaseId : '';

interface CachedMediaEntry {
  buffer: Buffer;
  contentType: string;
  lastAccess: number;
}

const MEDIA_CACHE = new Map<string, CachedMediaEntry>();
const MAX_CACHE_ENTRIES = 6;
const MAX_CACHE_BYTES = 40 * 1024 * 1024;

function getCachedMedia(assetId: string): CachedMediaEntry | null {
  const entry = MEDIA_CACHE.get(assetId);
  if (!entry) return null;
  entry.lastAccess = Date.now();
  return entry;
}

function setCachedMedia(assetId: string, entry: CachedMediaEntry): void {
  if (entry.buffer.length > MAX_CACHE_BYTES / 2) return;
  MEDIA_CACHE.set(assetId, entry);
  let totalBytes = 0;
  for (const val of MEDIA_CACHE.values()) totalBytes += val.buffer.length;
  while (MEDIA_CACHE.size > MAX_CACHE_ENTRIES || totalBytes > MAX_CACHE_BYTES) {
    let oldestKey: string | null = null;
    let oldestTime = Number.POSITIVE_INFINITY;
    for (const [key, val] of MEDIA_CACHE.entries()) {
      if (val.lastAccess < oldestTime) {
        oldestTime = val.lastAccess;
        oldestKey = key;
      }
    }
    if (!oldestKey) break;
    const removed = MEDIA_CACHE.get(oldestKey);
    MEDIA_CACHE.delete(oldestKey);
    if (removed) totalBytes -= removed.buffer.length;
  }
}

interface FirestoreDocResponse {
  fields?: Record<string, { stringValue?: string; integerValue?: string }>;
}

async function fetchFirestorePublicDoc(docPath: string): Promise<FirestoreDocResponse | null> {
  if (!FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID) return null;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/${docPath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(endpoint, { method: 'GET', signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as FirestoreDocResponse;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

interface ParsedInstagramUrl {
  canonicalUrl: string;
  shortcode: string;
  kind: 'reel' | 'p';
}

function parseInstagramUrl(raw: string): ParsedInstagramUrl | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_INPUT_HOSTS.has(host)) {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  let kind: 'reel' | 'p' | null = null;
  let shortcode: string | null = null;

  if (segments.length >= 2) {
    const first = segments[0].toLowerCase();
    const second = segments[1].toLowerCase();
    if (first === 'reel' || first === 'reels') {
      kind = 'reel';
      shortcode = segments[1];
    } else if (first === 'p') {
      kind = 'p';
      shortcode = segments[1];
    } else if (segments.length >= 3 && (second === 'reel' || second === 'reels')) {
      kind = 'reel';
      shortcode = segments[2];
    } else if (segments.length >= 3 && second === 'p') {
      kind = 'p';
      shortcode = segments[2];
    }
  }

  if (!kind || !shortcode || !SHORTCODE_PATTERN.test(shortcode)) {
    return null;
  }

  return {
    canonicalUrl: `https://www.instagram.com/${kind}/${shortcode}/`,
    shortcode,
    kind,
  };
}

function isSafeHttpsUrl(value: string | undefined | null): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;|&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    });
}

function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, attrName: 'property' | 'name', key: string): string {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patternA = new RegExp(
    `<meta[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']*)["'][^>]*>`,
    'i'
  );
  const patternB = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${escaped}["'][^>]*>`,
    'i'
  );
  const match = html.match(patternA) || html.match(patternB);
  return match && match[1] ? decodeHtmlEntities(match[1]).trim() : '';
}

function cleanInstagramDescription(raw: string): { caption: string; authorFromMeta: string } {
  if (!raw) return { caption: '', authorFromMeta: '' };
  // Typical format: '12K likes, 300 comments - username on Month Day, Year: "Actual caption text"'
  const quoteMatch = raw.match(/:\s*["“]([\s\S]+)["”]\s*\.?$/);
  const authorMatch = raw.match(/\-\s*([A-Za-z0-9._]{1,40})\s+on\s+/i);
  const authorFromMeta = authorMatch && authorMatch[1] ? `@${authorMatch[1]}` : '';
  if (quoteMatch && quoteMatch[1]) {
    return { caption: quoteMatch[1].trim(), authorFromMeta };
  }
  return { caption: raw.trim(), authorFromMeta };
}

function looksLikePlaceholderInstagramImage(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('rsrc.php') ||
    lower.includes('static.cdninstagram.com/rsrc') ||
    lower.includes('/images/branding/') ||
    lower.includes('instagram_logo')
  );
}

async function verifyAdminBearerToken(req: express.Request): Promise<{ ok: boolean; status: number; error?: string }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Authentication required. Please sign in to the Admin Panel.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || !FIREBASE_API_KEY) {
    return { ok: false, status: 401, error: 'Authentication configuration is unavailable.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired admin session. Please sign in again.' };
    }
    const data = (await res.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || !user.emailVerified || (user.email ?? '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      return { ok: false, status: 403, error: 'Only the verified portfolio owner can import Instagram Reels.' };
    }
    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 502, error: 'Unable to verify admin sign-in right now. Please try again.' };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAllowlistedInstagramHtml(initialUrl: string): Promise<{ html: string; finalUrl: string } | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop < 3; hop += 1) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      return null;
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_FETCH_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: controller.signal,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) return null;
        const resolved = new URL(location, parsed.toString());
        if (resolved.pathname.toLowerCase().includes('/accounts/login')) {
          return null;
        }
        if (resolved.protocol !== 'https:' || !ALLOWED_FETCH_HOSTS.has(resolved.hostname.toLowerCase())) {
          return null;
        }
        currentUrl = resolved.toString();
        continue;
      }

      if (!response.ok) return null;
      const html = await response.text();
      return { html, finalUrl: parsed.toString() };
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}

interface OEmbedResult {
  ok: boolean;
  isNotFoundOrPrivate: boolean;
  errorMessage?: string;
  errorStatus?: number;
  caption: string;
  authorName: string;
  thumbnail: string;
}

async function fetchMetaOEmbed(canonicalUrl: string): Promise<OEmbedResult> {
  const endpoint = new URL('https://graph.facebook.com/instagram_oembed');
  endpoint.searchParams.set('url', canonicalUrl);
  endpoint.searchParams.set('omitscript', 'true');
  endpoint.searchParams.set('maxwidth', '540');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
      html?: string;
      error?: {
        message?: string;
        code?: number;
        error_subcode?: number;
        error_user_msg?: string;
      };
    };

    if (!res.ok) {
      const code = data.error?.code;
      const subcode = data.error?.error_subcode;
      const rawErrText = `${data.error?.error_user_msg ?? ''} ${data.error?.message ?? ''}`;
      const isPrivate = /is private|only public media|private account/i.test(rawErrText);
      const isNotFoundOrPrivate =
        isPrivate ||
        code === 24 ||
        subcode === 2207045 ||
        res.status === 404 ||
        /does not exist|not found|cannot be embedded|permission to embed/i.test(rawErrText);

      let friendlyMessage =
        data.error?.error_user_msg ||
        data.error?.message ||
        'Instagram could not provide an embed for this link.';

      if (isPrivate) {
        friendlyMessage =
          'The requested media is private. Only public media can be embedded. Upload the original video manually below instead.';
      } else if (isNotFoundOrPrivate) {
        friendlyMessage =
          'This Instagram Reel could not be imported because it is private, deleted, age-restricted, or has embedding disabled. You can upload the original video manually instead.';
      } else if (res.status === 429) {
        friendlyMessage =
          'Instagram oEmbed rate limit reached. Please wait a moment and try again.';
      }

      const status = res.status === 429 ? 429 : isNotFoundOrPrivate || res.status === 400 ? 422 : 502;
      return {
        ok: false,
        isNotFoundOrPrivate,
        errorMessage: friendlyMessage,
        errorStatus: status,
        caption: '',
        authorName: '',
        thumbnail: '',
      };
    }

    let caption = typeof data.title === 'string' ? data.title.trim() : '';
    if (!caption && typeof data.html === 'string') {
      const blockquoteMatch = data.html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      if (blockquoteMatch?.[1]) {
        const text = stripHtmlTags(blockquoteMatch[1]);
        if (text && !/^a post shared by/i.test(text) && !/^view this post on instagram/i.test(text)) {
          caption = text;
        }
      }
    }

    const authorName = typeof data.author_name === 'string' ? data.author_name.trim() : '';
    const candidateThumb = isSafeHttpsUrl(data.thumbnail_url);
    const thumbnail = candidateThumb && !looksLikePlaceholderInstagramImage(candidateThumb) ? candidateThumb : '';

    return {
      ok: true,
      isNotFoundOrPrivate: false,
      caption,
      authorName,
      thumbnail,
    };
  } catch {
    return {
      ok: false,
      isNotFoundOrPrivate: false,
      errorMessage: 'Request to Instagram oEmbed API timed out. Please try again.',
      errorStatus: 504,
      caption: '',
      authorName: '',
      thumbnail: '',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function parseEmbedHtmlMetadata(html: string): {
  thumbnail: string;
  videoUrl: string;
  caption: string;
  authorName: string;
} {
  let thumbnail = '';
  let videoUrl = '';
  let caption = '';
  let authorName = '';

  // Try Open Graph metadata first
  const ogImage = isSafeHttpsUrl(
    extractMetaContent(html, 'property', 'og:image') ||
      extractMetaContent(html, 'name', 'twitter:image')
  );
  if (ogImage && !looksLikePlaceholderInstagramImage(ogImage)) {
    thumbnail = ogImage;
  }

  const ogVideo = isSafeHttpsUrl(
    extractMetaContent(html, 'property', 'og:video:secure_url') ||
      extractMetaContent(html, 'property', 'og:video')
  );
  if (ogVideo) {
    videoUrl = ogVideo;
  }

  // Instagram embed page image
  if (!thumbnail) {
    const imgMatch =
      html.match(/class=["'][^"']*EmbeddedMediaImage[^"']*["'][^>]*src=["']([^"']+)["']/i) ||
      html.match(/src=["']([^"']+)["'][^>]*class=["'][^"']*EmbeddedMediaImage[^"']*["']/i);
    if (imgMatch?.[1]) {
      const decoded = isSafeHttpsUrl(decodeHtmlEntities(imgMatch[1]));
      if (decoded && !looksLikePlaceholderInstagramImage(decoded)) {
        thumbnail = decoded;
      }
    }
  }

  // Direct MP4 source inside embed/page if present
  if (!videoUrl) {
    const mp4Match = html.match(/"video_url"\s*:\s*"(https:[^"]+)"/i);
    if (mp4Match?.[1]) {
      try {
        const unescaped = JSON.parse(`"${mp4Match[1]}"`) as string;
        const safeVideo = isSafeHttpsUrl(unescaped);
        if (safeVideo) videoUrl = safeVideo;
      } catch {
        // Ignore malformed escape
      }
    }
  }

  // Caption from Instagram embed markup
  const captionBlockMatch = html.match(
    /<div[^>]*class=["'][^"']*Caption["'][^>]*>([\s\S]*?)<\/div>/i
  );
  if (captionBlockMatch?.[1]) {
    const cleaned = captionBlockMatch[1]
      .replace(/<a[^>]*class=["'][^"']*CaptionUsername[^"']*["'][^>]*>[\s\S]*?<\/a>/i, '')
      .replace(/<div[^>]*class=["'][^"']*CaptionComments["'][^>]*>[\s\S]*?<\/div>/i, '');
    const stripped = stripHtmlTags(cleaned);
    if (stripped) caption = stripped;
  }

  // Fallback caption from OG description / meta description
  if (!caption) {
    const rawDesc =
      extractMetaContent(html, 'property', 'og:description') ||
      extractMetaContent(html, 'name', 'description');
    const cleanedDesc = cleanInstagramDescription(rawDesc);
    if (cleanedDesc.caption) caption = cleanedDesc.caption;
    if (cleanedDesc.authorFromMeta && !authorName) authorName = cleanedDesc.authorFromMeta;
  }

  // Author handle from embed markup
  const usernameMatch = html.match(
    /class=["'][^"']*(?:UsernameText|CaptionUsername)[^"']*["'][^>]*>([^<]+)</i
  );
  if (usernameMatch?.[1]) {
    const handle = decodeHtmlEntities(usernameMatch[1]).trim();
    if (handle) authorName = handle.startsWith('@') ? handle : `@${handle}`;
  }

  return { thumbnail, videoUrl, caption, authorName };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/instagram/import', async (req, res) => {
    const authResult = await verifyAdminBearerToken(req);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const parsed = parseInstagramUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({
        error:
          'Unsupported or invalid link. Please paste a public Instagram Reel URL (for example: https://www.instagram.com/reel/...). Stories and profile links are not supported.',
      });
      return;
    }

    let thumbnail = '';
    let videoUrl = '';
    let caption = '';
    let authorName = '';
    let source: 'meta_oembed' | 'instagram_embed' = 'meta_oembed';
    let oembedConfirmed = false;
    let oembedError: { message: string; status: number } | null = null;

    // 1. Official Meta tokenless Instagram oEmbed API
    const oembed = await fetchMetaOEmbed(parsed.canonicalUrl);
    if (oembed.ok) {
      oembedConfirmed = true;
      source = 'meta_oembed';
      caption = oembed.caption;
      authorName = oembed.authorName;
      thumbnail = oembed.thumbnail;
    } else if (oembed.isNotFoundOrPrivate) {
      // Stop immediately for private, deleted, or unembeddable Reels
      res.status(oembed.errorStatus ?? 422).json({
        error: oembed.errorMessage,
      });
      return;
    } else {
      oembedError = {
        message: oembed.errorMessage ?? 'Instagram oEmbed request failed.',
        status: oembed.errorStatus ?? 502,
      };
      source = 'instagram_embed';
    }

    // 2. Public Instagram embed/page metadata enrichment (for thumbnail, video preview, or caption when omitted)
    if (!thumbnail || !caption || !videoUrl) {
      const embedUrl = `https://www.instagram.com/${parsed.kind}/${parsed.shortcode}/embed/captioned/`;
      const embedResp = await fetchAllowlistedInstagramHtml(embedUrl);
      if (embedResp?.html) {
        const extracted = parseEmbedHtmlMetadata(embedResp.html);
        if (!thumbnail && extracted.thumbnail) thumbnail = extracted.thumbnail;
        if (!videoUrl && extracted.videoUrl) videoUrl = extracted.videoUrl;
        if (!caption && extracted.caption) caption = extracted.caption;
        if (!authorName && extracted.authorName) authorName = extracted.authorName;
      }

      if (!thumbnail || !caption) {
        const pageResp = await fetchAllowlistedInstagramHtml(parsed.canonicalUrl);
        if (pageResp?.html) {
          const extracted = parseEmbedHtmlMetadata(pageResp.html);
          if (!thumbnail && extracted.thumbnail) thumbnail = extracted.thumbnail;
          if (!videoUrl && extracted.videoUrl) videoUrl = extracted.videoUrl;
          if (!caption && extracted.caption) caption = extracted.caption;
          if (!authorName && extracted.authorName) authorName = extracted.authorName;
        }
      }
    }

    // Reject cleanly when no real data could be verified (never invent fake thumbnails or captions)
    if (!oembedConfirmed && !thumbnail && !caption && !videoUrl) {
      res.status(oembedError?.status ?? 422).json({
        error:
          oembedError?.message ||
          'Could not retrieve Reel details. Make sure the Instagram Reel is public, active, and allows embedding.',
      });
      return;
    }

    res.status(200).json({
      instagramUrl: parsed.canonicalUrl,
      shortcode: parsed.shortcode,
      embedUrl: `https://www.instagram.com/${parsed.kind}/${parsed.shortcode}/embed/`,
      thumbnail,
      videoUrl,
      caption,
      authorName,
      source,
    });
  });

  // Stream persistently stored Firestore media assets with HTTP Range support for videos
  app.get('/api/media/:assetId', async (req, res) => {
    const assetId = req.params.assetId;
    if (!MEDIA_ID_PATTERN.test(assetId)) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }

    let entry = getCachedMedia(assetId);
    if (!entry) {
      const metaDoc = await fetchFirestorePublicDoc(`mediaAssets/${assetId}`);
      const contentType = metaDoc?.fields?.contentType?.stringValue ?? '';
      const chunkCount = Number(metaDoc?.fields?.chunkCount?.integerValue ?? '0');

      if (!metaDoc || !ALLOWED_MEDIA_TYPES.has(contentType) || !Number.isInteger(chunkCount) || chunkCount < 1 || chunkCount > 40) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }

      const buffers: Buffer[] = new Array(chunkCount);
      for (let start = 0; start < chunkCount; start += 6) {
        const indices: number[] = [];
        for (let i = start; i < Math.min(start + 6, chunkCount); i += 1) {
          indices.push(i);
        }
        const results = await Promise.all(
          indices.map((i) => fetchFirestorePublicDoc(`mediaAssets/${assetId}/chunks/${i}`))
        );
        for (let j = 0; j < indices.length; j += 1) {
          const chunkData = results[j]?.fields?.data?.stringValue;
          if (!chunkData) {
            res.status(404).json({ error: 'Media asset is incomplete.' });
            return;
          }
          buffers[indices[j]] = Buffer.from(chunkData, 'base64');
        }
      }

      entry = {
        buffer: Buffer.concat(buffers),
        contentType,
        lastAccess: Date.now(),
      };
      setCachedMedia(assetId, entry);
    }

    const totalSize = entry.buffer.length;
    res.setHeader('Content-Type', entry.contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Accept-Ranges', 'bytes');

    const rangeHeader = req.headers.range;
    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      const rawSpec = rangeHeader.slice('bytes='.length).split(',')[0].trim();
      const dashIdx = rawSpec.indexOf('-');
      if (dashIdx === -1) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const startStr = rawSpec.slice(0, dashIdx).trim();
      const endStr = rawSpec.slice(dashIdx + 1).trim();
      let start = 0;
      let end = totalSize - 1;
      if (startStr === '' && endStr !== '') {
        const suffixLen = Number.parseInt(endStr, 10);
        if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
          res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
          return;
        }
        start = Math.max(0, totalSize - suffixLen);
      } else {
        start = Number.parseInt(startStr, 10);
        end = endStr ? Number.parseInt(endStr, 10) : totalSize - 1;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end >= totalSize || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const slice = entry.buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(slice.length));
      res.end(slice);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalSize));
    res.end(entry.buffer);
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
