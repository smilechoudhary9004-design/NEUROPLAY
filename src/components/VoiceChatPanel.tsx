import { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type Participant, type RemoteTrack } from 'livekit-client';
import {
  AlertCircle,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  Users,
  Volume2,
} from 'lucide-react';
import { useAuth } from '@/src/components/AuthContext';

interface VoiceChatPanelProps {
  roomName: string;
  label?: string;
}

interface VoiceParticipant {
  identity: string;
  name: string;
  isSpeaking: boolean;
  isMuted: boolean;
  isLocal: boolean;
}

/**
 * Real LiveKit WebRTC voice channel component.
 * Checks /api/voice/status first; obtains a signed token from the authenticated
 * backend endpoint, attaches remote audio tracks for real two-way playback, and
 * cleans up cleanly on leave, unmount, or channel switch.
 */
export function VoiceChatPanel({ roomName, label = 'Voice Channel' }: VoiceChatPanelProps) {
  const { profile, firebaseUser } = useAuth();
  const roomRef = useRef<Room | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const attachedElementsRef = useRef<Map<string, HTMLMediaElement[]>>(new Map());

  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [missingKeys, setMissingKeys] = useState<string[]>([]);

  const [connectionState, setConnectionState] = useState<
    'disconnected' | 'connecting' | 'reconnecting' | 'connected'
  >('disconnected');
  const [muted, setMuted] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  const [error, setError] = useState<string | null>(null);

  const clearAttachedAudio = useCallback(() => {
    attachedElementsRef.current.forEach((elements) => {
      elements.forEach((el) => el.remove());
    });
    attachedElementsRef.current.clear();
    if (audioContainerRef.current) {
      audioContainerRef.current.innerHTML = '';
    }
  }, []);

  const attachRemoteAudioTrack = useCallback((track: RemoteTrack) => {
    if (track.kind !== Track.Kind.Audio || !audioContainerRef.current) return;
    const key = track.sid || `${track.source}-${Math.random()}`;
    const existing = attachedElementsRef.current.get(key);
    if (existing) {
      existing.forEach((el) => el.remove());
    }
    const element = track.attach();
    element.autoplay = true;
    element.setAttribute('playsinline', 'true');
    audioContainerRef.current.appendChild(element);
    attachedElementsRef.current.set(key, [element]);
  }, []);

  const detachRemoteAudioTrack = useCallback((track: RemoteTrack) => {
    const key = track.sid;
    const detached = track.detach();
    detached.forEach((el) => el.remove());
    if (key) {
      const saved = attachedElementsRef.current.get(key);
      saved?.forEach((el) => el.remove());
      attachedElementsRef.current.delete(key);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/voice/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setConfigured(Boolean(data.configured));
        setMissingKeys(Array.isArray(data.missingKeys) ? data.missingKeys : []);
      })
      .catch(() => {
        if (!active) return;
        setConfigured(false);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const syncParticipants = useCallback((room: Room, activeSpeakers?: Set<string>) => {
    const list: VoiceParticipant[] = [];
    const pushParticipant = (p: Participant, isLocal: boolean) => {
      list.push({
        identity: p.identity,
        name: p.name || p.identity,
        isSpeaking: (activeSpeakers ? activeSpeakers.has(p.identity) : false) || p.isSpeaking,
        isMuted: !p.isMicrophoneEnabled,
        isLocal,
      });
    };
    pushParticipant(room.localParticipant, true);
    room.remoteParticipants.forEach((p) => pushParticipant(p, false));
    setParticipants(list);
  }, []);

  const leaveVoice = useCallback(async () => {
    const current = roomRef.current;
    roomRef.current = null;
    clearAttachedAudio();
    if (current) {
      await current.disconnect().catch(() => {});
    }
    setConnectionState('disconnected');
    setParticipants([]);
    setMuted(false);
    setAudioBlocked(false);
  }, [clearAttachedAudio]);

  // Disconnect cleanly whenever switching voice rooms or unmounting
  useEffect(() => {
    return () => {
      const current = roomRef.current;
      roomRef.current = null;
      clearAttachedAudio();
      if (current) {
        void current.disconnect().catch(() => {});
      }
      setConnectionState('disconnected');
      setParticipants([]);
      setMuted(false);
      setAudioBlocked(false);
    };
  }, [roomName, clearAttachedAudio]);

  const enableBlockedAudio = async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      await room.startAudio();
      setAudioBlocked(!room.canPlaybackAudio);
      setError(null);
    } catch {
      setError('Browser blocked audio playback. Click the page and try Enable Audio again.');
    }
  };

  const joinVoice = async () => {
    if (!profile || !firebaseUser) return;
    setError(null);
    setAudioBlocked(false);
    setConnectionState('connecting');

    try {
      const requestVoiceToken = async (forceRefresh: boolean) => {
        const idToken = await firebaseUser.getIdToken(forceRefresh);
        const res = await fetch('/api/voice/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            roomName,
            name: profile.displayName,
          }),
        });
        const rawText = await res.text();
        let data: { token?: string; serverUrl?: string; error?: string } = {};
        try {
          data = rawText ? (JSON.parse(rawText) as typeof data) : {};
        } catch {
          data = {};
        }
        return { res, data, idToken };
      };

      let { res, data, idToken } = await requestVoiceToken(false);
      if (res.status === 401) {
        ({ res, data, idToken } = await requestVoiceToken(true));
      }

      if (!res.ok || !data.token || !data.serverUrl) {
        throw new Error(
          data.error || `Could not obtain a LiveKit voice token (HTTP ${res.status}).`
        );
      }
      if (data.token === idToken || data.token.split('.').length !== 3) {
        throw new Error('Server returned a malformed LiveKit access token.');
      }
      if (!data.serverUrl.startsWith('wss://') && !data.serverUrl.startsWith('ws://')) {
        throw new Error('Server returned an invalid LiveKit WebSocket URL.');
      }

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
      });
      roomRef.current = room;

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
        const ids = new Set(speakers.map((s) => s.identity));
        syncParticipants(room, ids);
      });
      room.on(RoomEvent.TrackSubscribed, (track) => {
        attachRemoteAudioTrack(track);
        syncParticipants(room);
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        detachRemoteAudioTrack(track);
        syncParticipants(room);
      });
      room.on(RoomEvent.ParticipantConnected, () => syncParticipants(room));
      room.on(RoomEvent.ParticipantDisconnected, () => syncParticipants(room));
      room.on(RoomEvent.TrackMuted, () => syncParticipants(room));
      room.on(RoomEvent.TrackUnmuted, () => syncParticipants(room));
      room.on(RoomEvent.LocalTrackPublished, () => syncParticipants(room));
      room.on(RoomEvent.LocalTrackUnpublished, () => syncParticipants(room));
      room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
        setAudioBlocked(!room.canPlaybackAudio);
      });
      room.on(RoomEvent.MediaDevicesError, () => {
        setError('Microphone error or permission denied. Check your browser audio settings.');
      });
      room.on(RoomEvent.Reconnecting, () => setConnectionState('reconnecting'));
      room.on(RoomEvent.Reconnected, () => {
        setConnectionState('connected');
        syncParticipants(room);
      });
      room.on(RoomEvent.Disconnected, () => {
        clearAttachedAudio();
        setConnectionState('disconnected');
        setParticipants([]);
        setAudioBlocked(false);
      });

      await room.connect(data.serverUrl, data.token);

      // Attach any remote audio tracks that were already subscribed during connect
      room.remoteParticipants.forEach((participant) => {
        participant.trackPublications.forEach((publication) => {
          if (publication.track && publication.track.kind === Track.Kind.Audio) {
            attachRemoteAudioTrack(publication.track);
          }
        });
      });

      try {
        await room.startAudio();
      } catch {
        // Autoplay may require an extra gesture; surfaced via audioBlocked below
      }
      setAudioBlocked(!room.canPlaybackAudio);

      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        setMuted(false);
      } catch {
        setMuted(true);
        setError(
          'Connected in listen-only mode. Allow microphone access in your browser to speak.'
        );
      }

      setConnectionState('connected');
      syncParticipants(room);
    } catch (err) {
      clearAttachedAudio();
      setConnectionState('disconnected');
      const rawMessage = err instanceof Error ? err.message : 'Unable to connect to voice channel.';
      setError(
        rawMessage.toLowerCase().includes('invalid token')
          ? `${rawMessage} Verify that LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET on the server are an active matching pair from the same LiveKit Cloud project.`
          : rawMessage
      );
      if (roomRef.current) {
        await roomRef.current.disconnect().catch(() => {});
        roomRef.current = null;
      }
    }
  };

  const toggleMute = async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      const nextMuted = !muted;
      await room.localParticipant.setMicrophoneEnabled(!nextMuted);
      setMuted(nextMuted);
      setError(null);
      syncParticipants(room);
    } catch {
      setError('Microphone permission denied. Please enable microphone access in browser settings.');
    }
  };

  if (statusLoading) {
    return (
      <div className="glass-panel-subtle rounded-2xl p-4 text-xs text-[#A39FBD]">
        Checking LiveKit voice server availability...
      </div>
    );
  }

  return (
    <div className="glass-panel-subtle rounded-2xl p-4 sm:p-5">
      {/* Container for attached remote LiveKit WebRTC <audio> elements */}
      <div ref={audioContainerRef} className="hidden" aria-hidden="true" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#27E6EC]/35 bg-[#120C1F] text-[#27E6EC]">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F1EFFA]">{label}</h3>
            <p className="text-xs text-[#8E89A8]">
              {connectionState === 'connected'
                ? 'Connected via LiveKit WebRTC'
                : connectionState === 'reconnecting'
                  ? 'Reconnecting audio...'
                  : connectionState === 'connecting'
                    ? 'Connecting...'
                    : configured
                      ? 'Ready to join'
                      : 'LiveKit credentials required'}
            </p>
          </div>
        </div>

        {configured && (
          <div className="flex flex-wrap items-center gap-2">
            {connectionState === 'connected' ? (
              <>
                {audioBlocked && (
                  <button
                    type="button"
                    onClick={enableBlockedAudio}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#27E6EC]/60 bg-[#27E6EC]/15 px-3 text-xs font-medium text-[#27E6EC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Enable Audio</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    muted
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                      : 'border-[#18A387]/50 bg-[#18A387]/15 text-[#D1FAE5]'
                  }`}
                >
                  {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  <span>{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={leaveVoice}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600/90 px-3 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  <PhoneOff className="h-3.5 w-3.5" />
                  <span>Leave</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={joinVoice}
                disabled={connectionState === 'connecting' || !profile}
                className="btn-neon-secondary inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-[#F1EFFA] disabled:opacity-50"
              >
                <PhoneCall className="h-3.5 w-3.5 text-[#27E6EC]" />
                <span>{connectionState === 'connecting' ? 'Joining...' : 'Join Voice'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {!configured && (
        <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <p className="font-medium">Real-time voice chat is not configured on this server yet.</p>
            <p className="mt-1 text-amber-100/85">
              Set{' '}
              <code className="font-mono text-[#27E6EC]">
                {missingKeys.length > 0
                  ? missingKeys.join(', ')
                  : 'LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET'}
              </code>{' '}
              in your server environment variables and restart to enable multi-device LiveKit WebRTC
              audio.
            </p>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}

      {connectionState === 'connected' && (
        <div className="mt-4 border-t border-[#6F71A1]/20 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-[#8E89A8]">
            <Users className="h-3.5 w-3.5" />
            <span>Participants ({participants.length})</span>
          </div>
          <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {participants.map((p) => (
              <li
                key={p.identity}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  p.isSpeaking
                    ? 'border-[#27E6EC]/75 bg-[#27E6EC]/10 text-[#F1EFFA]'
                    : 'border-[#6F71A1]/22 bg-[#0B0714]/70 text-[#C8C4DE]'
                }`}
              >
                <span className="truncate font-medium">
                  {p.name}
                  {p.isLocal ? ' (You)' : ''}
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {p.isMuted ? (
                    <MicOff className="h-3.5 w-3.5 text-[#8E89A8]" />
                  ) : (
                    <Mic
                      className={`h-3.5 w-3.5 ${p.isSpeaking ? 'text-[#27E6EC]' : 'text-[#18A387]'}`}
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
