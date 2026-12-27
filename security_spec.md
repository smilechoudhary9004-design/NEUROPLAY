# NEUROPLAY Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Email addresses and blocked user lists live exclusively inside `/users/{userId}` and can only be read or written by `request.auth.uid == userId`. `/publicProfiles/{userId}` holds zero email/PII.
2. **Identity Integrity**: Every user-owned document (`users`, `publicProfiles`, `gameStats`, `matchHistory`) enforces `uid == request.auth.uid` on create and immutability of `uid` and `createdAt` on update.
3. **Friend Request Safety**: Users cannot send friend requests to themselves (`senderId != receiverId`). Only the receiver may transition a request from `pending` to `accepted` or `rejected`.
4. **Group Authorization**: Only group members can read a group. Only admins can edit details or remove members. Only the owner can delete a group. Any member can remove themselves (leave).
5. **Notification Scope**: Only the `receiverId` can read, mark read, or delete a notification. Any authenticated sender must declare `senderId == request.auth.uid` and `read == false` on create.
6. **Temporal Integrity**: All `createdAt` fields must equal `request.time` on creation; all `updatedAt` fields must equal `request.time` on creation and update.
7. **Bounded Storage**: Every string field enforces explicit `.size()` limits and every array field enforces `.size() <= MAX`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Reading another user's `/users/{otherUid}` document (PII theft).
2. Listing `/users` collection without owner scope.
3. Creating `/publicProfiles/{uid}` containing an injected `email` or `isAdmin: true` ghost field.
4. Updating another user's `/publicProfiles/{otherUid}` stats (`totalWins: 999`).
5. Creating a `/friendRequests` document where `senderId == receiverId` (self-friend).
6. Creating a `/friendRequests` document with `status: "accepted"` bypassing receiver consent.
7. Accepting a `/friendRequests` document as the `senderId` instead of `receiverId`.
8. Deleting a `/groups/{groupId}` document as a regular member instead of `ownerId`.
9. Editing a `/groups/{groupId}` name as a non-admin member.
10. Creating a `/matchHistory` record with `uid` spoofed to another player or `score: -500`.
11. Creating a `/notifications` document with `senderId` spoofed or `read: true`.
12. Injecting a 2KB invalid document ID containing spaces/slashes into any single-document path.
