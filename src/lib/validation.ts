// Exact validation limits synchronized with firebase-blueprint.json & firestore.rules
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  profile: {
    name: 120,
    handle: 80,
    title: 160,
    tagline: 300,
    bio: 2000,
    avatarUrl: 1000,
    email: 160,
    instagram: 500,
    whatsappNumber: 40,
    whatsappUrl: 500,
    location: 160,
    availability: 120,
    availabilityStatus: 120,
    timezone: 120,
    responseSpeed: 120,
    collaborationStyle: 160,
    maxStats: 6,
  },
  project: {
    title: 160,
    subtitle: 200,
    description: 1200,
    fullStory: 3000,
    thumbnail: 1000,
    videoUrl: 1000,
    metrics: 200,
    client: 120,
    year: 20,
    liveUrl: 500,
    githubUrl: 500,
    beforeGradeImage: 1000,
    afterGradeImage: 1000,
    audioTrack: 200,
    instagramUrl: 500,
    instagramShortcode: 64,
    maxTags: 10,
    maxTools: 10,
  },
  service: {
    title: 160,
    tagline: 300,
    description: 1500,
    turnaround: 80,
    recommendedFor: 240,
    badge: 40,
    maxDeliverables: 12,
    maxTools: 12,
  },
  skill: {
    name: 100,
    experience: 60,
    description: 1000,
    badgeText: 80,
    maxTools: 12,
    maxHighlights: 10,
  },
  testimonial: {
    name: 120,
    role: 120,
    company: 120,
    avatar: 1000,
    quote: 1500,
    projectType: 120,
  },
  faq: {
    q: 300,
    a: 2000,
  },
  message: {
    name: 120,
    email: 160,
    service: 160,
    budget: 80,
    message: 4000,
    adminNotes: 4000,
  },
} as const;

export function clipString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function sanitizeStringList(items: string[] | undefined, maxCount: number, maxItemLen = 160): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => clipString(item, maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxCount);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function slugifyDocId(input: string, prefix: string): string {
  const clean = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const stamp = Date.now().toString(36).slice(-5);
  const candidate = clean ? `${clean}-${stamp}` : `${prefix}-${stamp}`;
  return ID_PATTERN.test(candidate) ? candidate : `${prefix}-${stamp}`;
}

export function formatErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          return 'Permission denied. Make sure you are signed in with the verified admin account.';
        }
        return parsed.error;
      }
    } catch {
      // Not JSON wrapped
    }
    if (error.message.includes('auth/popup-closed-by-user')) {
      return 'Sign-in popup was closed before completing authentication.';
    }
    if (error.message.includes('auth/popup-blocked')) {
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    }
    if (error.message.includes('auth/unauthorized-domain')) {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in is blocked because "${host}" is not in Firebase Authorized Domains. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
}

export function isSafeHttpOrAssetUrl(url: string | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  );
}

export function isSafeExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com', 'm.instagram.com']);
const SHORTCODE_PATTERN = /^[A-Za-z0-9_-]{5,32}$/;

export interface ParsedInstagramUrl {
  canonicalUrl: string;
  shortcode: string;
  kind: 'reel' | 'p';
}

export function parseInstagramReelUrl(raw: string): ParsedInstagramUrl | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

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
  if (!INSTAGRAM_HOSTS.has(host)) {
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

export function getInstagramEmbedUrl(shortcode: string | undefined, url?: string): string | null {
  if (shortcode && SHORTCODE_PATTERN.test(shortcode)) {
    const kind = url && url.includes('/p/') ? 'p' : 'reel';
    return `https://www.instagram.com/${kind}/${shortcode}/embed/`;
  }
  if (url) {
    const parsed = parseInstagramReelUrl(url);
    if (parsed) {
      return `https://www.instagram.com/${parsed.kind}/${parsed.shortcode}/embed/`;
    }
  }
  return null;
}

export function isSafeInstagramExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  return parseInstagramReelUrl(url) !== null;
}
