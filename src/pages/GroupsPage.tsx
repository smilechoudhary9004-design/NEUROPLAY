import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Check, Edit3, Plus, Shield, Trash2, UserMinus, UserPlus, Users, X } from 'lucide-react';
import { db } from '@/src/lib/firebase';
import {
  createGroup,
  deleteGroup,
  fetchPublicProfilesByIds,
  inviteUserToGroup,
  removeGroupMember,
  respondGroupInvitation,
  updateGroupDetails,
  type FriendshipRecord,
  type GroupInvitationRecord,
  type GroupRecord,
  type PublicProfile,
} from '@/src/services/firestoreService';
import { useAuth } from '@/src/components/AuthContext';
import { useToast } from '@/src/components/ToastContext';
import { AvatarBadge } from '@/src/components/AvatarBadge';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { VoiceChatPanel } from '@/src/components/VoiceChatPanel';

const GROUP_COLORS = ['#9B5CF6', '#27E6EC', '#18A387', '#5AA5CD', '#6F71A1', '#1E536E'];

export function GroupsPage() {
  const { profile } = useAuth();
  const { notify } = useToast();

  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [invites, setInvites] = useState<GroupInvitationRecord[]>([]);
  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupMembers, setGroupMembers] = useState<PublicProfile[]>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState(GROUP_COLORS[0]);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<GroupRecord | null>(null);
  const [leaveTarget, setLeaveTarget] = useState<GroupRecord | null>(null);
  const [editingGroup, setEditingGroup] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editColor, setEditColor] = useState(GROUP_COLORS[0]);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const uid = profile?.uid;
    if (!uid) return;

    const grpQ = query(
      collection(db, 'groups'),
      where('memberIds', 'array-contains', uid),
      limit(30)
    );
    const unsubGroups = onSnapshot(grpQ, (snap) => {
      const list = snap.docs.map((d) => d.data() as GroupRecord);
      setGroups(list);
      if (list.length > 0 && !selectedGroupId) {
        setSelectedGroupId(list[0].groupId);
      }
    });

    const invQ = query(
      collection(db, 'groupInvitations'),
      where('receiverId', '==', uid),
      limit(20)
    );
    const unsubInvites = onSnapshot(invQ, (snap) => {
      setInvites(
        snap.docs
          .map((d) => d.data() as GroupInvitationRecord)
          .filter((i) => i.status === 'pending')
      );
    });

    const frQ = query(
      collection(db, 'friendships'),
      where('userIds', 'array-contains', uid),
      limit(30)
    );
    const unsubFriends = onSnapshot(frQ, async (snap) => {
      const ids = snap.docs
        .map((d) => d.data() as FriendshipRecord)
        .map((f) => f.userIds.find((id) => id !== uid))
        .filter((id): id is string => Boolean(id));
      setFriends(await fetchPublicProfilesByIds(ids));
    });

    return () => {
      unsubGroups();
      unsubInvites();
      unsubFriends();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  const selectedGroup = groups.find((g) => g.groupId === selectedGroupId) ?? groups[0] ?? null;

  useEffect(() => {
    if (!selectedGroup) {
      setGroupMembers([]);
      return;
    }
    void fetchPublicProfilesByIds(selectedGroup.memberIds).then(setGroupMembers);
  }, [selectedGroup?.groupId, selectedGroup?.memberIds.length]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    if (groupName.trim().length < 2) {
      notify('Group name must be at least 2 characters.', 'error');
      return;
    }
    setCreating(true);
    try {
      const id = await createGroup({
        owner: profile,
        groupName,
        description,
        accentColor,
      });
      setSelectedGroupId(id);
      setGroupName('');
      setDescription('');
      setShowCreate(false);
      notify('Group created!', 'success');
    } catch {
      notify('Could not create group.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const isAdmin = Boolean(selectedGroup && profile && selectedGroup.adminIds.includes(profile.uid));
  const isOwner = Boolean(selectedGroup && profile && selectedGroup.ownerId === profile.uid);
  const invitableFriends = selectedGroup
    ? friends.filter((f) => !selectedGroup.memberIds.includes(f.uid))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#27E6EC]">Permanent Communities</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F1EFFA] sm:text-4xl">
            Groups
          </h1>
          <p className="mt-1.5 text-sm text-[#A39FBD]">
            Build study squads and brain-gaming communities with dedicated LiveKit voice channels.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="btn-neon-primary inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#F1EFFA]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Group</span>
        </button>
      </div>

      {/* Create group drawer */}
      {showCreate && (
        <form onSubmit={handleCreate} className="glass-panel mt-6 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">New Gaming Group</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="grp-name" className="block text-xs font-medium text-[#D0CCE6]">
                Group Name
              </label>
              <input
                id="grp-name"
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Night Owls Quiz Squad"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D0CCE6]">Group Accent Color</label>
              <div className="mt-2.5 flex items-center gap-2.5">
                {GROUP_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAccentColor(color)}
                    aria-label={`Select color ${color}`}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      accentColor === color ? 'scale-110 border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor="grp-desc" className="block text-xs font-medium text-[#D0CCE6]">
              Description
            </label>
            <textarea
              id="grp-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Weekly GK battles, math drills, and late-night puzzles."
              className="mt-1.5 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 py-2.5 text-sm text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
            />
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-10 rounded-xl border border-[#6F71A1]/30 px-4 text-xs text-[#C8C4DE]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="btn-neon-primary h-10 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA]"
            >
              {creating ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      )}

      {/* Pending Invitations */}
      {invites.length > 0 && (
        <section className="glass-panel mt-6 rounded-2xl p-5">
          <h2 className="font-display text-sm font-semibold text-[#27E6EC]">
            Group Invitations ({invites.length})
          </h2>
          <ul className="mt-3 space-y-2.5">
            {invites.map((inv) => (
              <li
                key={inv.inviteId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#6F71A1]/22 bg-[#0B0714]/75 px-4 py-3 text-xs"
              >
                <span>
                  <strong className="text-[#F1EFFA]">{inv.senderName}</strong> invited you to{' '}
                  <strong className="text-[#27E6EC]">{inv.groupName}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!profile) return;
                      await respondGroupInvitation(inv, 'accepted', profile);
                      notify(`Joined ${inv.groupName}!`, 'success');
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#18A387] px-3 font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!profile) return;
                      await respondGroupInvitation(inv, 'declined', profile);
                      notify('Invitation declined.', 'info');
                    }}
                    className="inline-flex h-8 items-center rounded-lg border border-[#6F71A1]/30 px-2.5 text-[#A39FBD]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Main Group Workspace */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar list */}
        <aside className="space-y-2.5 lg:col-span-4">
          {groups.length === 0 ? (
            <div className="glass-panel-subtle rounded-2xl p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-[#6F71A1]" />
              <p className="mt-3 text-sm font-medium text-[#F1EFFA]">No groups yet</p>
              <p className="mt-1 text-xs text-[#8E89A8]">Create your first gaming group above.</p>
            </div>
          ) : (
            groups.map((grp) => {
              const active = selectedGroup?.groupId === grp.groupId;
              return (
                <button
                  key={grp.groupId}
                  type="button"
                  onClick={() => setSelectedGroupId(grp.groupId)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-[#27E6EC]/60 bg-[#19112B]/90'
                      : 'border-[#6F71A1]/22 bg-[#0B0714]/65 hover:border-[#9B5CF6]/45'
                  }`}
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-lg font-bold text-white"
                    style={{ backgroundColor: grp.accentColor }}
                  >
                    {grp.groupName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#F1EFFA]">
                      {grp.groupName}
                    </p>
                    <p className="text-xs text-[#8E89A8]">
                      {grp.memberIds.length} member{grp.memberIds.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Detail view */}
        <section className="space-y-6 lg:col-span-8">
          {selectedGroup ? (
            <>
              <div className="glass-panel rounded-3xl p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#6F71A1]/18 pb-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F1EFFA]">
                      {selectedGroup.groupName}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#B5B2CE]">
                      {selectedGroup.description || 'No description provided yet.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditName(selectedGroup.groupName);
                          setEditDesc(selectedGroup.description);
                          setEditColor(selectedGroup.accentColor || GROUP_COLORS[0]);
                          setEditingGroup((v) => !v);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#27E6EC]/35 px-3 text-xs font-medium text-[#27E6EC] hover:bg-[#1E536E]/35"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>{editingGroup ? 'Cancel' : 'Edit'}</span>
                      </button>
                    )}
                    {isOwner ? (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(selectedGroup)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-400/40 px-3 text-xs font-medium text-rose-200 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Group
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLeaveTarget(selectedGroup)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#6F71A1]/35 px-3 text-xs text-[#C8C4DE] hover:border-rose-400/50 hover:text-rose-200"
                      >
                        Leave Group
                      </button>
                    )}
                  </div>
                </div>

                {editingGroup && isAdmin && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (editName.trim().length < 2) {
                        notify('Group name must be at least 2 characters.', 'error');
                        return;
                      }
                      setSavingEdit(true);
                      try {
                        await updateGroupDetails(selectedGroup.groupId, {
                          groupName: editName,
                          description: editDesc,
                          accentColor: editColor,
                        });
                        setEditingGroup(false);
                        notify('Group updated!', 'success');
                      } catch {
                        notify('Could not update group.', 'error');
                      } finally {
                        setSavingEdit(false);
                      }
                    }}
                    className="mt-4 space-y-3 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/70 p-4"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Group name"
                        className="h-10 rounded-xl border border-[#6F71A1]/32 bg-[#06040C] px-3 text-xs text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        {GROUP_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setEditColor(color)}
                            aria-label={`Select color ${color}`}
                            className={`h-6 w-6 rounded-full border-2 ${
                              editColor === color ? 'scale-110 border-white' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Group description"
                      className="w-full rounded-xl border border-[#6F71A1]/32 bg-[#06040C] px-3 py-2 text-xs text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingGroup(false)}
                        className="h-9 rounded-lg border border-[#6F71A1]/30 px-3 text-xs text-[#C8C4DE]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit}
                        className="btn-neon-primary h-9 rounded-lg px-4 text-xs font-semibold text-[#F1EFFA]"
                      >
                        {savingEdit ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                )}

                {/* LiveKit Group Voice Channel */}
                <div className="mt-5">
                  <VoiceChatPanel
                    roomName={`group-${selectedGroup.groupId}`}
                    label={`${selectedGroup.groupName} Voice`}
                  />
                </div>

                {/* Members list */}
                <div className="mt-6">
                  <h3 className="font-display text-sm font-semibold text-[#F1EFFA]">
                    Members ({groupMembers.length})
                  </h3>
                  <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {groupMembers.map((member) => {
                      const memberIsOwner = selectedGroup.ownerId === member.uid;
                      const memberIsAdmin = selectedGroup.adminIds.includes(member.uid);
                      return (
                        <li
                          key={member.uid}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#6F71A1]/22 bg-[#0B0714]/70 px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <AvatarBadge avatarId={member.avatarId} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#F1EFFA]">
                                {member.displayName}
                              </p>
                              <p className="flex items-center gap-1 text-[11px] text-[#8E89A8]">
                                {memberIsAdmin && <Shield className="h-3 w-3 text-[#27E6EC]" />}
                                <span>{memberIsOwner ? 'Owner' : memberIsAdmin ? 'Admin' : 'Member'}</span>
                              </p>
                            </div>
                          </div>

                          {isAdmin && !memberIsOwner && member.uid !== profile?.uid && (
                            <button
                              type="button"
                              title="Remove member"
                              onClick={async () => {
                                await removeGroupMember(selectedGroup.groupId, member.uid);
                                notify(`Removed ${member.displayName}.`, 'info');
                              }}
                              className="rounded-lg p-1.5 text-[#8E89A8] hover:text-rose-300"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Invite Friends */}
                {isAdmin && (
                  <div className="mt-6 border-t border-[#6F71A1]/18 pt-5">
                    <h3 className="font-display text-sm font-semibold text-[#F1EFFA]">
                      Invite Friends
                    </h3>
                    {invitableFriends.length === 0 ? (
                      <p className="mt-2 text-xs text-[#8E89A8]">
                        All your current friends are already members, or add new friends from the Friends tab.
                      </p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {invitableFriends.map((friend) => (
                          <button
                            key={friend.uid}
                            type="button"
                            onClick={async () => {
                              if (!profile) return;
                              await inviteUserToGroup({
                                group: selectedGroup,
                                sender: profile,
                                receiverId: friend.uid,
                              });
                              notify(`Invited @${friend.username} to ${selectedGroup.groupName}.`, 'success');
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#27E6EC]/35 bg-[#1A334A]/35 px-3 text-xs text-[#F1EFFA] hover:border-[#27E6EC]"
                          >
                            <UserPlus className="h-3.5 w-3.5 text-[#27E6EC]" />
                            <span>@{friend.username}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="glass-panel-subtle flex flex-col items-center justify-center rounded-3xl px-6 py-20 text-center">
              <Users className="h-10 w-10 text-[#6F71A1]" />
              <p className="mt-3 font-display text-lg font-semibold text-[#F1EFFA]">
                Select or create a group
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#8E89A8]">
                Groups give your squad a permanent home with member management and LiveKit voice chat.
              </p>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete group?"
        description="This permanently removes the group for all members."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteGroup(deleteTarget.groupId);
            setSelectedGroupId(null);
            notify('Group deleted.', 'info');
          }
          setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(leaveTarget)}
        title="Leave group?"
        description="You will need a new invitation to rejoin this group."
        confirmLabel="Leave"
        destructive
        onCancel={() => setLeaveTarget(null)}
        onConfirm={async () => {
          if (leaveTarget && profile) {
            await removeGroupMember(leaveTarget.groupId, profile.uid);
            setSelectedGroupId(null);
            notify('Left group.', 'info');
          }
          setLeaveTarget(null);
        }}
      />
    </div>
  );
}
