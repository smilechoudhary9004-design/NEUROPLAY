import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Check,
  DoorOpen,
  Gamepad2,
  Home,
  LogOut,
  Menu,
  Settings,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { db } from '@/src/lib/firebase';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationRecord,
} from '@/src/services/firestoreService';
import { useAuth } from '@/src/components/AuthContext';
import { useRealtime } from '@/src/components/RealtimeContext';
import { BrandMark } from '@/src/components/BrandMark';
import { AvatarBadge } from '@/src/components/AvatarBadge';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { Link, useRouter } from '@/src/components/Router';

const SIDEBAR_ITEMS = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'Games', path: '/games', icon: Gamepad2 },
  { label: 'Friends', path: '/friends', icon: UserPlus },
  { label: 'Groups', path: '/groups', icon: Users },
  { label: 'Rooms', path: '/rooms', icon: DoorOpen },
  { label: 'Profile', path: '/profile', icon: User },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { path, navigate } = useRouter();
  const { profile, signOut } = useAuth();
  const { connected, activeRoom } = useRealtime();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setAvatarMenuOpen(false);
  }, [path]);

  useEffect(() => {
    const uid = profile?.uid;
    if (!uid) return;
    const q = query(
      collection(db, 'notifications'),
      where('receiverId', '==', uid),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as NotificationRecord);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setNotifications(list);
      },
      (err) => {
        console.error('Notifications listener error:', err);
      }
    );
    return () => unsub();
  }, [profile?.uid]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const isActive = (itemPath: string) => {
    if (itemPath === '/') return path === '/' || path === '/dashboard';
    return path === itemPath || path.startsWith(`${itemPath}/`);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-[#06040C] text-[#F1EFFA]">
      {/* Sticky Desktop Sidebar */}
      <aside className="glass-nav sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-b-0 border-[#6F71A1]/20 px-4 py-5 lg:flex">
        <div>
          <Link to="/" className="block px-2">
            <BrandMark />
          </Link>

          <nav aria-label="Workspace navigation" className="mt-8 space-y-1.5">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all duration-150 ${
                    active
                      ? 'border border-[#27E6EC]/35 bg-gradient-to-r from-[#7C3AED]/30 to-[#1E536E]/35 text-[#F1EFFA] shadow-[0_0_20px_rgba(124,58,237,0.18)]'
                      : 'border border-transparent text-[#A39FBD] hover:bg-[#120C1F] hover:text-[#F1EFFA]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-[#27E6EC]' : 'text-[#6F71A1]'}`}
                  />
                  <span>{item.label}</span>
                  {item.path === '/rooms' && activeRoom && (
                    <span className="ml-auto font-mono text-[10px] text-[#27E6EC]">
                      {activeRoom.roomCode}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom sidebar links */}
        <div className="space-y-1 border-t border-[#6F71A1]/18 pt-4">
          <Link
            to="/settings"
            className={`flex h-10 items-center gap-3 rounded-xl px-3.5 text-xs font-medium transition-colors ${
              isActive('/settings')
                ? 'bg-[#19112B] text-[#27E6EC]'
                : 'text-[#9C97B5] hover:bg-[#120C1F] hover:text-[#F1EFFA]'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-xs font-medium text-[#9C97B5] transition-colors hover:bg-rose-500/12 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 px-3.5 pt-2 text-[11px] text-[#6F71A1]">
            <Link to="/about" className="hover:text-[#A39FBD]">About</Link>
            <Link to="/terms" className="hover:text-[#A39FBD]">Terms</Link>
            <Link to="/privacy" className="hover:text-[#A39FBD]">Privacy</Link>
            <Link to="/contact" className="hover:text-[#A39FBD]">Contact</Link>
          </div>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Utility Bar */}
        <header className="glass-nav sticky top-0 z-40 flex h-16 items-center justify-between gap-4 px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#6F71A1]/28 bg-[#120C1F] text-[#F1EFFA] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/" className="lg:hidden">
              <BrandMark />
            </Link>
            <div className="hidden items-center gap-2 text-xs text-[#A39FBD] lg:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-[#18A387]' : 'bg-amber-400'
                }`}
              />
              <span>{connected ? 'Multiplayer online' : 'Connecting realtime...'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {/* Notifications dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setAvatarMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#6F71A1]/28 bg-[#120C1F] text-[#D0CCE6] transition-colors hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9B5CF6] px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="glass-panel fixed inset-x-4 top-18 z-50 rounded-2xl p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-80">
                  <div className="flex items-center justify-between border-b border-[#6F71A1]/20 pb-2.5">
                    <h3 className="font-display text-sm font-semibold text-[#F1EFFA]">
                      Notifications
                    </h3>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-[#27E6EC]">
                        {unreadCount} unread
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            void markAllNotificationsRead(
                              notifications.filter((n) => !n.read).map((n) => n.notificationId)
                            )
                          }
                          className="text-[11px] font-medium text-[#5AA5CD] hover:text-[#27E6EC]"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#8E89A8]">
                      No notifications yet.
                    </p>
                  ) : (
                    <ul className="mt-2.5 max-h-72 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <li
                          key={n.notificationId}
                          className={`rounded-xl border p-3 text-xs ${
                            n.read
                              ? 'border-[#6F71A1]/18 bg-[#0B0714]/60 text-[#9C97B5]'
                              : 'border-[#9B5CF6]/45 bg-[#19112B]/80 text-[#F1EFFA]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (!n.read) void markNotificationRead(n.notificationId);
                                if (n.targetPath) navigate(n.targetPath);
                                setNotifOpen(false);
                              }}
                              className="text-left"
                            >
                              <p className="font-semibold text-[#F1EFFA]">{n.title}</p>
                              <p className="mt-0.5 leading-relaxed text-[#B5B2CE]">
                                {n.message}
                              </p>
                            </button>
                            <div className="flex shrink-0 flex-col gap-1">
                              {!n.read && (
                                <button
                                  type="button"
                                  title="Mark read"
                                  onClick={() => void markNotificationRead(n.notificationId)}
                                  className="rounded p-1 text-[#27E6EC] hover:bg-[#1E536E]/40"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="Delete"
                                onClick={() => void deleteNotification(n.notificationId)}
                                className="rounded p-1 text-[#8E89A8] hover:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Avatar menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl border border-[#6F71A1]/25 bg-[#120C1F]/80 py-1 pr-3 pl-1 transition-colors hover:border-[#27E6EC]/50"
              >
                <AvatarBadge
                  avatarId={profile?.avatarId}
                  size="sm"
                  onlineStatus={connected ? (activeRoom?.status === 'playing' ? 'in-game' : 'online') : 'offline'}
                  showStatus
                />
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#F1EFFA] sm:block">
                  {profile?.displayName || 'Player'}
                </span>
              </button>

              {avatarMenuOpen && (
                <div className="glass-panel absolute top-12 right-0 z-50 w-52 rounded-2xl p-2 shadow-2xl">
                  <div className="border-b border-[#6F71A1]/18 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[#F1EFFA]">
                      {profile?.displayName}
                    </p>
                    <p className="truncate text-[11px] text-[#8E89A8]">
                      @{profile?.username}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#D0CCE6] hover:bg-[#19112B] hover:text-[#27E6EC]"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Profile & Stats</span>
                  </Link>
                  <Link
                    to="/settings"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#D0CCE6] hover:bg-[#19112B] hover:text-[#27E6EC]"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span>Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-200 hover:bg-rose-500/15"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav className="glass-panel border-x-0 border-t-0 p-4 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex h-11 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium ${
                      active
                        ? 'bg-[#9B5CF6]/20 text-[#27E6EC]'
                        : 'bg-[#120C1F]/60 text-[#C8C4DE]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#6F71A1]/18 pt-3 text-xs">
              <Link to="/settings" className="text-[#A39FBD]">Settings</Link>
              <button type="button" onClick={handleLogout} className="text-rose-300">
                Logout
              </button>
            </div>
          </nav>
        )}

        {/* Active Page Content with smooth transition */}
        <main className="flex-1 pb-20 lg:pb-8">
          <motion.div
            key={path}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
