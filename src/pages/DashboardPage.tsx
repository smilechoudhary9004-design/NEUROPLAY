import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowRight,
  Bell,
  Clock,
  DoorOpen,
  Gamepad2,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { db } from '@/src/lib/firebase';
import { GAMES, getGameById } from '@/src/data/games';
import {
  fetchPublicProfilesByIds,
  loadUserGameStats,
  loadUserMatchHistory,
  type FriendshipRecord,
  type GameStatRecord,
  type MatchHistoryRecord,
  type NotificationRecord,
  type PublicProfile,
} from '@/src/services/firestoreService';
import { useAuth } from '@/src/components/AuthContext';
import { useRealtime } from '@/src/components/RealtimeContext';
import { GameCard } from '@/src/components/GameCard';
import { AvatarBadge } from '@/src/components/AvatarBadge';
import { Link } from '@/src/components/Router';

function getDailyChallenge() {
  const dayKey = Math.floor(Date.now() / 86_400_000);
  const game = GAMES[dayKey % GAMES.length];
  const tiers = ['easy', 'medium', 'hard'] as const;
  const difficulty = tiers[dayKey % tiers.length];
  return { game, difficulty };
}

export function DashboardPage() {
  const { profile, firebaseUser, resendVerification } = useAuth();
  const { onlineUsers } = useRealtime();

  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [recentMatches, setRecentMatches] = useState<MatchHistoryRecord[]>([]);
  const [gameStats, setGameStats] = useState<GameStatRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    const uid = profile?.uid;
    if (!uid) return;

    void loadUserMatchHistory(uid)
      .then((items) => setRecentMatches(items.slice(0, 6)))
      .catch((err) => console.error('Failed to load recent match history:', err));
    void loadUserGameStats(uid)
      .then(setGameStats)
      .catch((err) => console.error('Failed to load game stats:', err));

    const friendQuery = query(
      collection(db, 'friendships'),
      where('userIds', 'array-contains', uid),
      limit(30)
    );
    const unsubFriends = onSnapshot(
      friendQuery,
      async (snap) => {
        const otherIds = snap.docs
          .map((d) => d.data() as FriendshipRecord)
          .map((f) => f.userIds.find((id) => id !== uid))
          .filter((id): id is string => Boolean(id));
        const profiles = await fetchPublicProfilesByIds(otherIds).catch(() => []);
        setFriends(profiles);
      },
      (err) => console.error('Failed to subscribe friendships:', err)
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('receiverId', '==', uid),
      limit(5)
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as NotificationRecord);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setNotifications(list);
      },
      (err) => console.error('Failed to subscribe notifications:', err)
    );

    return () => {
      unsubFriends();
      unsubNotifs();
    };
  }, [profile?.uid, profile?.totalMatches, profile?.totalPoints]);

  const liveStatusMap = new Map(onlineUsers.map((u) => [u.uid, u.status]));
  const onlineFriends = friends.filter((f) => liveStatusMap.has(f.uid));

  const favouriteStat = [...gameStats].sort(
    (a, b) => b.soloPlayed + b.multiPlayed - (a.soloPlayed + a.multiPlayed)
  )[0];
  const favouriteGame = favouriteStat ? getGameById(favouriteStat.gameId) : null;
  const topPersonalBest = gameStats.reduce((max, s) => Math.max(max, s.bestScore ?? 0), 0);
  const daily = getDailyChallenge();

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
      {/* Verification banner if email user is unverified */}
      {firebaseUser && !firebaseUser.emailVerified && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <span>Please verify your email address ({firebaseUser.email}) to secure your account.</span>
          <button
            type="button"
            onClick={() => void resendVerification()}
            className="font-semibold text-[#27E6EC] hover:underline"
          >
            Resend email
          </button>
        </div>
      )}

      {/* A. Welcome Section */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 h-60 w-96 rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(155, 92, 246, 0.65), rgba(39, 230, 236, 0.25), transparent 70%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium text-[#27E6EC]">
              NEUROPLAY Command Center
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#F1EFFA] sm:text-4xl">
              Welcome back, {profile?.username || 'Player'}!
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#B5B2CE]">
              Sharpen your mind solo or rally friends into a live room for real-time competition.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/games"
              className="btn-neon-primary inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
            >
              <Gamepad2 className="h-4 w-4" />
              <span>Quick Play</span>
            </Link>
            <Link
              to="/rooms"
              className="btn-neon-secondary inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#F1EFFA]"
            >
              <DoorOpen className="h-4 w-4 text-[#27E6EC]" />
              <span>Join Room</span>
            </Link>
          </div>
        </div>
      </section>

      {/* B. Quick Actions */}
      <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Play Now', desc: 'Launch any of 6 games', to: '/games', icon: Gamepad2, color: '#27E6EC' },
          { label: 'Find Friends', desc: 'Search & add players', to: '/friends', icon: UserPlus, color: '#9B5CF6' },
          { label: 'Create Group', desc: 'Build a community', to: '/groups', icon: Users, color: '#18A387' },
          { label: 'Create Room', desc: 'Start live multiplayer', to: '/rooms', icon: DoorOpen, color: '#5AA5CD' },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className="glass-panel-subtle group flex flex-col rounded-2xl p-5 transition-all hover:border-[#27E6EC]/45"
            >
              <Icon className="h-5 w-5" style={{ color: action.color }} />
              <h2 className="mt-3 font-display text-base font-semibold text-[#F1EFFA]">
                {action.label}
              </h2>
              <p className="mt-0.5 text-xs text-[#8E89A8]">{action.desc}</p>
            </Link>
          );
        })}
      </section>

      {/* Daily Challenge Strip */}
      <section className="glass-panel-subtle mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-[#9B5CF6]/35 px-6 py-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#27E6EC]">
            Today&apos;s Daily Challenge
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold text-[#F1EFFA]">
            {daily.game.title}{' '}
            <span className="text-sm font-normal capitalize text-[#A39FBD]">
              ({daily.difficulty} tier)
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-[#8E89A8]">{daily.game.description}</p>
        </div>
        <Link
          to={`/games/${daily.game.slug}`}
          className="btn-neon-primary inline-flex h-10 items-center gap-2 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA] shrink-0"
        >
          <span>Play Challenge</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* F. Your Statistics */}
      <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-[#8E89A8]">Total Matches</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1EFFA]">
            {profile?.totalMatches ?? 0}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-[#8E89A8]">Wins</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#18A387]">
            {profile?.totalWins ?? 0}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-[#8E89A8]">Losses</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-rose-300">
            {profile?.totalLosses ?? 0}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-[#8E89A8]">Total Points</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#27E6EC]">
            {profile?.totalPoints ?? 0}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-[#8E89A8]">Personal Best</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#9B5CF6]">
            {topPersonalBest}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-[#8E89A8]">Favourite Game</span>
          <p className="mt-1.5 truncate font-display text-sm font-semibold text-[#F1EFFA]">
            {favouriteGame ? favouriteGame.shortTitle : 'None yet'}
          </p>
        </div>
      </section>

      {/* Mid 2-column widgets */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Activity */}
        <section className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#6F71A1]/18 pb-3.5">
            <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
              Recent Activity
            </h2>
            <Link to="/profile" className="text-xs font-medium text-[#27E6EC] hover:underline">
              Full stats
            </Link>
          </div>

          {recentMatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Clock className="h-8 w-8 text-[#6F71A1]" />
              <p className="mt-3 text-sm font-medium text-[#E2DFEE]">No matches played yet</p>
              <p className="mt-1 text-xs text-[#8E89A8]">
                Complete a single-player or multiplayer game to see your history here.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[#6F71A1]/15">
              {recentMatches.map((m) => {
                const game = getGameById(m.gameId);
                return (
                  <li key={m.recordId} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#F1EFFA]">{game.title}</p>
                      <p className="text-xs text-[#8E89A8]">
                        {m.mode === 'multiplayer' ? 'Multiplayer' : 'Solo'} · {m.difficulty} · {m.accuracy}% acc
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold tabular-nums text-[#27E6EC]">
                        {m.score} pts
                      </p>
                      <p className="text-[11px] capitalize text-[#8E89A8]">{m.outcome}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right column: Friends Online + Notifications Preview */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#6F71A1]/18 pb-3.5">
              <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
                Friends Online ({onlineFriends.length})
              </h2>
              <Link to="/friends" className="text-xs font-medium text-[#27E6EC] hover:underline">
                Manage
              </Link>
            </div>
            {onlineFriends.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#8E89A8]">
                No friends are online right now. Add players from the Friends page!
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {onlineFriends.slice(0, 4).map((f) => (
                  <li key={f.uid} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AvatarBadge
                        avatarId={f.avatarId}
                        size="sm"
                        onlineStatus={liveStatusMap.get(f.uid) || 'online'}
                        showStatus
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F1EFFA]">{f.displayName}</p>
                        <p className="truncate text-xs text-[#8E89A8]">@{f.username}</p>
                      </div>
                    </div>
                    <Link
                      to="/rooms"
                      className="rounded-lg border border-[#27E6EC]/35 px-2.5 py-1 text-xs font-medium text-[#27E6EC] hover:bg-[#1E536E]/40"
                    >
                      Invite
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#6F71A1]/18 pb-3.5">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#F1EFFA]">
                <Bell className="h-4 w-4 text-[#9B5CF6]" />
                <span>Notifications</span>
              </h2>
            </div>
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#8E89A8]">
                You are all caught up.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {notifications.slice(0, 3).map((n) => (
                  <li key={n.notificationId} className="rounded-xl bg-[#0B0714]/70 px-3 py-2.5 text-xs">
                    <p className="font-semibold text-[#F1EFFA]">{n.title}</p>
                    <p className="mt-0.5 text-[#A39FBD]">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* C. Featured Games */}
      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-[#F1EFFA]">
            <Trophy className="h-5 w-5 text-[#27E6EC]" />
            <span>Featured Games</span>
          </h2>
          <Link to="/games" className="inline-flex items-center gap-1 text-xs font-medium text-[#27E6EC] hover:underline">
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </div>
  );
}
