import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Ban, Check, Search, Trash2, UserPlus, X } from 'lucide-react';
import { db } from '@/src/lib/firebase';
import {
  cancelFriendRequest,
  createNotification,
  fetchPublicProfilesByIds,
  removeFriend,
  respondFriendRequest,
  searchUsersByUsername,
  sendFriendRequest,
  toggleBlockUser,
  type FriendRequestRecord,
  type FriendshipRecord,
  type PublicProfile,
} from '@/src/services/firestoreService';
import { useAuth } from '@/src/components/AuthContext';
import { useRealtime } from '@/src/components/RealtimeContext';
import { useToast } from '@/src/components/ToastContext';
import { AvatarBadge } from '@/src/components/AvatarBadge';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { useRouter } from '@/src/components/Router';

export function FriendsPage() {
  const { profile, privateAccount, refreshProfile } = useAuth();
  const { onlineUsers, activeRoom } = useRealtime();
  const { notify } = useToast();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<'friends' | 'requests' | 'find'>('friends');
  const [searchText, setSearchText] = useState('');
  const [friendFilter, setFriendFilter] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [searching, setSearching] = useState(false);

  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [received, setReceived] = useState<FriendRequestRecord[]>([]);
  const [sent, setSent] = useState<FriendRequestRecord[]>([]);
  const [removeTarget, setRemoveTarget] = useState<PublicProfile | null>(null);

  const liveStatusMap = new Map(onlineUsers.map((u) => [u.uid, u.status]));
  const blockedIds = new Set(privateAccount?.blockedUserIds ?? []);

  useEffect(() => {
    const uid = profile?.uid;
    if (!uid) return;

    const friendQ = query(
      collection(db, 'friendships'),
      where('userIds', 'array-contains', uid),
      limit(50)
    );
    const unsubFriends = onSnapshot(friendQ, async (snap) => {
      const otherIds = snap.docs
        .map((d) => d.data() as FriendshipRecord)
        .map((f) => f.userIds.find((id) => id !== uid))
        .filter((id): id is string => Boolean(id));
      setFriends(await fetchPublicProfilesByIds(otherIds));
    });

    const recvQ = query(
      collection(db, 'friendRequests'),
      where('receiverId', '==', uid),
      limit(40)
    );
    const unsubRecv = onSnapshot(recvQ, (snap) => {
      setReceived(
        snap.docs
          .map((d) => d.data() as FriendRequestRecord)
          .filter((r) => r.status === 'pending')
      );
    });

    const sentQ = query(
      collection(db, 'friendRequests'),
      where('senderId', '==', uid),
      limit(40)
    );
    const unsubSent = onSnapshot(sentQ, (snap) => {
      setSent(
        snap.docs
          .map((d) => d.data() as FriendRequestRecord)
          .filter((r) => r.status === 'pending')
      );
    });

    return () => {
      unsubFriends();
      unsubRecv();
      unsubSent();
    };
  }, [profile?.uid]);

  const handleSearch = async () => {
    if (!profile) return;
    setSearching(true);
    try {
      const found = await searchUsersByUsername(searchText, profile.uid);
      setSearchResults(found.filter((u) => !blockedIds.has(u.uid)));
    } catch {
      notify('Unable to search users right now.', 'error');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (tab === 'find' && profile) {
      void handleSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, profile?.uid]);

  const handleAddFriend = async (target: PublicProfile) => {
    if (!profile) return;
    try {
      await sendFriendRequest(profile, target);
      notify(`Friend request sent to @${target.username}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send request.', 'error');
    }
  };

  const handleInviteToRoom = async (friend: PublicProfile) => {
    if (!profile) return;
    if (activeRoom) {
      await createNotification({
        receiverId: friend.uid,
        senderId: profile.uid,
        type: 'room_invite',
        title: 'Room Invitation',
        message: `${profile.displayName} invited you to join room "${activeRoom.name}" (Code: ${activeRoom.roomCode}).`,
        targetPath: '/rooms',
      });
      notify(`Invited @${friend.username} to room ${activeRoom.roomCode}.`, 'success');
    } else {
      navigate('/rooms');
      notify('Create or join a room first to invite friends.', 'info');
    }
  };

  const filteredFriends = friends.filter((f) => {
    if (!friendFilter.trim()) return true;
    const n = friendFilter.toLowerCase();
    return f.displayName.toLowerCase().includes(n) || f.usernameLower.includes(n);
  });

  const friendIdSet = new Set(friends.map((f) => f.uid));
  const pendingSentIds = new Set(sent.map((r) => r.receiverId));

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#27E6EC]">Social Network</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F1EFFA] sm:text-4xl">
            Friends
          </h1>
          <p className="mt-1.5 text-sm text-[#A39FBD]">
            Search players, manage friend requests, and invite online friends into rooms.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#6F71A1]/24 bg-[#120C1F]/70 p-1">
          {[
            { id: 'friends', label: `Friends (${friends.length})` },
            { id: 'requests', label: `Requests (${received.length})` },
            { id: 'find', label: 'Find Friends' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as any)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-[#7C3AED]/70 text-[#F1EFFA]'
                  : 'text-[#A39FBD] hover:text-[#F1EFFA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* FRIENDS LIST */}
      {tab === 'friends' && (
        <section className="glass-panel mt-7 rounded-3xl p-6">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E89A8]" />
            <input
              type="search"
              value={friendFilter}
              onChange={(e) => setFriendFilter(e.target.value)}
              placeholder="Filter your friends..."
              className="h-10 w-full rounded-xl border border-[#6F71A1]/28 bg-[#0B0714]/80 pr-4 pl-10 text-sm text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
            />
          </div>

          {filteredFriends.length === 0 ? (
            <div className="py-14 text-center">
              <UserPlus className="mx-auto h-9 w-9 text-[#6F71A1]" />
              <p className="mt-3 font-display text-lg font-semibold text-[#F1EFFA]">
                No friends yet
              </p>
              <p className="mt-1 text-xs text-[#8E89A8]">
                Switch to &ldquo;Find Friends&rdquo; to search players by username.
              </p>
              <button
                type="button"
                onClick={() => setTab('find')}
                className="btn-neon-primary mt-5 h-10 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA]"
              >
                Find Friends
              </button>
            </div>
          ) : (
            <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredFriends.map((friend) => {
                const status = liveStatusMap.get(friend.uid) ?? 'offline';
                return (
                  <li
                    key={friend.uid}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarBadge avatarId={friend.avatarId} size="md" onlineStatus={status} showStatus />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-[#F1EFFA]">
                          {friend.displayName}
                        </p>
                        <p className="truncate text-xs text-[#8E89A8]">
                          @{friend.username} · {status === 'in-game' ? 'In game' : status === 'online' ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleInviteToRoom(friend)}
                        className="rounded-lg border border-[#27E6EC]/40 bg-[#1A334A]/40 px-3 py-1.5 text-xs font-medium text-[#27E6EC] hover:bg-[#1E536E]/60"
                      >
                        Invite to Room
                      </button>
                      <button
                        type="button"
                        title="Remove friend"
                        onClick={() => setRemoveTarget(friend)}
                        className="rounded-lg border border-[#6F71A1]/25 p-1.5 text-[#8E89A8] hover:border-rose-400/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Block user"
                        onClick={async () => {
                          if (!profile) return;
                          await toggleBlockUser(profile.uid, friend.uid, true);
                          await refreshProfile();
                          notify(`Blocked @${friend.username}.`, 'info');
                        }}
                        className="rounded-lg border border-[#6F71A1]/25 p-1.5 text-[#8E89A8] hover:border-amber-400/50 hover:text-amber-200"
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* REQUESTS */}
      {tab === 'requests' && (
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="glass-panel rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
              Received Requests ({received.length})
            </h2>
            {received.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#8E89A8]">No pending received requests.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {received.map((req) => (
                  <li key={req.requestId} className="flex items-center justify-between gap-3 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarBadge avatarId={req.senderAvatar} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F1EFFA]">{req.senderName}</p>
                        <p className="truncate text-xs text-[#8E89A8]">@{req.senderUsername}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!profile) return;
                          await respondFriendRequest(req, 'accepted', profile);
                          notify(`You are now friends with @${req.senderUsername}!`, 'success');
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#18A387] px-3 text-xs font-semibold text-white hover:brightness-110"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!profile) return;
                          await respondFriendRequest(req, 'rejected', profile);
                          notify('Request declined.', 'info');
                        }}
                        className="inline-flex h-8 items-center rounded-lg border border-[#6F71A1]/30 px-2.5 text-xs text-[#A39FBD] hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="glass-panel rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
              Sent Requests ({sent.length})
            </h2>
            {sent.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#8E89A8]">No pending sent requests.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {sent.map((req) => (
                  <li key={req.requestId} className="flex items-center justify-between gap-3 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarBadge avatarId={req.receiverAvatar} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F1EFFA]">{req.receiverName}</p>
                        <p className="truncate text-xs text-[#8E89A8]">@{req.receiverUsername}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await cancelFriendRequest(req.requestId);
                        notify('Friend request cancelled.', 'info');
                      }}
                      className="rounded-lg border border-[#6F71A1]/30 px-3 py-1.5 text-xs text-[#A39FBD] hover:border-rose-400/50 hover:text-rose-300"
                    >
                      Cancel
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* FIND FRIENDS */}
      {tab === 'find' && (
        <section className="glass-panel mt-7 rounded-3xl p-6">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E89A8]" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleSearch()}
                placeholder="Search by username or display name..."
                className="h-11 w-full rounded-xl border border-[#6F71A1]/30 bg-[#0B0714]/85 pr-4 pl-10 text-sm text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSearch()}
              disabled={searching}
              className="btn-neon-primary h-11 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {searchResults.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#8E89A8]">
              {searching ? 'Searching players...' : 'No other registered players found yet. Invite classmates to sign up!'}
            </p>
          ) : (
            <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {searchResults.map((user) => {
                const isFriend = friendIdSet.has(user.uid);
                const isPending = pendingSentIds.has(user.uid);
                return (
                  <li
                    key={user.uid}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarBadge
                        avatarId={user.avatarId}
                        size="md"
                        onlineStatus={liveStatusMap.get(user.uid) ?? 'offline'}
                        showStatus
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F1EFFA]">{user.displayName}</p>
                        <p className="truncate text-xs text-[#8E89A8]">
                          @{user.username} · {user.totalPoints} pts
                        </p>
                      </div>
                    </div>

                    {isFriend ? (
                      <span className="text-xs font-medium text-[#18A387]">Friends</span>
                    ) : isPending ? (
                      <span className="text-xs text-[#5AA5CD]">Pending</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleAddFriend(user)}
                        className="btn-neon-secondary inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-[#F1EFFA]"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[#27E6EC]" />
                        <span>Add</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove friend?"
        description={
          removeTarget
            ? `Are you sure you want to remove ${removeTarget.displayName} (@${removeTarget.username}) from your friends list?`
            : ''
        }
        confirmLabel="Remove"
        destructive
        onCancel={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (profile && removeTarget) {
            await removeFriend(profile.uid, removeTarget.uid);
            notify(`Removed @${removeTarget.username}.`, 'info');
          }
          setRemoveTarget(null);
        }}
      />
    </div>
  );
}
