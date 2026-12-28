import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Edit3, Save, Trophy, X } from 'lucide-react';
import { AVATAR_PRESETS } from '@/src/config/avatars';
import { GAMES, getGameById } from '@/src/data/games';
import {
  loadUserGameStats,
  loadUserMatchHistory,
  updateProfileInfo,
  type GameStatRecord,
  type MatchHistoryRecord,
} from '@/src/services/firestoreService';
import { useAuth } from '@/src/components/AuthContext';
import { useTheme } from '@/src/components/ThemeContext';
import { useToast } from '@/src/components/ToastContext';
import { AvatarBadge } from '@/src/components/AvatarBadge';

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const { resolvedTheme } = useTheme();
  const { notify } = useToast();
  const isLight = resolvedTheme === 'light';

  const [stats, setStats] = useState<GameStatRecord[]>([]);
  const [history, setHistory] = useState<MatchHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarId, setAvatarId] = useState(profile?.avatarId ?? AVATAR_PRESETS[0].id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio);
    setAvatarId(profile.avatarId);

    setLoading(true);
    Promise.all([loadUserGameStats(profile.uid), loadUserMatchHistory(profile.uid)])
      .then(([s, h]) => {
        setStats(s);
        setHistory(h);
      })
      .catch((err) => {
        console.error('Failed to load profile stats:', err);
        notify('Could not load saved game statistics from Firestore.', 'error');
      })
      .finally(() => setLoading(false));
  }, [profile, notify]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await updateProfileInfo(profile.uid, { displayName, username, bio, avatarId });
      await refreshProfile();
      setEditing(false);
      notify('Profile updated!', 'success');
    } catch {
      notify('Failed to save profile changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const statByGame = useMemo(
    () => new Map(stats.map((s) => [s.gameId, s])),
    [stats]
  );

  const totalMatches = profile?.totalMatches ?? 0;
  const totalWins = profile?.totalWins ?? 0;
  const totalLosses = profile?.totalLosses ?? 0;
  const totalDraws = profile?.totalDraws ?? 0;
  const totalMulti = totalWins + totalLosses + totalDraws;
  const winRate = totalMulti > 0 ? Math.round((totalWins / totalMulti) * 100) : 0;

  const favouriteGame = useMemo(() => {
    if (stats.length === 0) return null;
    const sorted = [...stats].sort(
      (a, b) => b.soloPlayed + b.multiPlayed - (a.soloPlayed + a.multiPlayed)
    );
    return getGameById(sorted[0].gameId);
  }, [stats]);

  const chartData = GAMES.map((g) => {
    const s = statByGame.get(g.id);
    const totalPlayed = (s?.soloPlayed ?? 0) + (s?.multiPlayed ?? 0);
    return {
      name: g.shortTitle.split(' ')[0],
      bestScore: s?.bestScore ?? 0,
      avgScore: totalPlayed > 0 ? Math.round((s?.totalScore ?? 0) / totalPlayed) : 0,
    };
  });

  const achievements = [
    { id: 'first-game', title: 'First Spark', desc: 'Complete 1 match', earned: totalMatches >= 1 },
    { id: 'ten-games', title: 'Dedicated Mind', desc: 'Complete 10 matches', earned: totalMatches >= 10 },
    { id: 'first-win', title: 'Arena Victor', desc: 'Win a multiplayer match', earned: totalWins >= 1 },
    { id: 'points-500', title: 'Rising Tactician', desc: 'Earn 500+ total points', earned: (profile?.totalPoints ?? 0) >= 500 },
    { id: 'all-rounder', title: 'All-Rounder', desc: 'Play 3 different games', earned: stats.length >= 3 },
    { id: 'master-6', title: 'Polymath', desc: 'Play all 6 games', earned: stats.length >= 6 },
  ];

  const createdDate = profile?.createdAt?.toDate?.()?.toLocaleDateString?.() ?? 'Recently';

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Header Profile Card */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-5">
            <AvatarBadge avatarId={editing ? avatarId : profile?.avatarId} size="xl" onlineStatus="online" showStatus />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#F1EFFA] sm:text-3xl">
                {profile?.displayName}
              </h1>
              <p className="text-sm text-[#27E6EC]">@{profile?.username}</p>
              <p className="mt-1.5 max-w-lg text-sm text-[#A39FBD]">
                {profile?.bio || 'No bio added yet.'}
              </p>
              <p className="mt-2 text-xs text-[#8E89A8]">
                Joined {createdDate}
                {favouriteGame ? ` · Favourite: ${favouriteGame.title}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="btn-neon-secondary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-[#F1EFFA]"
          >
            {editing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4 text-[#27E6EC]" />}
            <span>{editing ? 'Cancel' : 'Edit Profile'}</span>
          </button>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-[#6F71A1]/18 pt-6">
            <div>
              <label className="block text-xs font-medium text-[#D0CCE6]">Choose Avatar</label>
              <div className="mt-2.5 flex flex-wrap gap-3">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAvatarId(preset.id)}
                    className={`rounded-xl p-1 border-2 transition-transform ${
                      avatarId === preset.id ? 'border-[#27E6EC] scale-105' : 'border-transparent'
                    }`}
                  >
                    <AvatarBadge avatarId={preset.id} size="md" />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#D0CCE6]">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#D0CCE6]">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#D0CCE6]">Bio</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={300}
                className="mt-1.5 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 py-2 text-sm text-[#F1EFFA]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-neon-primary inline-flex h-10 items-center gap-2 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA]"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Overall Stats */}
      <section className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Games', val: totalMatches, color: '#F1EFFA' },
          { label: 'Wins', val: totalWins, color: '#18A387' },
          { label: 'Losses', val: totalLosses, color: '#FDA4AF' },
          { label: 'Draws', val: totalDraws, color: '#5AA5CD' },
          { label: 'Total Points', val: profile?.totalPoints ?? 0, color: '#27E6EC' },
          { label: 'Win Rate', val: `${winRate}%`, color: '#9B5CF6' },
        ].map((item) => (
          <div key={item.label} className="glass-panel rounded-2xl p-4 text-center">
            <p className="text-[11px] text-[#8E89A8]">{item.label}</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums" style={{ color: item.color }}>
              {item.val}
            </p>
          </div>
        ))}
      </section>

      {/* Performance Graph + Achievements */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="glass-panel rounded-3xl p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
            Performance by Game
          </h2>
          <p className="text-xs text-[#8E89A8]">Best vs. average score from your real saved matches</p>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke={isLight ? '#4B466E' : '#8E89A8'} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={isLight ? '#4B466E' : '#8E89A8'} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isLight ? '#FFFFFF' : '#120C1F',
                    borderColor: isLight ? 'rgba(109,40,217,0.22)' : 'rgba(155,92,246,0.4)',
                    borderRadius: 12,
                    color: isLight ? '#141224' : '#F1EFFA',
                  }}
                />
                <Bar dataKey="bestScore" name="Best Score" fill={isLight ? '#0891B2' : '#27E6EC'} radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgScore" name="Avg Score" fill={isLight ? '#7C3AED' : '#9B5CF6'} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass-panel rounded-3xl p-6 lg:col-span-5">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#F1EFFA]">
            <Award className="h-5 w-5 text-[#27E6EC]" />
            <span>Achievements & Badges</span>
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            {achievements.map((a) => (
              <li
                key={a.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                  a.earned
                    ? 'border-[#18A387]/50 bg-[#18A387]/12 text-[#F1EFFA]'
                    : 'border-[#6F71A1]/18 bg-[#0B0714]/55 text-[#8E89A8]'
                }`}
              >
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-[11px] opacity-80">{a.desc}</p>
                </div>
                <Trophy className={`h-4 w-4 ${a.earned ? 'text-[#27E6EC]' : 'opacity-25'}`} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Game-wise Stats Table */}
      <section className="glass-panel mt-6 overflow-hidden rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
          Game-wise Statistics
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#6F71A1]/22 text-[#8E89A8]">
              <tr>
                <th className="py-3 font-medium">Game</th>
                <th className="py-3 text-right font-medium">Solo</th>
                <th className="py-3 text-right font-medium">Multi</th>
                <th className="py-3 text-right font-medium">W / L / D</th>
                <th className="py-3 text-right font-medium">Best Score</th>
                <th className="py-3 text-right font-medium">Avg Score</th>
                <th className="py-3 text-right font-medium">Best Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F71A1]/15 font-mono tabular-nums text-[#E2DFEE]">
              {GAMES.map((g) => {
                const s = statByGame.get(g.id);
                const total = (s?.soloPlayed ?? 0) + (s?.multiPlayed ?? 0);
                const avg = total > 0 ? Math.round((s?.totalScore ?? 0) / total) : 0;
                return (
                  <tr key={g.id} className="hover:bg-[#19112B]/45">
                    <td className="py-3 font-sans font-medium text-[#F1EFFA]">{g.title}</td>
                    <td className="py-3 text-right">{s?.soloPlayed ?? 0}</td>
                    <td className="py-3 text-right">{s?.multiPlayed ?? 0}</td>
                    <td className="py-3 text-right">
                      {s?.wins ?? 0} / {s?.losses ?? 0} / {s?.draws ?? 0}
                    </td>
                    <td className="py-3 text-right text-[#27E6EC]">{s?.bestScore ?? 0}</td>
                    <td className="py-3 text-right">{avg}</td>
                    <td className="py-3 text-right">
                      {s?.bestTimeSec ? `${s.bestTimeSec}s` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Match History */}
      <section className="glass-panel mt-6 rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
          Recent Match History
        </h2>
        {loading ? (
          <p className="py-8 text-center text-xs text-[#8E89A8]">Loading match history...</p>
        ) : history.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#8E89A8]">
            No matches recorded yet. Play any game to start building your history.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#6F71A1]/15">
            {history.map((m) => {
              const dateLabel = m.createdAt?.toDate?.()?.toLocaleDateString?.() ?? '';
              return (
                <li key={m.recordId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-medium text-[#F1EFFA]">{getGameById(m.gameId).title}</p>
                    <p className="text-[#8E89A8]">
                      {m.mode} · {m.difficulty} · {m.accuracy}% accuracy · {m.durationSec}s
                      {m.roomCode ? ` · Room ${m.roomCode}` : ''}
                      {dateLabel ? ` · ${dateLabel}` : ''}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="font-semibold text-[#27E6EC]">{m.score} pts</p>
                    <p className="capitalize text-[#8E89A8]">{m.outcome}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
