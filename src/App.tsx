/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, MotionConfig } from 'framer-motion';
import { RouterProvider, useRouter } from '@/src/components/Router';
import { AuthProvider, useAuth } from '@/src/components/AuthContext';
import { ThemeProvider } from '@/src/components/ThemeContext';
import { SoundProvider } from '@/src/components/SoundContext';
import { ToastProvider } from '@/src/components/ToastContext';
import { RealtimeProvider } from '@/src/components/RealtimeContext';
import { AppShell } from '@/src/components/AppShell';
import { Navbar } from '@/src/components/Navbar';
import { Footer } from '@/src/components/Footer';
import { NeuralActivationLoader } from '@/src/components/NeuralActivationLoader';
import { WelcomeBackBanner } from '@/src/components/WelcomeBackBanner';
import { WelcomeExperience } from '@/src/pages/WelcomeExperience';
import { GamesPage } from '@/src/pages/GamesPage';
import { GameSlotPage } from '@/src/pages/GameSlotPage';
import { AboutPage } from '@/src/pages/AboutPage';
import { ContactPage } from '@/src/pages/ContactPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { FriendsPage } from '@/src/pages/FriendsPage';
import { GroupsPage } from '@/src/pages/GroupsPage';
import { RoomsPage } from '@/src/pages/RoomsPage';
import { ProfilePage } from '@/src/pages/ProfilePage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import { TermsPage } from '@/src/pages/TermsPage';
import { PrivacyPage } from '@/src/pages/PrivacyPage';

const PUBLIC_INFO_ROUTES = new Set(['/about', '/contact', '/terms', '/privacy']);

function AppRoutes() {
  const { path } = useRouter();
  const {
    firebaseUser,
    profile,
    profileError,
    isConfigured,
    missingEnvVars,
    configError,
    isReady,
    justAuthenticated,
    clearJustAuthenticated,
    refreshProfile,
    signOut,
  } = useAuth();

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06040C] px-5 py-12 text-[#F1EFFA]">
        <div
          className="glass-panel w-full max-w-lg rounded-3xl p-8"
          style={{ borderColor: 'rgba(155, 92, 246, 0.42)' }}
        >
          <h1 className="font-display text-2xl font-bold text-[#F1EFFA]">
            {configError ? 'Firebase Initialization Error' : 'Firebase Configuration Required'}
          </h1>
          {configError ? (
            <p className="mt-3 text-sm leading-relaxed text-[#B5B2CE]">{configError}</p>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-[#B5B2CE]">
                NEUROPLAY is configured to connect strictly to your Firebase project via environment
                variables (no fallback project is used). The following variable
                {missingEnvVars.length === 1 ? ' was' : 's were'} empty when this bundle was built:
              </p>
              <ul className="mt-4 space-y-2 rounded-2xl border border-[#6F71A1]/25 bg-[#0C071A]/70 p-4 font-mono text-xs text-[#27E6EC]">
                {missingEnvVars.map((envName) => (
                  <li key={envName}>{envName}</li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-[#A39FBD]">
                Vite bakes <code className="text-[#F1EFFA]">VITE_*</code> variables in at build
                time. After configuring them, trigger a fresh rebuild and deploy.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (!isReady) {
    return (
      <NeuralActivationLoader
        fullScreen
        message="ACTIVATING NEURAL NETWORK..."
      />
    );
  }

  const normalizedPath = path || '/';

  // Surface a recovery panel if Firebase Auth succeeded but Firestore profile sync failed
  if (firebaseUser && !profile && profileError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06040C] px-5 py-12 text-[#F1EFFA]">
        <div
          className="glass-panel w-full max-w-md rounded-3xl p-8 text-center"
          style={{ borderColor: 'rgba(155, 92, 246, 0.42)' }}
        >
          <h1 className="font-display text-2xl font-bold text-[#F1EFFA]">
            Profile Sync Required
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#B5B2CE]">
            {profileError}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => void refreshProfile().catch(() => {})}
              className="btn-neon-primary h-11 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="btn-neon-secondary h-11 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Unauthenticated experience: Welcome screen + Glass Shatter Login / Sign Up
  if (!profile) {
    if (PUBLIC_INFO_ROUTES.has(normalizedPath)) {
      const renderInfo = () => {
        if (normalizedPath === '/about') return <AboutPage />;
        if (normalizedPath === '/contact') return <ContactPage />;
        if (normalizedPath === '/terms') return <TermsPage />;
        return <PrivacyPage />;
      };
      return (
        <div className="flex min-h-screen flex-col bg-[#06040C] text-[#F1EFFA]">
          <Navbar />
          <main className="flex-1">{renderInfo()}</main>
          <Footer />
        </div>
      );
    }

    const initialMode =
      normalizedPath === '/login'
        ? 'login'
        : normalizedPath === '/signup'
          ? 'signup'
          : 'welcome';

    // All dashboard, games, friends, groups, rooms, profile, and settings routes require auth
    return <WelcomeExperience initialMode={initialMode} />;
  }

  const renderAuthenticatedPage = () => {
    if (normalizedPath === '/' || normalizedPath === '/dashboard' || normalizedPath === '/login' || normalizedPath === '/signup') {
      return <DashboardPage />;
    }
    if (normalizedPath === '/games') {
      return <GamesPage />;
    }
    if (normalizedPath.startsWith('/games/')) {
      const slug = normalizedPath.replace('/games/', '').split('/')[0];
      return <GameSlotPage slug={slug} />;
    }
    if (normalizedPath === '/friends') {
      return <FriendsPage />;
    }
    if (normalizedPath === '/groups') {
      return <GroupsPage />;
    }
    if (normalizedPath === '/rooms') {
      return <RoomsPage />;
    }
    if (normalizedPath === '/profile') {
      return <ProfilePage />;
    }
    if (normalizedPath === '/settings') {
      return <SettingsPage />;
    }
    if (normalizedPath === '/about') {
      return <AboutPage />;
    }
    if (normalizedPath === '/contact') {
      return <ContactPage />;
    }
    if (normalizedPath === '/terms') {
      return <TermsPage />;
    }
    if (normalizedPath === '/privacy') {
      return <PrivacyPage />;
    }
    return <DashboardPage />;
  };

  return (
    <>
      <AppShell>{renderAuthenticatedPage()}</AppShell>
      <AnimatePresence>
        {justAuthenticated && (
          <WelcomeBackBanner
            profile={profile}
            isNewAccount={justAuthenticated === 'signup'}
            onDone={clearJustAuthenticated}
          />
        )}
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <SoundProvider>
          <RouterProvider>
            <AuthProvider>
              <ToastProvider>
                <RealtimeProvider>
                  <AppRoutes />
                </RealtimeProvider>
              </ToastProvider>
            </AuthProvider>
          </RouterProvider>
        </SoundProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
