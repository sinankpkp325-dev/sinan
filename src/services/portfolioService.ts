import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  LIMITS,
  EMAIL_PATTERN,
  ID_PATTERN,
  clipString,
  sanitizeStringList,
  clampNumber,
  parseInstagramReelUrl,
} from '../lib/validation';
import {
  SiteProfile,
  Project,
  ServiceItem,
  SkillItem,
  Testimonial,
  FaqItem,
  ContactMessage,
  MessageStatus,
} from '../types';
import {
  PERSONAL_INFO,
  SERVICES_DATA,
  SKILLS_DATA,
  TESTIMONIALS_DATA,
  FAQ_DATA,
} from '../data/portfolioData';

export const DEFAULT_PROFILE: SiteProfile = {
  name: PERSONAL_INFO.name,
  handle: PERSONAL_INFO.handle,
  title: PERSONAL_INFO.title,
  tagline: PERSONAL_INFO.tagline,
  bio: PERSONAL_INFO.bio,
  avatarUrl: PERSONAL_INFO.avatarUrl,
  email: PERSONAL_INFO.email,
  instagram: PERSONAL_INFO.instagram,
  whatsappNumber: PERSONAL_INFO.whatsappNumber,
  whatsappUrl: PERSONAL_INFO.whatsappUrl,
  location: PERSONAL_INFO.location,
  availability: PERSONAL_INFO.availability,
  availabilityStatus: 'Accepting New Projects',
  timezone: 'UTC / Global Client Support',
  responseSpeed: '< 12 Hours Guaranteed',
  collaborationStyle: 'Slack, WhatsApp, Notion, Zoom',
  stats: PERSONAL_INFO.stats.map((s) => ({ ...s })),
};

export const DEFAULT_FAQS: FaqItem[] = FAQ_DATA.map((faq, idx) => ({
  id: `faq-${idx + 1}`,
  q: faq.q,
  a: faq.a,
  sortOrder: idx,
}));

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function sortByOrder<T extends { sortOrder?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));
}

export interface SiteMetaFlags {
  initializedProjects: boolean;
  initializedServices: boolean;
  initializedSkills: boolean;
  initializedTestimonials: boolean;
  initializedFaqs: boolean;
}

type CollectionFlagKey = keyof SiteMetaFlags;

const DEFAULT_META_FLAGS: SiteMetaFlags = {
  initializedProjects: false,
  initializedServices: false,
  initializedSkills: false,
  initializedTestimonials: false,
  initializedFaqs: false,
};

function parseSiteMeta(data: Record<string, unknown> | undefined): SiteMetaFlags {
  if (!data) return { ...DEFAULT_META_FLAGS };
  return {
    initializedProjects: data.initializedProjects === true,
    initializedServices: data.initializedServices === true,
    initializedSkills: data.initializedSkills === true,
    initializedTestimonials: data.initializedTestimonials === true,
    initializedFaqs: data.initializedFaqs === true,
  };
}

function buildMetaPayload(flags: SiteMetaFlags) {
  return {
    initializedProjects: flags.initializedProjects,
    initializedServices: flags.initializedServices,
    initializedSkills: flags.initializedSkills,
    initializedTestimonials: flags.initializedTestimonials,
    initializedFaqs: flags.initializedFaqs,
    updatedAt: serverTimestamp(),
  };
}

async function readSiteMeta(): Promise<SiteMetaFlags> {
  const snap = await getDoc(doc(db, 'siteSettings', 'meta'));
  return parseSiteMeta(snap.exists() ? (snap.data() as Record<string, unknown>) : undefined);
}

function assertValidDocId(id: string): void {
  if (!id || id.length > 128 || !ID_PATTERN.test(id)) {
    throw new Error('Invalid item identifier.');
  }
}

export interface PortfolioSnapshot {
  profile: SiteProfile;
  projects: Project[];
  services: ServiceItem[];
  skills: SkillItem[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  hasCloudData: {
    profile: boolean;
    projects: boolean;
    services: boolean;
    skills: boolean;
    testimonials: boolean;
    faqs: boolean;
  };
}

export async function fetchPortfolioSnapshot(): Promise<PortfolioSnapshot> {
  const [profileSnap, metaSnap, projectsSnap, servicesSnap, skillsSnap, testimonialsSnap, faqsSnap] =
    await Promise.all([
      getDoc(doc(db, 'siteSettings', 'profile')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'siteSettings/profile')
      ),
      getDoc(doc(db, 'siteSettings', 'meta')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'siteSettings/meta')
      ),
      getDocs(query(collection(db, 'projects'), limit(100))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'projects')
      ),
      getDocs(query(collection(db, 'services'), limit(50))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'services')
      ),
      getDocs(query(collection(db, 'skills'), limit(50))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'skills')
      ),
      getDocs(query(collection(db, 'testimonials'), limit(50))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'testimonials')
      ),
      getDocs(query(collection(db, 'faqs'), limit(50))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'faqs')
      ),
    ]);

  const meta = parseSiteMeta(metaSnap.exists() ? (metaSnap.data() as Record<string, unknown>) : undefined);

  const profileData = profileSnap.exists() ? (profileSnap.data() as Partial<SiteProfile>) : null;
  const profile: SiteProfile = profileData
    ? {
        ...DEFAULT_PROFILE,
        ...profileData,
        // Preserve bundled local portrait when cloud avatarUrl is left blank
        avatarUrl:
          profileData.avatarUrl && profileData.avatarUrl.trim().length > 0
            ? profileData.avatarUrl
            : DEFAULT_PROFILE.avatarUrl,
        stats:
          Array.isArray(profileData.stats) && profileData.stats.length > 0
            ? profileData.stats
            : DEFAULT_PROFILE.stats,
      }
    : DEFAULT_PROFILE;

  // Use persistent initialization flags so intentionally deleted collections stay empty
  const projectsInitialized = meta.initializedProjects || !projectsSnap.empty;
  const servicesInitialized = meta.initializedServices || !servicesSnap.empty;
  const skillsInitialized = meta.initializedSkills || !skillsSnap.empty;
  const testimonialsInitialized = meta.initializedTestimonials || !testimonialsSnap.empty;
  const faqsInitialized = meta.initializedFaqs || !faqsSnap.empty;

  const projects = projectsInitialized
    ? sortByOrder(
        projectsSnap.docs.map((d) => ({
          ...(d.data() as Omit<Project, 'id'>),
          id: d.id,
        }))
      )
    : [];

  const services = servicesInitialized
    ? sortByOrder(
        servicesSnap.docs.map((d) => ({
          ...(d.data() as Omit<ServiceItem, 'id'>),
          id: d.id,
        }))
      )
    : SERVICES_DATA;

  const skills = skillsInitialized
    ? sortByOrder(
        skillsSnap.docs.map((d) => ({
          ...(d.data() as Omit<SkillItem, 'id'>),
          id: d.id,
        }))
      )
    : SKILLS_DATA;

  const testimonials = testimonialsInitialized
    ? sortByOrder(
        testimonialsSnap.docs.map((d) => ({
          ...(d.data() as Omit<Testimonial, 'id'>),
          id: d.id,
        }))
      )
    : TESTIMONIALS_DATA;

  const faqs = faqsInitialized
    ? sortByOrder(
        faqsSnap.docs.map((d) => ({
          ...(d.data() as Omit<FaqItem, 'id'>),
          id: d.id,
        }))
      )
    : DEFAULT_FAQS;

  return {
    profile,
    projects,
    services,
    skills,
    testimonials,
    faqs,
    hasCloudData: {
      profile: profileSnap.exists(),
      projects: projectsInitialized,
      services: servicesInitialized,
      skills: skillsInitialized,
      testimonials: testimonialsInitialized,
      faqs: faqsInitialized,
    },
  };
}

// ---------------------------------------------------------
// Shared Initialized-Collection Helpers
// ---------------------------------------------------------
async function saveManagedDoc<T extends { id: string; sortOrder?: number }>(
  colName: string,
  flagKey: CollectionFlagKey,
  item: T,
  defaultItems: T[],
  buildPayload: (entry: Omit<T, 'id'>, sortOrder: number) => Record<string, unknown>
): Promise<void> {
  assertValidDocId(item.id);
  const path = `${colName}/${item.id}`;
  try {
    const meta = await readSiteMeta();
    const batch = writeBatch(db);
    let alreadyInitialized = meta[flagKey];

    if (!alreadyInitialized) {
      const probe = await getDocs(query(collection(db, colName), limit(1)));
      alreadyInitialized = !probe.empty;
    }

    if (!alreadyInitialized) {
      let matchedDefault = false;
      defaultItems.forEach((def, idx) => {
        if (def.id === item.id) {
          matchedDefault = true;
          batch.set(doc(db, colName, item.id), buildPayload(item, item.sortOrder ?? idx));
        } else {
          batch.set(doc(db, colName, def.id), buildPayload(def, idx));
        }
      });
      if (!matchedDefault) {
        batch.set(
          doc(db, colName, item.id),
          buildPayload(item, item.sortOrder ?? defaultItems.length)
        );
      }
    } else {
      batch.set(doc(db, colName, item.id), buildPayload(item, item.sortOrder ?? 0));
    }

    batch.set(
      doc(db, 'siteSettings', 'meta'),
      buildMetaPayload({ ...meta, [flagKey]: true })
    );
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function reorderManagedDocs<T extends { id: string; sortOrder?: number }>(
  colName: string,
  flagKey: CollectionFlagKey,
  orderedItems: T[],
  buildPayload: (entry: Omit<T, 'id'>, sortOrder: number) => Record<string, unknown>
): Promise<void> {
  try {
    const meta = await readSiteMeta();
    const batch = writeBatch(db);
    orderedItems.forEach((entry, idx) => {
      assertValidDocId(entry.id);
      batch.set(doc(db, colName, entry.id), buildPayload(entry, idx));
    });
    batch.set(
      doc(db, 'siteSettings', 'meta'),
      buildMetaPayload({ ...meta, [flagKey]: true })
    );
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, colName);
  }
}

async function deleteManagedDoc<T extends { id: string; sortOrder?: number }>(
  colName: string,
  flagKey: CollectionFlagKey,
  id: string,
  defaultItems: T[],
  buildPayload: (entry: Omit<T, 'id'>, sortOrder: number) => Record<string, unknown>
): Promise<void> {
  assertValidDocId(id);
  const path = `${colName}/${id}`;
  try {
    const meta = await readSiteMeta();
    const batch = writeBatch(db);
    let alreadyInitialized = meta[flagKey];

    if (!alreadyInitialized) {
      const probe = await getDocs(query(collection(db, colName), limit(1)));
      alreadyInitialized = !probe.empty;
    }

    if (alreadyInitialized) {
      batch.delete(doc(db, colName, id));
    } else {
      // First deletion from uninitialized defaults: persist remaining items so the deleted one never reappears
      let nextOrder = 0;
      defaultItems.forEach((def) => {
        if (def.id === id) return;
        batch.set(doc(db, colName, def.id), buildPayload(def, nextOrder));
        nextOrder += 1;
      });
    }

    batch.set(
      doc(db, 'siteSettings', 'meta'),
      buildMetaPayload({ ...meta, [flagKey]: true })
    );
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------
// Profile Mutations
// ---------------------------------------------------------
function buildProfilePayload(profile: SiteProfile) {
  const email = clipString(profile.email, LIMITS.profile.email);
  if (!EMAIL_PATTERN.test(email)) {
    throw new Error('Please enter a valid contact email address.');
  }
  // Avoid writing large inline data URIs or Vite bundled local data strings to Firestore
  const rawAvatar = clipString(profile.avatarUrl, LIMITS.profile.avatarUrl);
  const avatarUrl = rawAvatar.startsWith('data:') ? '' : rawAvatar;

  return {
    name: clipString(profile.name, LIMITS.profile.name) || 'Muhammed Sinan',
    handle: clipString(profile.handle, LIMITS.profile.handle) || '@c.inaaaan__',
    title: clipString(profile.title, LIMITS.profile.title) || 'Creative Technologist',
    tagline: clipString(profile.tagline, LIMITS.profile.tagline) || 'Visual design, video, and web.',
    bio: clipString(profile.bio, LIMITS.profile.bio) || 'Creative designer and developer.',
    avatarUrl,
    email,
    instagram: clipString(profile.instagram, LIMITS.profile.instagram),
    whatsappNumber: clipString(profile.whatsappNumber, LIMITS.profile.whatsappNumber),
    whatsappUrl: clipString(profile.whatsappUrl, LIMITS.profile.whatsappUrl),
    location: clipString(profile.location, LIMITS.profile.location) || 'Remote',
    availability: clipString(profile.availability, LIMITS.profile.availability) || 'Available',
    availabilityStatus: clipString(profile.availabilityStatus, LIMITS.profile.availabilityStatus),
    timezone: clipString(profile.timezone, LIMITS.profile.timezone),
    responseSpeed: clipString(profile.responseSpeed, LIMITS.profile.responseSpeed),
    collaborationStyle: clipString(profile.collaborationStyle, LIMITS.profile.collaborationStyle),
    stats: (profile.stats || []).slice(0, LIMITS.profile.maxStats).map((s) => ({
      value: clipString(s.value, 24),
      rawNumber: clampNumber(Number(s.rawNumber), 0, 9999999),
      suffix: clipString(s.suffix, 16),
      label: clipString(s.label, 80),
    })),
    updatedAt: serverTimestamp(),
  };
}

export async function saveProfile(profile: SiteProfile): Promise<void> {
  const path = 'siteSettings/profile';
  try {
    await setDoc(doc(db, 'siteSettings', 'profile'), buildProfilePayload(profile));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------
// Projects CRUD
// ---------------------------------------------------------
function buildProjectPayload(project: Omit<Project, 'id'>, sortOrder: number) {
  const title = clipString(project.title, LIMITS.project.title);
  const description = clipString(project.description, LIMITS.project.description);
  if (!title) throw new Error('Project title is required.');
  if (!description) throw new Error('Project description is required.');

  return {
    title,
    category: project.category,
    subtitle: clipString(project.subtitle, LIMITS.project.subtitle),
    description,
    fullStory: clipString(project.fullStory, LIMITS.project.fullStory),
    thumbnail: clipString(project.thumbnail, LIMITS.project.thumbnail),
    videoUrl: clipString(project.videoUrl, LIMITS.project.videoUrl),
    aspectRatio: project.aspectRatio || '16:9',
    tags: sanitizeStringList(project.tags, LIMITS.project.maxTags, 60),
    tools: sanitizeStringList(project.tools, LIMITS.project.maxTools, 60),
    metrics: clipString(project.metrics, LIMITS.project.metrics),
    client: clipString(project.client, LIMITS.project.client),
    year: clipString(project.year, LIMITS.project.year),
    liveUrl: clipString(project.liveUrl, LIMITS.project.liveUrl),
    githubUrl: clipString(project.githubUrl, LIMITS.project.githubUrl),
    beforeGradeImage: clipString(project.beforeGradeImage, LIMITS.project.beforeGradeImage),
    afterGradeImage: clipString(project.afterGradeImage, LIMITS.project.afterGradeImage),
    audioTrack: clipString(project.audioTrack, LIMITS.project.audioTrack),
    instagramUrl: clipString(project.instagramUrl, LIMITS.project.instagramUrl),
    instagramShortcode: clipString(project.instagramShortcode, LIMITS.project.instagramShortcode),
    sortOrder: clampNumber(Math.round(sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
}

export interface ImportedInstagramReel {
  instagramUrl: string;
  shortcode: string;
  embedUrl: string;
  thumbnail: string;
  videoUrl: string;
  caption: string;
  authorName: string;
  source: 'meta_oembed' | 'instagram_embed';
}

export function findDuplicateInstagramProject(
  projects: Project[],
  rawUrl: string | undefined,
  excludeId?: string
): Project | null {
  if (!rawUrl) return null;
  const parsed = parseInstagramReelUrl(rawUrl);
  if (!parsed) return null;
  return (
    projects.find((p) => {
      if (excludeId && p.id === excludeId) return false;
      if (p.instagramShortcode && p.instagramShortcode === parsed.shortcode) return true;
      if (p.instagramUrl) {
        const existingParsed = parseInstagramReelUrl(p.instagramUrl);
        if (existingParsed && existingParsed.shortcode === parsed.shortcode) return true;
        if (p.instagramUrl.trim().toLowerCase() === parsed.canonicalUrl.toLowerCase()) return true;
      }
      return false;
    }) ?? null
  );
}

export async function importInstagramReel(rawUrl: string): Promise<ImportedInstagramReel> {
  const parsed = parseInstagramReelUrl(rawUrl);
  if (!parsed) {
    throw new Error(
      'Unsupported or invalid link. Please paste a public Instagram Reel URL (for example: https://www.instagram.com/reel/...).'
    );
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in to the Admin Panel before importing a Reel.');
  }

  const idToken = await currentUser.getIdToken();
  const response = await fetch('/api/instagram/import', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ url: parsed.canonicalUrl }),
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<ImportedInstagramReel> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(payload.error || 'Failed to import Instagram Reel details. Please try again.');
  }

  if (!payload.instagramUrl || !payload.shortcode) {
    throw new Error('Received an incomplete response from the Instagram importer.');
  }

  return {
    instagramUrl: payload.instagramUrl,
    shortcode: payload.shortcode,
    embedUrl: payload.embedUrl || `https://www.instagram.com/${parsed.kind}/${payload.shortcode}/embed/`,
    thumbnail: payload.thumbnail || '',
    videoUrl: payload.videoUrl || '',
    caption: payload.caption || '',
    authorName: payload.authorName || '',
    source: payload.source === 'meta_oembed' ? 'meta_oembed' : 'instagram_embed',
  };
}

export async function saveProject(project: Project): Promise<void> {
  await saveManagedDoc('projects', 'initializedProjects', project, [], buildProjectPayload);
}

export async function reorderProjects(orderedProjects: Project[]): Promise<void> {
  await reorderManagedDocs('projects', 'initializedProjects', orderedProjects, buildProjectPayload);
}

export async function deleteProject(id: string): Promise<void> {
  await deleteManagedDoc('projects', 'initializedProjects', id, [], buildProjectPayload);
}

// ---------------------------------------------------------
// Services CRUD
// ---------------------------------------------------------
function buildServicePayload(service: Omit<ServiceItem, 'id'>, sortOrder: number) {
  const title = clipString(service.title, LIMITS.service.title);
  const description = clipString(service.description, LIMITS.service.description);
  if (!title) throw new Error('Service title is required.');
  if (!description) throw new Error('Service description is required.');

  return {
    title,
    tagline: clipString(service.tagline, LIMITS.service.tagline),
    description,
    deliverables: sanitizeStringList(service.deliverables, LIMITS.service.maxDeliverables, 160),
    turnaround: clipString(service.turnaround, LIMITS.service.turnaround),
    tools: sanitizeStringList(service.tools, LIMITS.service.maxTools, 60),
    recommendedFor: clipString(service.recommendedFor, LIMITS.service.recommendedFor),
    badge: clipString(service.badge, LIMITS.service.badge),
    sortOrder: clampNumber(Math.round(sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
}

export async function saveService(service: ServiceItem): Promise<void> {
  await saveManagedDoc('services', 'initializedServices', service, SERVICES_DATA, buildServicePayload);
}

export async function reorderServices(orderedServices: ServiceItem[]): Promise<void> {
  await reorderManagedDocs('services', 'initializedServices', orderedServices, buildServicePayload);
}

export async function deleteService(id: string): Promise<void> {
  await deleteManagedDoc('services', 'initializedServices', id, SERVICES_DATA, buildServicePayload);
}

// ---------------------------------------------------------
// Skills CRUD
// ---------------------------------------------------------
function buildSkillPayload(skill: Omit<SkillItem, 'id'>, sortOrder: number) {
  const name = clipString(skill.name, LIMITS.skill.name);
  const description = clipString(skill.description, LIMITS.skill.description);
  if (!name) throw new Error('Skill name is required.');
  if (!description) throw new Error('Skill description is required.');

  return {
    name,
    category: skill.category,
    level: clampNumber(Math.round(skill.level), 0, 100),
    experience: clipString(skill.experience, LIMITS.skill.experience),
    description,
    tools: sanitizeStringList(skill.tools, LIMITS.skill.maxTools, 60),
    highlights: sanitizeStringList(skill.highlights, LIMITS.skill.maxHighlights, 160),
    badgeText: clipString(skill.badgeText, LIMITS.skill.badgeText),
    sortOrder: clampNumber(Math.round(sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
}

export async function saveSkill(skill: SkillItem): Promise<void> {
  await saveManagedDoc('skills', 'initializedSkills', skill, SKILLS_DATA, buildSkillPayload);
}

export async function reorderSkills(orderedSkills: SkillItem[]): Promise<void> {
  await reorderManagedDocs('skills', 'initializedSkills', orderedSkills, buildSkillPayload);
}

export async function deleteSkill(id: string): Promise<void> {
  await deleteManagedDoc('skills', 'initializedSkills', id, SKILLS_DATA, buildSkillPayload);
}

// ---------------------------------------------------------
// Testimonials CRUD
// ---------------------------------------------------------
function buildTestimonialPayload(testimonial: Omit<Testimonial, 'id'>, sortOrder: number) {
  const name = clipString(testimonial.name, LIMITS.testimonial.name);
  const quote = clipString(testimonial.quote, LIMITS.testimonial.quote);
  if (!name) throw new Error('Client name is required.');
  if (!quote) throw new Error('Quote text is required.');

  return {
    name,
    role: clipString(testimonial.role, LIMITS.testimonial.role),
    company: clipString(testimonial.company, LIMITS.testimonial.company),
    avatar: clipString(testimonial.avatar, LIMITS.testimonial.avatar),
    quote,
    rating: clampNumber(Math.round(testimonial.rating), 1, 5),
    projectType: clipString(testimonial.projectType, LIMITS.testimonial.projectType),
    sortOrder: clampNumber(Math.round(sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
}

export async function saveTestimonial(testimonial: Testimonial): Promise<void> {
  await saveManagedDoc(
    'testimonials',
    'initializedTestimonials',
    testimonial,
    TESTIMONIALS_DATA,
    buildTestimonialPayload
  );
}

export async function deleteTestimonial(id: string): Promise<void> {
  await deleteManagedDoc(
    'testimonials',
    'initializedTestimonials',
    id,
    TESTIMONIALS_DATA,
    buildTestimonialPayload
  );
}

// ---------------------------------------------------------
// FAQs CRUD
// ---------------------------------------------------------
function buildFaqPayload(faq: Omit<FaqItem, 'id'>, sortOrder: number) {
  const q = clipString(faq.q, LIMITS.faq.q);
  const a = clipString(faq.a, LIMITS.faq.a);
  if (!q) throw new Error('Question text is required.');
  if (!a) throw new Error('Answer text is required.');

  return {
    q,
    a,
    sortOrder: clampNumber(Math.round(sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
}

export async function saveFaq(faq: FaqItem): Promise<void> {
  await saveManagedDoc('faqs', 'initializedFaqs', faq, DEFAULT_FAQS, buildFaqPayload);
}

export async function reorderFaqs(orderedFaqs: FaqItem[]): Promise<void> {
  await reorderManagedDocs('faqs', 'initializedFaqs', orderedFaqs, buildFaqPayload);
}

export async function deleteFaq(id: string): Promise<void> {
  await deleteManagedDoc('faqs', 'initializedFaqs', id, DEFAULT_FAQS, buildFaqPayload);
}

// ---------------------------------------------------------
// Client Messages (Public Create, Admin Read/Update/Delete)
// ---------------------------------------------------------
export async function submitContactMessage(input: {
  name: string;
  email: string;
  service: string;
  budget: string;
  message: string;
}): Promise<string> {
  const name = clipString(input.name, LIMITS.message.name);
  const email = clipString(input.email, LIMITS.message.email);
  const service = clipString(input.service, LIMITS.message.service) || 'General Inquiry';
  const budget = clipString(input.budget, LIMITS.message.budget) || 'Not specified';
  const message = clipString(input.message, LIMITS.message.message);

  if (!name) throw new Error('Please enter your name.');
  if (!EMAIL_PATTERN.test(email)) throw new Error('Please enter a valid email address.');
  if (!message) throw new Error('Please add a brief description of your project.');

  const path = 'messages';
  try {
    const docRef = await addDoc(collection(db, path), {
      name,
      email,
      service,
      budget,
      message,
      status: 'new',
      adminNotes: '',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchMessages(): Promise<ContactMessage[]> {
  const path = 'messages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        email: String(data.email ?? ''),
        service: String(data.service ?? ''),
        budget: String(data.budget ?? ''),
        message: String(data.message ?? ''),
        status: (data.status as MessageStatus) || 'new',
        adminNotes: String(data.adminNotes ?? ''),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateMessage(
  id: string,
  updates: { status: MessageStatus; adminNotes: string }
): Promise<void> {
  const path = `messages/${id}`;
  try {
    await updateDoc(doc(db, 'messages', id), {
      status: updates.status,
      adminNotes: clipString(updates.adminNotes, LIMITS.message.adminNotes),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMessage(id: string): Promise<void> {
  const path = `messages/${id}`;
  try {
    await deleteDoc(doc(db, 'messages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------
// Explicit One-Time Seed Action (Triggered ONLY by Admin)
// ---------------------------------------------------------
export async function syncDefaultsToCloud(existingFlags: PortfolioSnapshot['hasCloudData']): Promise<void> {
  try {
    const batch = writeBatch(db);
    let writeCount = 0;

    if (!existingFlags.profile) {
      batch.set(doc(db, 'siteSettings', 'profile'), buildProfilePayload({ ...DEFAULT_PROFILE, avatarUrl: '' }));
      writeCount += 1;
    }
    if (!existingFlags.services) {
      SERVICES_DATA.forEach((s, idx) => {
        batch.set(doc(db, 'services', s.id), buildServicePayload(s, idx));
        writeCount += 1;
      });
    }
    if (!existingFlags.skills) {
      SKILLS_DATA.forEach((sk, idx) => {
        batch.set(doc(db, 'skills', sk.id), buildSkillPayload(sk, idx));
        writeCount += 1;
      });
    }
    if (!existingFlags.testimonials) {
      TESTIMONIALS_DATA.forEach((t, idx) => {
        batch.set(doc(db, 'testimonials', t.id), buildTestimonialPayload(t, idx));
        writeCount += 1;
      });
    }
    if (!existingFlags.faqs) {
      DEFAULT_FAQS.forEach((f, idx) => {
        batch.set(doc(db, 'faqs', f.id), buildFaqPayload(f, idx));
        writeCount += 1;
      });
    }

    batch.set(
      doc(db, 'siteSettings', 'meta'),
      buildMetaPayload({
        initializedProjects: true,
        initializedServices: true,
        initializedSkills: true,
        initializedTestimonials: true,
        initializedFaqs: true,
      })
    );
    writeCount += 1;

    if (writeCount > 0) {
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch-sync-defaults');
  }
}
