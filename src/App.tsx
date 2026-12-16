import { useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { LoginGate } from './components/LoginGate';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { TrackDetailPage, TracksCatalogPage } from './pages/TracksPage';
import { CodeAlongsPage } from './pages/CodeAlongsPage';
import { LearnPlayerPage } from './pages/LearnPlayerPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { DashboardPage } from './pages/DashboardPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { OnboardingPage } from './pages/AuthPages';
import { ResourceDetailPage, ResourcesPage } from './pages/ResourcesPage';
import {
  AchievementsPage,
  MyLearningPage,
  ProfilePage,
  SettingsPage,
} from './pages/AccountPages';
import { AdminPage } from './pages/AdminPage';
import { CurriculumStudioPage } from './pages/CurriculumStudioPage';
import { PythonReferencePage } from './pages/PythonReferencePage';
import { PracticePage } from './pages/PracticePage';
import { SupportPage } from './pages/SupportPage';

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search, hash]);

  return null;
}

function PostAuthStatusRedirect() {
  const { user, profile, justSignedIn, clearJustSignedIn } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && profile && justSignedIn) {
      clearJustSignedIn();
      navigate('/status', { replace: true });
    }
  }, [user, profile, justSignedIn, clearJustSignedIn, navigate]);

  return null;
}

function AuthenticatedShell() {
  const { authReady, user } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#050505] text-black dark:text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="font-display text-2xl font-bold tracking-tight inline-flex items-baseline gap-0.5">
            <span>tech</span>
            <span className="text-xs font-mono font-semibold text-[#B91C1C]">.com</span>
          </div>
          <div className="w-6 h-6 rounded-full border-2 border-[#B91C1C] border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  if (!user) {
    const initialMode =
      typeof window !== 'undefined' && window.location.pathname === '/signup' ? 'signup' : 'login';
    return <LoginGate initialMode={initialMode} />;
  }

  return (
    <Layout>
      <PostAuthStatusRedirect />
      <Routes>
        {/* Main Platform */}
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/categories/:slug" element={<CoursesPage />} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />
        <Route path="/tracks/career" element={<TracksCatalogPage mode="career" />} />
        <Route path="/tracks/skills" element={<TracksCatalogPage mode="skill" />} />
        <Route path="/tracks/:slug" element={<TrackDetailPage />} />
        <Route path="/projects" element={<Navigate to="/dashboard" replace />} />
        <Route path="/projects/:slug" element={<Navigate to="/dashboard" replace />} />
        <Route path="/code-alongs" element={<CodeAlongsPage />} />
        <Route path="/certifications" element={<Navigate to="/dashboard" replace />} />
        <Route path="/certifications/:slug" element={<Navigate to="/dashboard" replace />} />
        <Route path="/verify/:code" element={<Navigate to="/dashboard" replace />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/contact" element={<SupportPage />} />
        <Route path="/pricing" element={<Navigate to="/support" replace />} />
        <Route path="/checkout" element={<Navigate to="/dashboard" replace />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/assessments" element={<Navigate to="/practice" replace />} />
        <Route path="/python-reference" element={<PythonReferencePage />} />
        <Route path="/docs" element={<ResourcesPage />} />
        <Route path="/docs/:slug" element={<ResourceDetailPage />} />
        <Route path="/skills-docs" element={<ResourcesPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/resources/:slug" element={<ResourceDetailPage />} />

        {/* Onboarding & Post-Login User Details / Status Page */}
        <Route path="/login" element={<Navigate to="/status" replace />} />
        <Route path="/signup" element={<Navigate to="/status" replace />} />
        <Route path="/forgot-password" element={<Navigate to="/support" replace />} />
        <Route path="/status" element={<ProfilePage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        {/* Logged-In Learning Platform */}
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/my-learning" element={<MyLearningPage />} />
        <Route path="/learn/:courseId/:lessonId" element={<LearnPlayerPage />} />
        <Route path="/compiler" element={<WorkspacePage />} />
        <Route path="/workspace/:id" element={<WorkspacePage />} />
        <Route path="/workspace" element={<Navigate to="/workspace/new" replace />} />
        <Route path="/ai-tutor" element={<AiTutorPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/my-certificates" element={<Navigate to="/achievements" replace />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Administration */}
        <Route path="/admin/subject-docs" element={<CurriculumStudioPage initialTab="subject_docs" />} />
        <Route path="/admin/curriculum" element={<CurriculumStudioPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/*" element={<AdminPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/status" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AuthenticatedShell />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
