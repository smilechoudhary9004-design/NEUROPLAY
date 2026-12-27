/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RouterProvider, useRouter } from '@/src/components/Router';
import { AuthProvider, useAuth } from '@/src/components/AuthContext';
import { ThemeProvider } from '@/src/components/ThemeContext';
import { ToastProvider } from '@/src/components/ToastContext';
import { RealtimeProvider } from '@/src/components/RealtimeContext';
import { AppShell } from '@/src/components/AppShell';
import { Navbar } from '@/src/components/Navbar';
import { Footer } from '@/src/components/Footer';
import { HomePage } from '@/src/pages/HomePage';
import { GamesPage } from '@/src/pages/GamesPage';
import { GameSlotPage } from '@/src/pages/GameSlotPage';
import { AboutPage } from '@/src/pages/AboutPage';
import { ContactPage } from '@/src/pages/ContactPage';
import { LoginPage } from '@/src/pages/LoginPage';
import { SignUpPage } from '@/src/pages/SignUpPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { FriendsPage } from '@/src/pages/FriendsPage';
import { GroupsPage } from '@/src/pages/GroupsPage';
import { RoomsPage } from '@/src/pages/RoomsPage';
import { ProfilePage } from '@/src/pages/ProfilePage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import { TermsPage } from '@/src/pages/TermsPage';
import { PrivacyPage } from '@/src/pages/PrivacyPage';

const PROTECTED_ROUTES = new Set([
  '/dashboard',
  '/friends',
  '/groups',
  '/rooms',
  '/profile',
  '/settings',
]);

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#06040C] text-[#F1EFFA]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#9B5CF6]/30 border-t-[#27E6EC]" />
        <p className="font-display text-sm tracking-wide text-[#A39FBD]">
          Loading NEUROPLAY…
        </p>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { path } = useRouter();
  const { profile, isReady } = useAuth();

  if (!isReady) {
    return <LoadingScreen />;
  }

  const normalizedPath = path || '/';
  const isProtected = PROTECTED_ROUTES.has(normalizedPath);

  if (isProtected && !profile) {
    return (
      <div className="flex min-h-screen flex-col bg-[#06040C] text-[#F1EFFA]">
        <Navbar />
        <main className="flex-1">
          <LoginPage />
        </main>
        <Footer />
      </div>
    );
  }

  const renderPage = () => {
    if (normalizedPath === '/') {
      return profile ? <DashboardPage /> : <HomePage />;
    }
    if (normalizedPath === '/dashboard') {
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
    if (normalizedPath === '/login') {
      return profile ? <DashboardPage /> : <LoginPage />;
    }
    if (normalizedPath === '/signup') {
      return profile ? <DashboardPage /> : <SignUpPage />;
    }
    if (normalizedPath === '/terms') {
      return <TermsPage />;
    }
    if (normalizedPath === '/privacy') {
      return <PrivacyPage />;
    }
    return profile ? <DashboardPage /> : <HomePage />;
  };

  if (profile) {
    return <AppShell>{renderPage()}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#06040C] text-[#F1EFFA]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <AuthProvider>
          <ToastProvider>
            <RealtimeProvider>
              <AppRoutes />
            </RealtimeProvider>
          </ToastProvider>
        </AuthProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
