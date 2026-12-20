export type Category = 'all' | 'reels' | 'videos' | 'posters' | 'websites';

export interface StatItem {
  value: string;
  rawNumber: number;
  suffix: string;
  label: string;
}

export interface SiteProfile {
  name: string;
  handle: string;
  title: string;
  tagline: string;
  bio: string;
  avatarUrl: string;
  email: string;
  instagram: string;
  whatsappNumber: string;
  whatsappUrl: string;
  location: string;
  availability: string;
  availabilityStatus: string;
  timezone: string;
  responseSpeed: string;
  collaborationStyle: string;
  stats: StatItem[];
}

export interface Project {
  id: string;
  title: string;
  category: 'reels' | 'videos' | 'posters' | 'websites';
  subtitle: string;
  description: string;
  fullStory?: string;
  thumbnail: string;
  videoUrl?: string;
  aspectRatio?: '9:16' | '16:9' | '3:4' | '16:10';
  tags: string[];
  tools: string[];
  metrics?: string;
  client?: string;
  year?: string;
  liveUrl?: string;
  githubUrl?: string;
  beforeGradeImage?: string;
  afterGradeImage?: string;
  audioTrack?: string;
  instagramUrl?: string;
  instagramShortcode?: string;
  sortOrder?: number;
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'videography' | 'reels' | 'editing' | 'posters' | 'web';
  level: number;
  experience: string;
  description: string;
  tools: string[];
  highlights: string[];
  badgeText: string;
  sortOrder?: number;
}

export interface ServiceItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  turnaround: string;
  tools: string[];
  recommendedFor: string;
  badge?: string;
  sortOrder?: number;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  avatar: string;
  quote: string;
  rating: number;
  projectType: string;
  sortOrder?: number;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
  sortOrder?: number;
}

export type MessageStatus = 'new' | 'in_review' | 'replied' | 'archived';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  service: string;
  budget: string;
  message: string;
  status: MessageStatus;
  adminNotes: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}
