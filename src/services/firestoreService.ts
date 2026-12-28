import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import type { DifficultyLevel, GameId, GameMode } from '@/src/games/types';
import { AVATAR_PRESETS } from '@/src/config/avatars';

export interface UserPrivate {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  avatarId: string;
  bio: string;
  blockedUserIds: string[];
  createdAt: any;
  updatedAt: any;
}

export interface PublicProfile {
  uid: string;
  username: string;
  usernameLower: string;
  displayName: string;
  avatarId: string;
  bio: string;
  onlineStatus: 'online' | 'offline' | 'in-game';
  totalMatches: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  totalPoints: number;
  createdAt: any;
  updatedAt: any;
}

export interface FriendRequestRecord {
  requestId: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string;
  receiverId: string;
  receiverName: string;
  receiverUsername: string;
  receiverAvatar: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: any;
  updatedAt: any;
}

export interface FriendshipRecord {
  friendshipId: string;
  userIds: string[];
  createdAt: any;
}

export interface GroupRecord {
  groupId: string;
  groupName: string;
  description: string;
  accentColor: string;
  ownerId: string;
  memberIds: string[];
  adminIds: string[];
  createdAt: any;
  updatedAt: any;
}

export interface GroupInvitationRecord {
  inviteId: string;
  groupId: string;
  groupName: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: any;
  updatedAt: any;
}

export interface GameStatRecord {
  statId: string;
  uid: string;
  gameId: GameId;
  soloPlayed: number;
  multiPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  totalScore: number;
  bestScore: number;
  bestTimeSec: number;
  updatedAt: any;
}

export interface MatchHistoryRecord {
  recordId: string;
  uid: string;
  gameId: GameId;
  mode: GameMode;
  difficulty: DifficultyLevel;
  score: number;
  accuracy: number;
  durationSec: number;
  outcome: 'completed' | 'win' | 'loss' | 'draw';
  roomCode: string;
  createdAt: any;
}

export interface NotificationRecord {
  notificationId: string;
  receiverId: string;
  senderId: string;
  type:
    | 'friend_request'
    | 'friend_accepted'
    | 'group_invite'
    | 'room_invite'
    | 'game_invite'
    | 'group_activity'
    | 'match_result';
  title: string;
  message: string;
  targetPath: string;
  read: boolean;
  createdAt: any;
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24);
  if (cleaned.length >= 3) return cleaned;
  return `player_${Math.random().toString(36).slice(2, 7)}`;
}

export function friendshipDocId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

function isTransientFirestoreError(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (code === 'permission-denied' || code === 'not-found') return false;
  return code === 'unavailable' || msg.includes('client is offline');
}

async function withFirestoreRetry<T>(fn: () => Promise<T>, delayMs = 700): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (!isTransientFirestoreError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return fn();
  }
}

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  preferredUsername?: string;
}): Promise<{ privateData: UserPrivate; publicData: PublicProfile }> {
  const userRef = doc(db, 'users', params.uid);
  const pubRef = doc(db, 'publicProfiles', params.uid);

  try {
    const [privSnap, pubSnap] = await withFirestoreRetry(() =>
      Promise.all([getDoc(userRef), getDoc(pubRef)])
    );
    if (privSnap.exists() && pubSnap.exists()) {
      return {
        privateData: privSnap.data() as UserPrivate,
        publicData: pubSnap.data() as PublicProfile,
      };
    }

    const baseName =
      params.preferredUsername ||
      params.email.split('@')[0] ||
      params.displayName.replace(/\s+/g, '');
    const username = sanitizeUsername(baseName);
    const displayName = (params.displayName || username).trim().slice(0, 80);
    const avatarId = AVATAR_PRESETS[0].id;

    const privatePayload: UserPrivate = {
      uid: params.uid,
      email: params.email.slice(0, 200),
      username,
      displayName,
      avatarId,
      bio: '',
      blockedUserIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const publicPayload: PublicProfile = {
      uid: params.uid,
      username,
      usernameLower: username.toLowerCase(),
      displayName,
      avatarId,
      bio: '',
      onlineStatus: 'online',
      totalMatches: 0,
      totalWins: 0,
      totalLosses: 0,
      totalDraws: 0,
      totalPoints: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (!privSnap.exists()) {
      await setDoc(userRef, privatePayload);
    }
    if (!pubSnap.exists()) {
      await setDoc(pubRef, publicPayload);
    }

    const [finalPriv, finalPub] = await withFirestoreRetry(() =>
      Promise.all([getDoc(userRef), getDoc(pubRef)])
    );
    return {
      privateData: finalPriv.data() as UserPrivate,
      publicData: finalPub.data() as PublicProfile,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function isUsernameAvailable(
  username: string,
  excludeUid?: string
): Promise<boolean> {
  const lower = sanitizeUsername(username).toLowerCase();
  const q = query(
    collection(db, 'publicProfiles'),
    where('usernameLower', '==', lower),
    limit(2)
  );
  const snap = await getDocs(q);
  if (snap.empty) return true;
  if (excludeUid) {
    return snap.docs.every((d) => d.id === excludeUid);
  }
  return false;
}

export async function updateProfileInfo(
  uid: string,
  updates: { displayName: string; username: string; avatarId: string; bio: string }
): Promise<void> {
  const safeUsername = sanitizeUsername(updates.username);
  const safeName = updates.displayName.trim().slice(0, 80) || safeUsername;
  const safeBio = updates.bio.trim().slice(0, 300);

  const available = await isUsernameAvailable(safeUsername, uid);
  if (!available) {
    throw new Error('That username is already taken. Please choose another username.');
  }

  try {
    await Promise.all([
      updateDoc(doc(db, 'users', uid), {
        displayName: safeName,
        username: safeUsername,
        avatarId: updates.avatarId,
        bio: safeBio,
        updatedAt: serverTimestamp(),
      }),
      updateDoc(doc(db, 'publicProfiles', uid), {
        displayName: safeName,
        username: safeUsername,
        usernameLower: safeUsername.toLowerCase(),
        avatarId: updates.avatarId,
        bio: safeBio,
        updatedAt: serverTimestamp(),
      }),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${uid}`);
  }
}

export async function setOnlineStatus(
  uid: string,
  status: 'online' | 'offline' | 'in-game'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      onlineStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal presence update
  }
}

export async function fetchPublicProfilesByIds(uids: string[]): Promise<PublicProfile[]> {
  if (uids.length === 0) return [];
  const results: PublicProfile[] = [];
  for (const id of uids.slice(0, 40)) {
    try {
      const snap = await getDoc(doc(db, 'publicProfiles', id));
      if (snap.exists()) results.push(snap.data() as PublicProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `publicProfiles/${id}`);
    }
  }
  return results;
}

export async function searchUsersByUsername(
  searchText: string,
  currentUid: string
): Promise<PublicProfile[]> {
  const needle = searchText.trim().toLowerCase();
  try {
    const q = query(collection(db, 'publicProfiles'), limit(40));
    const snap = await getDocs(q);
    const profiles = snap.docs
      .map((d) => d.data() as PublicProfile)
      .filter((profile) => profile.uid !== currentUid);

    if (!needle) return profiles;
    return profiles.filter(
      (profile) =>
        profile.usernameLower.includes(needle) ||
        profile.displayName.toLowerCase().includes(needle)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function createNotification(params: {
  receiverId: string;
  senderId: string;
  type: NotificationRecord['type'];
  title: string;
  message: string;
  targetPath?: string;
}): Promise<void> {
  const notificationId = makeSafeId('notif');
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      receiverId: params.receiverId,
      senderId: params.senderId,
      type: params.type,
      title: params.title.slice(0, 100),
      message: params.message.slice(0, 280),
      targetPath: (params.targetPath || '').slice(0, 120),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notificationId}`);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(notificationIds: string[]): Promise<void> {
  await Promise.all(
    notificationIds.map((id) =>
      updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {})
    )
  );
}

export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${notificationId}`);
  }
}

export async function sendFriendRequest(
  sender: PublicProfile,
  receiver: PublicProfile
): Promise<void> {
  if (sender.uid === receiver.uid) {
    throw new Error('You cannot send a friend request to yourself.');
  }
  const fId = friendshipDocId(sender.uid, receiver.uid);
  const friendSnap = await getDoc(doc(db, 'friendships', fId));
  if (friendSnap.exists()) {
    throw new Error('You are already friends with this player.');
  }

  const reqQuery = query(
    collection(db, 'friendRequests'),
    where('senderId', '==', sender.uid),
    limit(50)
  );
  const existingSnap = await getDocs(reqQuery);
  const duplicate = existingSnap.docs.some((d) => {
    const data = d.data() as FriendRequestRecord;
    return data.receiverId === receiver.uid && data.status === 'pending';
  });
  if (duplicate) {
    throw new Error('Friend request already sent.');
  }

  const requestId = makeSafeId('fr');
  try {
    await setDoc(doc(db, 'friendRequests', requestId), {
      requestId,
      senderId: sender.uid,
      senderName: sender.displayName,
      senderUsername: sender.username,
      senderAvatar: sender.avatarId,
      receiverId: receiver.uid,
      receiverName: receiver.displayName,
      receiverUsername: receiver.username,
      receiverAvatar: receiver.avatarId,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      receiverId: receiver.uid,
      senderId: sender.uid,
      type: 'friend_request',
      title: 'New Friend Request',
      message: `${sender.displayName} (@${sender.username}) sent you a friend request.`,
      targetPath: '/friends',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `friendRequests/${requestId}`);
  }
}

export async function respondFriendRequest(
  request: FriendRequestRecord,
  action: 'accepted' | 'rejected',
  responder: PublicProfile
): Promise<void> {
  try {
    await updateDoc(doc(db, 'friendRequests', request.requestId), {
      status: action,
      updatedAt: serverTimestamp(),
    });
    if (action === 'accepted') {
      const fId = friendshipDocId(request.senderId, request.receiverId);
      await setDoc(doc(db, 'friendships', fId), {
        friendshipId: fId,
        userIds: [request.senderId, request.receiverId].sort(),
        createdAt: serverTimestamp(),
      });
      await createNotification({
        receiverId: request.senderId,
        senderId: responder.uid,
        type: 'friend_accepted',
        title: 'Friend Request Accepted',
        message: `${responder.displayName} accepted your friend request.`,
        targetPath: '/friends',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${request.requestId}`);
  }
}

export async function cancelFriendRequest(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendRequests/${requestId}`);
  }
}

export async function removeFriend(uidA: string, uidB: string): Promise<void> {
  const fId = friendshipDocId(uidA, uidB);
  try {
    await deleteDoc(doc(db, 'friendships', fId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendships/${fId}`);
  }
}

export async function toggleBlockUser(currentUid: string, targetUid: string, block: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      blockedUserIds: block ? arrayUnion(targetUid) : arrayRemove(targetUid),
      updatedAt: serverTimestamp(),
    });
    if (block) {
      await removeFriend(currentUid, targetUid).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${currentUid}`);
  }
}

// --- GROUPS ---
export async function createGroup(params: {
  owner: PublicProfile;
  groupName: string;
  description: string;
  accentColor: string;
}): Promise<string> {
  const groupId = makeSafeId('grp');
  try {
    await setDoc(doc(db, 'groups', groupId), {
      groupId,
      groupName: params.groupName.trim().slice(0, 60),
      description: params.description.trim().slice(0, 300),
      accentColor: params.accentColor || '#9B5CF6',
      ownerId: params.owner.uid,
      memberIds: [params.owner.uid],
      adminIds: [params.owner.uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return groupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupId}`);
  }
}

export async function inviteUserToGroup(params: {
  group: GroupRecord;
  sender: PublicProfile;
  receiverId: string;
}): Promise<void> {
  const inviteId = makeSafeId('ginv');
  try {
    await setDoc(doc(db, 'groupInvitations', inviteId), {
      inviteId,
      groupId: params.group.groupId,
      groupName: params.group.groupName,
      senderId: params.sender.uid,
      senderName: params.sender.displayName,
      receiverId: params.receiverId,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      receiverId: params.receiverId,
      senderId: params.sender.uid,
      type: 'group_invite',
      title: 'Group Invitation',
      message: `${params.sender.displayName} invited you to join "${params.group.groupName}".`,
      targetPath: '/groups',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groupInvitations/${inviteId}`);
  }
}

export async function respondGroupInvitation(
  invite: GroupInvitationRecord,
  action: 'accepted' | 'declined',
  receiver: PublicProfile
): Promise<void> {
  try {
    await updateDoc(doc(db, 'groupInvitations', invite.inviteId), {
      status: action,
      updatedAt: serverTimestamp(),
    });
    if (action === 'accepted') {
      await updateDoc(doc(db, 'groups', invite.groupId), {
        memberIds: arrayUnion(receiver.uid),
        updatedAt: serverTimestamp(),
      });
      await createNotification({
        receiverId: invite.senderId,
        senderId: receiver.uid,
        type: 'group_activity',
        title: 'Member Joined Group',
        message: `${receiver.displayName} joined "${invite.groupName}".`,
        targetPath: '/groups',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groupInvitations/${invite.inviteId}`);
  }
}

export async function removeGroupMember(groupId: string, memberUid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'groups', groupId), {
      memberIds: arrayRemove(memberUid),
      adminIds: arrayRemove(memberUid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${groupId}`);
  }
}

export async function updateGroupDetails(
  groupId: string,
  updates: { groupName: string; description: string; accentColor: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'groups', groupId), {
      groupName: updates.groupName.trim().slice(0, 60),
      description: updates.description.trim().slice(0, 300),
      accentColor: updates.accentColor || '#9B5CF6',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${groupId}`);
  }
}

export async function deleteGroup(groupId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'groups', groupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}`);
  }
}

// --- GAME STATS & MATCH HISTORY ---
function sanitizeRecordId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 140);
  return cleaned.length >= 3 ? cleaned : makeSafeId('mh');
}

function clampFiniteInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export async function recordMatchResult(params: {
  uid: string;
  gameId: GameId;
  mode: GameMode;
  difficulty: DifficultyLevel;
  score: number;
  accuracy: number;
  durationSec: number;
  outcome: 'completed' | 'win' | 'loss' | 'draw';
  roomCode?: string;
  recordId?: string;
}): Promise<{ recordId: string; alreadySaved: boolean }> {
  const currentUid = auth?.currentUser?.uid;
  if (!currentUid || currentUid !== params.uid) {
    throw new Error('You must be signed in as this player to save match statistics.');
  }

  const safeScore = clampFiniteInt(params.score, 0, 100000);
  const safeAccuracy = clampFiniteInt(params.accuracy, 0, 100);
  const safeDuration = clampFiniteInt(params.durationSec, 1, 86400);
  const safeRoomCode = (params.roomCode || '').trim().slice(0, 16);
  const recordId = params.recordId ? sanitizeRecordId(params.recordId) : makeSafeId('mh');
  const statId = `${params.uid}_${params.gameId}`;

  const historyRef = doc(db, 'matchHistory', recordId);
  const statRef = doc(db, 'gameStats', statId);
  const pubRef = doc(db, 'publicProfiles', params.uid);

  try {
    const alreadySaved = await runTransaction(db, async (tx) => {
      // Firestore transactions require all reads before any writes.
      const [historySnap, statSnap, pubSnap] = await Promise.all([
        tx.get(historyRef),
        tx.get(statRef),
        tx.get(pubRef),
      ]);

      if (historySnap.exists()) {
        return true;
      }

      tx.set(historyRef, {
        recordId,
        uid: params.uid,
        gameId: params.gameId,
        mode: params.mode,
        difficulty: params.difficulty,
        score: safeScore,
        accuracy: safeAccuracy,
        durationSec: safeDuration,
        outcome: params.outcome,
        roomCode: safeRoomCode,
        createdAt: serverTimestamp(),
      });

      const winInc = params.outcome === 'win' ? 1 : 0;
      const lossInc = params.outcome === 'loss' ? 1 : 0;
      const drawInc = params.outcome === 'draw' ? 1 : 0;

      if (statSnap.exists()) {
        const prev = statSnap.data() as GameStatRecord;
        tx.update(statRef, {
          soloPlayed: (prev.soloPlayed ?? 0) + (params.mode === 'solo' ? 1 : 0),
          multiPlayed: (prev.multiPlayed ?? 0) + (params.mode === 'multiplayer' ? 1 : 0),
          wins: (prev.wins ?? 0) + winInc,
          losses: (prev.losses ?? 0) + lossInc,
          draws: (prev.draws ?? 0) + drawInc,
          totalScore: (prev.totalScore ?? 0) + safeScore,
          bestScore: Math.max(prev.bestScore ?? 0, safeScore),
          bestTimeSec:
            prev.bestTimeSec && prev.bestTimeSec > 0
              ? Math.min(prev.bestTimeSec, safeDuration)
              : safeDuration,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(statRef, {
          statId,
          uid: params.uid,
          gameId: params.gameId,
          soloPlayed: params.mode === 'solo' ? 1 : 0,
          multiPlayed: params.mode === 'multiplayer' ? 1 : 0,
          wins: winInc,
          losses: lossInc,
          draws: drawInc,
          totalScore: safeScore,
          bestScore: safeScore,
          bestTimeSec: safeDuration,
          updatedAt: serverTimestamp(),
        });
      }

      if (pubSnap.exists()) {
        const pub = pubSnap.data() as PublicProfile;
        tx.update(pubRef, {
          totalMatches: (pub.totalMatches ?? 0) + 1,
          totalWins: (pub.totalWins ?? 0) + winInc,
          totalLosses: (pub.totalLosses ?? 0) + lossInc,
          totalDraws: (pub.totalDraws ?? 0) + drawInc,
          totalPoints: (pub.totalPoints ?? 0) + safeScore,
          updatedAt: serverTimestamp(),
        });
      }

      return false;
    });

    return { recordId, alreadySaved };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matchHistory/${recordId}`);
  }
}

export async function loadUserGameStats(uid: string): Promise<GameStatRecord[]> {
  try {
    const q = query(collection(db, 'gameStats'), where('uid', '==', uid), limit(12));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GameStatRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gameStats');
  }
}

export async function loadUserMatchHistory(uid: string): Promise<MatchHistoryRecord[]> {
  try {
    const q = query(collection(db, 'matchHistory'), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as MatchHistoryRecord);
    return items.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'matchHistory');
  }
}
