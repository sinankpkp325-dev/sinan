import { useState, useEffect } from 'react';
import ScrollProgressBar from './components/ScrollProgressBar';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Services from './components/Services';
import Portfolio from './components/Portfolio';
import Skills from './components/Skills';
import Testimonials from './components/Testimonials';
import Contact from './components/Contact';
import Footer from './components/Footer';
import ProjectModal from './components/ProjectModal';
import AdminPanel from './components/admin/AdminPanel';
import ErrorBoundary from './components/ErrorBoundary';
import { PortfolioProvider } from './context/PortfolioContext';
import { Project, Category } from './types';

function isAdminHash(): boolean {
  return window.location.hash.toLowerCase() === '#admin';
}

function PortfolioSite() {
  const [selectedCategory, setSelectedCategory] = useState<Category>('all');
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [selectedServiceForContact, setSelectedServiceForContact] = useState<string>('');
  const [mousePosition, setMousePosition] = useState({ x: -100, y: -100 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleSelectCategoryFromSkills = (category: Category) => {
    setSelectedCategory(category);
  };

  const handleSelectService = (serviceTitle: string) => {
    setSelectedServiceForContact(serviceTitle);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F8FAFC] font-body relative overflow-x-hidden selection:bg-[#3B82F6] selection:text-white">
      {/* Interactive Mouse Follow Ambient Radial Glow */}
      <div
        className="fixed w-[600px] h-[600px] rounded-full pointer-events-none -z-5 transition-transform duration-100 ease-out hidden md:block"
        style={{
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.07) 0%, rgba(59, 130, 246, 0) 65%)',
          left: `${mousePosition.x - 300}px`,
          top: `${mousePosition.y - 300}px`,
          willChange: 'transform',
        }}
      />

      {/* Scroll Progress Bar at the Top Viewport */}
      <ScrollProgressBar />

      {/* Top Navbar */}
      <Navbar />

      {/* Hero Section */}
      <Hero />

      {/* About Me Section */}
      <About />

      {/* Services Section */}
      <Services onSelectService={handleSelectService} />

      {/* Portfolio Section */}
      <Portfolio
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onOpenProject={setActiveProject}
      />

      {/* Skills Section with Arsenal & Interactivity */}
      <Skills onSelectCategory={handleSelectCategoryFromSkills} />

      {/* Client Reviews / Testimonials */}
      <Testimonials />

      {/* Contact Section */}
      <Contact preselectedService={selectedServiceForContact} />

      {/* Footer */}
      <Footer />

      {/* Project Detail Lightbox Modal */}
      <ProjectModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </div>
  );
}

export default function App() {
  const [showAdmin, setShowAdmin] = useState<boolean>(() => isAdminHash());

  useEffect(() => {
    const handleHashChange = () => {
      setShowAdmin(isAdminHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleExitAdmin = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setShowAdmin(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <ErrorBoundary>
      <PortfolioProvider>
        {showAdmin ? <AdminPanel onExit={handleExitAdmin} /> : <PortfolioSite />}
      </PortfolioProvider>
    </ErrorBoundary>
  );
}
