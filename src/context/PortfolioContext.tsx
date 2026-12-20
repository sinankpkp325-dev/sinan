import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, ADMIN_EMAIL } from '../lib/firebase';
import {
  DEFAULT_PROFILE,
  DEFAULT_FAQS,
  fetchPortfolioSnapshot,
  PortfolioSnapshot,
} from '../services/portfolioService';
import { SERVICES_DATA, SKILLS_DATA, TESTIMONIALS_DATA } from '../data/portfolioData';
import { SiteProfile, Project, ServiceItem, SkillItem, Testimonial, FaqItem } from '../types';

interface PortfolioContextValue {
  profile: SiteProfile;
  projects: Project[];
  services: ServiceItem[];
  skills: SkillItem[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  hasCloudData: PortfolioSnapshot['hasCloudData'];
  loadingContent: boolean;
  contentError: string | null;
  refreshContent: () => Promise<void>;
  removeProjectLocal: (id: string) => void;
  removeServiceLocal: (id: string) => void;
  removeSkillLocal: (id: string) => void;
  removeTestimonialLocal: (id: string) => void;
  removeFaqLocal: (id: string) => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const initialFlags: PortfolioSnapshot['hasCloudData'] = {
  profile: false,
  projects: false,
  services: false,
  skills: false,
  testimonials: false,
  faqs: false,
};

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<SiteProfile>(DEFAULT_PROFILE);
  const [projects, setProjects] = useState<Project[]>([]);
  const [services, setServices] = useState<ServiceItem[]>(SERVICES_DATA);
  const [skills, setSkills] = useState<SkillItem[]>(SKILLS_DATA);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(TESTIMONIALS_DATA);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [hasCloudData, setHasCloudData] = useState<PortfolioSnapshot['hasCloudData']>(initialFlags);
  const [loadingContent, setLoadingContent] = useState(true);
  const [contentError, setContentError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const refreshContent = useCallback(async () => {
    setLoadingContent(true);
    setContentError(null);
    try {
      const snapshot = await fetchPortfolioSnapshot();
      setProfile(snapshot.profile);
      setProjects(snapshot.projects);
      setServices(snapshot.services);
      setSkills(snapshot.skills);
      setTestimonials(snapshot.testimonials);
      setFaqs(snapshot.faqs);
      setHasCloudData(snapshot.hasCloudData);
    } catch {
      // Keep current state live so visitors never see a broken screen
      setContentError('Unable to load latest cloud content. Showing saved defaults.');
    } finally {
      setLoadingContent(false);
    }
  }, []);

  const removeProjectLocal = useCallback((id: string) => {
    setProjects((prev) => prev.filter((item) => item.id !== id));
    setHasCloudData((prev) => ({ ...prev, projects: true }));
  }, []);

  const removeServiceLocal = useCallback((id: string) => {
    setServices((prev) => prev.filter((item) => item.id !== id));
    setHasCloudData((prev) => ({ ...prev, services: true }));
  }, []);

  const removeSkillLocal = useCallback((id: string) => {
    setSkills((prev) => prev.filter((item) => item.id !== id));
    setHasCloudData((prev) => ({ ...prev, skills: true }));
  }, []);

  const removeTestimonialLocal = useCallback((id: string) => {
    setTestimonials((prev) => prev.filter((item) => item.id !== id));
    setHasCloudData((prev) => ({ ...prev, testimonials: true }));
  }, []);

  const removeFaqLocal = useCallback((id: string) => {
    setFaqs((prev) => prev.filter((item) => item.id !== id));
    setHasCloudData((prev) => ({ ...prev, faqs: true }));
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const signInAdmin = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutAdmin = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        profile,
        projects,
        services,
        skills,
        testimonials,
        faqs,
        hasCloudData,
        loadingContent,
        contentError,
        refreshContent,
        removeProjectLocal,
        removeServiceLocal,
        removeSkillLocal,
        removeTestimonialLocal,
        removeFaqLocal,
        user,
        authReady,
        isAdmin,
        signInAdmin,
        signOutAdmin,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
