'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Activity, ArrowRight, Clock3, Copy, DoorOpen, LockKeyhole, Plus, RefreshCw, Timer, Trash2, UsersRound } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Reveal } from '@/components/ui/motion/Reveal';
import { useToast } from '@/components/ui/ToastProvider';

type RoomStatus = 'studying' | 'break' | 'idle';

interface Participant {
  displayName: string;
  subject: string | null;
  objective: string | null;
  status: RoomStatus;
  remainingSeconds: number;
  lastPingAt: string;
  freshnessSeconds: number;
  isSelf: boolean;
}

interface StudyRoom {
  id: string;
  name: string;
  code: string;
  isPrivate: boolean;
  subject: string | null;
  maxMembers: number;
  createdAt: string;
  isOwner: boolean;
  isMember: boolean;
  participantCount: number;
  participants: Participant[];
}

interface LocalPresence {
  roomId: string;
  subject: string;
  objective: string;
  status: RoomStatus;
  remainingSeconds: number;
  durationMinutes: number;
}

const subjects = ['Math', 'Science', 'English', 'Social Science', 'Hindi', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Computer Science'];

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remaining = safe % 60;
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}` : `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
}

function timeSince(value: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - new Date(value).getTime()) / 1000));
  if (seconds < 10) return 'Just active';
  if (seconds < 60) return `Active ${seconds}s ago`;
  return `Active ${Math.floor(seconds / 60)}m ago`;
}

function statusLabel(status: RoomStatus): string {
  if (status === 'studying') return 'Studying';
  if (status === 'break') return 'On a break';
  return 'Idle';
}

function statusClasses(status: RoomStatus): string {
  if (status === 'studying') return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (status === 'break') return 'border-amber-200 bg-amber-50 text-amber-800';
  return 'border-slate-200 bg-slate-100 text-slate-600';
}

export function StudyRoomsClient({ studentName }: { studentName: string }) {
  const notify = useToast();
  const [rooms, setRooms] = useState<StudyRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roomName, setRoomName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxMembers, setMaxMembers] = useState(10);
  const [createSubject, setCreateSubject] = useState('');
  const [createObjective, setCreateObjective] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pending, setPending] = useState(false);
  const [clockNow, setClockNow] = useState(Date.now());
  const [presence, setPresence] = useState<LocalPresence>({ roomId: '', subject: '', objective: '', status: 'studying', remainingSeconds: 0, durationMinutes: 25 });
  const presenceRef = useRef(presence);

  const activeRoom = useMemo(() => rooms.find((room) => room.id === activeRoomId) ?? null, [rooms, activeRoomId]);
  const publicRooms = useMemo(() => rooms.filter((room) => !room.isPrivate), [rooms]);
  const myRooms = useMemo(() => rooms.filter((room) => room.isMember), [rooms]);

  useEffect(() => { presenceRef.current = presence; }, [presence]);

  const refreshRooms = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch('/api/study-rooms', { cache: 'no-store' });
      const payload = await response.json() as { rooms?: StudyRoom[]; error?: string };
      if (!response.ok || !payload.rooms) throw new Error(payload.error ?? 'Could not load study rooms.');
      setRooms(payload.rooms);
      setError('');
      setActiveRoomId((current) => {
        if (current && payload.rooms?.some((room) => room.id === current)) return current;
        const joined = payload.rooms?.find((room) => room.isMember);
        if (joined) {
          const self = joined.participants.find((participant) => participant.isSelf);
          if (self) setPresence({ roomId: joined.id, subject: self.subject ?? '', objective: self.objective ?? '', status: self.status, remainingSeconds: self.remainingSeconds, durationMinutes: 25 });
          return joined.id;
        }
        return '';
      });
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Could not load study rooms.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshRooms();
    const interval = setInterval(() => void refreshRooms(), 5000);
    return () => clearInterval(interval);
  }, [refreshRooms]);

  useEffect(() => {
    const timer = setInterval(() => {
      setClockNow(Date.now());
      setPresence((current) => {
        if (current.roomId !== activeRoomId || current.status !== 'studying' || current.remainingSeconds <= 0) return current;
        const remainingSeconds = Math.max(0, current.remainingSeconds - 1);
        return { ...current, remainingSeconds, ...(remainingSeconds === 0 ? { status: 'idle' as const } : {}) };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeRoomId]);

  useEffect(() => {
    if (!activeRoomId) return;
    let alive = true;
    const ping = async (): Promise<void> => {
      const current = presenceRef.current;
      if (current.roomId !== activeRoomId) return;
      try {
        const response = await fetch(`/api/study-rooms/${activeRoomId}/ping`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: current.subject || null, objective: current.objective || null, status: current.status, remainingSeconds: current.remainingSeconds, durationMinutes: current.durationMinutes }),
        });
        const payload = await response.json() as { room?: StudyRoom; error?: string };
        if (!response.ok || !payload.room) throw new Error(payload.error ?? 'Could not update room presence.');
        if (alive) setRooms((currentRooms) => [payload.room as StudyRoom, ...currentRooms.filter((room) => room.id !== activeRoomId)]);
      } catch (pingError) {
        if (alive && pingError instanceof Error && pingError.message !== 'You are not a member of this room') notify(pingError.message, 'error');
      }
    };
    void ping();
    const interval = setInterval(() => void ping(), 5000);
    return () => { alive = false; clearInterval(interval); };
  }, [activeRoomId, notify]);

  function activateRoom(room: StudyRoom): void {
    setActiveRoomId(room.id);
    const self = room.participants.find((participant) => participant.isSelf);
    setPresence({
      roomId: room.id,
      subject: self?.subject ?? '',
      objective: self?.objective ?? '',
      status: self?.status ?? 'studying',
      remainingSeconds: self?.remainingSeconds ?? 0,
      durationMinutes: 25,
    });
  }

  async function createRoom(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/study-rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: roomName, isPrivate, maxMembers, ...(createSubject ? { subject: createSubject } : {}), ...(createObjective.trim() ? { objective: createObjective.trim() } : {}) }),
      });
      const payload = await response.json() as { room?: StudyRoom; error?: string };
      if (!response.ok || !payload.room) throw new Error(payload.error ?? 'Could not create the study room.');
      setRooms((current) => [payload.room as StudyRoom, ...current.filter((room) => room.id !== payload.room?.id)]);
      activateRoom(payload.room);
      setRoomName('');
      setCreateObjective('');
      notify('Study room created. Your timer is ready.', 'success');
    } catch (createError) {
      const message = createError instanceof Error ? createError.message : 'Could not create the study room.';
      setError(message);
      notify(message, 'error');
    } finally {
      setPending(false);
    }
  }

  async function joinRoom(input: { roomId?: string; code?: string }): Promise<void> {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/study-rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, ...(displayName.trim() ? { displayName: displayName.trim() } : {}) }),
      });
      const payload = await response.json() as { room?: StudyRoom; error?: string };
      if (!response.ok || !payload.room) throw new Error(payload.error ?? 'Could not join the study room.');
      setRooms((current) => [payload.room as StudyRoom, ...current.filter((room) => room.id !== payload.room?.id)]);
      activateRoom(payload.room);
      setJoinCode('');
      notify(`Joined ${payload.room.name}.`, 'success');
    } catch (joinError) {
      const message = joinError instanceof Error ? joinError.message : 'Could not join the study room.';
      setError(message);
      notify(message, 'error');
    } finally {
      setPending(false);
    }
  }

  async function leaveRoom(): Promise<void> {
    if (!activeRoom) return;
    const room = activeRoom;
    try {
      const response = await fetch(`/api/study-rooms/${room.id}/leave`, { method: 'POST' });
      const payload = await response.json() as { success?: boolean; roomClosed?: boolean; error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not leave the room.');
      setActiveRoomId('');
      setPresence((current) => ({ ...current, roomId: '' }));
      if (payload.roomClosed) setRooms((current) => current.filter((item) => item.id !== room.id));
      else await refreshRooms();
      notify(payload.roomClosed ? 'Room closed because it had no active members.' : 'You left the room.', 'info');
    } catch (leaveError) {
      notify(leaveError instanceof Error ? leaveError.message : 'Could not leave the room.', 'error');
    }
  }

  async function deleteRoom(): Promise<void> {
    if (!activeRoom || !activeRoom.isOwner) return;
    if (!window.confirm(`Delete “${activeRoom.name}” and remove its participants?`)) return;
    try {
      const response = await fetch(`/api/study-rooms/${activeRoom.id}`, { method: 'DELETE' });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not delete the room.');
      setRooms((current) => current.filter((room) => room.id !== activeRoom.id));
      setActiveRoomId('');
      setPresence((current) => ({ ...current, roomId: '' }));
      notify('Study room deleted.', 'success');
    } catch (deleteError) {
      notify(deleteError instanceof Error ? deleteError.message : 'Could not delete the room.', 'error');
    }
  }

  async function copyCode(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      notify('Room code copied.', 'success');
    } catch {
      notify(`Room code: ${code}`, 'info');
    }
  }

  function startFocus(): void {
    setPresence((current) => ({ ...current, roomId: activeRoomId, status: 'studying', remainingSeconds: current.durationMinutes * 60 }));
  }

  const statusParticipants = activeRoom?.participants ?? [];
  const ownParticipant = statusParticipants.find((participant) => participant.isSelf);

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-9 lg:gap-8 lg:px-8">
      <Reveal>
        <header className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-6 text-white shadow-2xl shadow-indigo-950/15 sm:p-8 lg:p-10">
          <div aria-hidden="true" className="absolute -right-12 -top-24 h-72 w-72 rounded-full bg-fuchsia-300/25 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white/90"><UsersRound className="h-3.5 w-3.5" aria-hidden="true" /> Live focus rooms</p>
              <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">Study together, quietly.</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">Join a small focus room, share what you’re working on, and keep a gentle timer beside your study group.</p>
            </div>
            <CappyMascot expression="focus" size={130} className="self-center drop-shadow-xl sm:self-auto" />
          </div>
          <div className="relative z-10 mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85"><Activity className="h-3.5 w-3.5" aria-hidden="true" />Presence expires after two quiet minutes.</div>
        </header>
      </Reveal>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.5fr)]">
        <aside className="grid gap-5">
          <Reveal delay={0.04}>
            <form onSubmit={(event) => void createRoom(event)} className="grid gap-3 rounded-[1.6rem] border border-white/80 bg-white/90 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">Start a small group</p><h2 className="mt-1 font-serif text-2xl font-semibold">Create a room</h2></div>
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Room name<input required minLength={2} maxLength={60} value={roomName} onChange={(event) => setRoomName(event.target.value)} placeholder="Class 10 revision" className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /></label>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Subject<select value={createSubject} onChange={(event) => setCreateSubject(event.target.value)} className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950 outline-none focus:border-indigo-400"><option value="">Any subject</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
                <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Member limit<select value={maxMembers} onChange={(event) => setMaxMembers(Number(event.target.value))} className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950 outline-none focus:border-indigo-400">{[2, 5, 10, 20, 30].map((count) => <option key={count} value={count}>{count} students</option>)}</select></label>
              </div>
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Study objective <input maxLength={160} value={createObjective} onChange={(event) => setCreateObjective(event.target.value)} placeholder="Revise quadratic equations" className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950 outline-none focus:border-indigo-400" /></label>
              <div className="flex items-center justify-between rounded-xl border border-indigo-50 bg-indigo-50/50 px-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-950"><LockKeyhole className="h-4 w-4 text-indigo-600" aria-hidden="true" />Private room</span>
                <button type="button" role="switch" aria-checked={isPrivate} onClick={() => setIsPrivate((current) => !current)} className={`relative h-6 w-11 rounded-full transition ${isPrivate ? 'bg-indigo-600' : 'bg-slate-300'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${isPrivate ? 'left-6' : 'left-1'}`} /></button>
              </div>
              <button type="submit" disabled={pending} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-4 text-sm font-bold text-white shadow-md shadow-indigo-500/20 disabled:opacity-60"><Plus className="h-4 w-4" aria-hidden="true" />Create study room</button>
            </form>
          </Reveal>

          <Reveal delay={0.08}>
            <form onSubmit={(event) => { event.preventDefault(); void joinRoom({ code: joinCode }); }} className="grid gap-3 rounded-[1.6rem] border border-white/80 bg-white/90 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">Have an invite?</p><h2 className="mt-1 font-serif text-2xl font-semibold">Join by code</h2></div>
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Room code<input value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} required minLength={5} maxLength={24} placeholder="FOCUS-4821" className="min-h-10 rounded-xl border border-cyan-100 bg-white px-3 font-mono text-sm font-bold tracking-wider text-indigo-950 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" /></label>
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Display name <span className="font-normal normal-case tracking-normal">(optional alias)</span><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={24} placeholder={studentName.split(/\s+/)[0] ?? 'Student'} className="min-h-10 rounded-xl border border-cyan-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950 outline-none focus:border-cyan-400" /></label>
              <button type="submit" disabled={pending || joinCode.trim().length === 0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 px-4 text-sm font-bold text-cyan-900 transition hover:bg-cyan-100 disabled:opacity-60"><DoorOpen className="h-4 w-4" aria-hidden="true" />Join room</button>
            </form>
          </Reveal>

          {myRooms.length > 0 ? <Reveal delay={0.1}><section className="rounded-[1.6rem] border border-white/80 bg-white/85 p-5 shadow-lg shadow-indigo-950/5"><h2 className="font-serif text-xl font-semibold">Your rooms</h2><div className="mt-3 grid gap-2">{myRooms.map((room) => <button key={room.id} type="button" onClick={() => activateRoom(room)} className={`flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm font-semibold ${activeRoomId === room.id ? 'border-indigo-300 bg-indigo-50 text-indigo-950' : 'border-slate-100 bg-white text-slate-700 hover:bg-indigo-50'}`}><span className="truncate">{room.name}</span><span className="shrink-0 text-xs font-medium text-slate-500">{room.participantCount}/{room.maxMembers}</span></button>)}</div></section></Reveal> : null}
        </aside>

        <section className="grid min-w-0 gap-5">
          {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p> : null}
          {activeRoom ? <Reveal key={activeRoom.id}>
            <section className="overflow-hidden rounded-[1.8rem] border border-white/80 bg-white/90 shadow-xl shadow-indigo-950/5 backdrop-blur-xl">
              <div className="bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 p-5 text-white sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">{activeRoom.isPrivate ? 'Private focus room' : 'Public focus room'}</p><h2 className="mt-1 break-words font-serif text-2xl font-semibold text-white sm:text-3xl">{activeRoom.name}</h2><p className="mt-2 text-sm text-white/80">{activeRoom.participantCount} of {activeRoom.maxMembers} active</p></div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => void copyCode(activeRoom.code)} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-bold tracking-wider text-white"><span>{activeRoom.code}</span><Copy className="h-3.5 w-3.5" aria-hidden="true" /></button>
                    {activeRoom.isOwner ? <button type="button" onClick={() => void deleteRoom()} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rose-200/50 bg-rose-500/20 px-3 text-xs font-bold text-white"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" />Delete</button> : null}
                    <button type="button" onClick={() => void leaveRoom()} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-bold text-white"><DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />Leave</button>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 p-4 sm:p-6">
                <section className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-cyan-50/70 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Your presence</p><p className="mt-1 text-sm text-slate-600">Other people see only your display name and study status.</p></div><span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusClasses(presence.status)}`}>{statusLabel(presence.status)}</span></div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Subject<select value={presence.subject} onChange={(event) => setPresence((current) => ({ ...current, subject: event.target.value }))} className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950"><option value="">Choose subject</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
                    <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">Objective<input value={presence.objective} onChange={(event) => setPresence((current) => ({ ...current, objective: event.target.value }))} maxLength={160} placeholder="What are you focusing on?" className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium normal-case tracking-normal text-indigo-950" /></label>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor="room-focus-duration">Focus duration</label>
                    <select id="room-focus-duration" value={presence.durationMinutes} onChange={(event) => setPresence((current) => ({ ...current, durationMinutes: Number(event.target.value) }))} className="min-h-10 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-semibold text-indigo-900">{[25, 45, 60, 90].map((minutes) => <option key={minutes} value={minutes}>{minutes} minute focus</option>)}</select>
                    <button type="button" onClick={startFocus} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800"><Timer className="h-4 w-4" aria-hidden="true" />Start focus</button>
                    <button type="button" onClick={() => setPresence((current) => ({ ...current, status: 'break' }))} className="min-h-10 rounded-xl border border-amber-200 bg-amber-50 px-3 text-sm font-semibold text-amber-900 hover:bg-amber-100">Break</button>
                    <button type="button" onClick={() => setPresence((current) => ({ ...current, status: 'idle' }))} className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Idle</button>
                  </div>
                </section>

                <section>
                  <div className="mb-3 flex items-center justify-between gap-2"><div><h3 className="font-serif text-xl font-semibold">People in the room</h3><p className="mt-1 text-xs text-slate-500">Presence updates every five seconds.</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800"><RefreshCw className="h-3 w-3" aria-hidden="true" />Live</span></div>
                  {statusParticipants.length > 0 ? <div className="grid gap-3 sm:grid-cols-2">
                    {statusParticipants.map((participant, index) => {
                      const remaining = participant.isSelf && presence.roomId === activeRoom.id ? presence.remainingSeconds : Math.max(0, participant.remainingSeconds - Math.floor((clockNow - new Date(participant.lastPingAt).getTime()) / 1000));
                      return <article key={`${participant.displayName}-${index}`} className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm shadow-indigo-950/5">
                        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate font-semibold text-indigo-950">{participant.displayName}{participant.isSelf ? <span className="ml-1.5 text-xs font-medium text-violet-600">you</span> : null}</p><p className="mt-1 text-[11px] text-slate-500">{timeSince(participant.lastPingAt, clockNow)}</p></div><span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusClasses(participant.status)}`}>{statusLabel(participant.isSelf ? presence.status : participant.status)}</span></div>
                        {participant.subject ? <p className="mt-3 text-xs font-semibold text-cyan-800">{participant.subject}</p> : null}
                        {participant.objective ? <p className="mt-1 text-sm leading-relaxed text-slate-600">{participant.objective}</p> : null}
                        {participant.status === 'studying' || participant.isSelf ? <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-indigo-900"><Clock3 className="h-4 w-4" aria-hidden="true" /><span className="font-mono text-lg font-bold tabular-nums">{formatClock(remaining)}</span><span className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">remaining</span></div> : null}
                      </article>;
                    })}
                  </div> : <div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-6 text-center"><UsersRound className="mx-auto h-7 w-7 text-indigo-400" aria-hidden="true" /><p className="mt-2 text-sm font-semibold text-indigo-950">You’re the first one here.</p><p className="mt-1 text-xs text-slate-500">Share the room code so others can join.</p></div>}
                  {ownParticipant ? <p className="mt-3 text-xs text-slate-500">Your updates are visible to this room until you leave or your presence goes quiet for two minutes.</p> : null}
                </section>
              </div>
            </section>
          </Reveal> : null}

          <Reveal delay={0.06}>
            <section className="rounded-[1.8rem] border border-white/80 bg-white/88 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">Open to join</p><h2 className="mt-1 font-serif text-2xl font-semibold">Public rooms</h2></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">{publicRooms.length} available</span></div>
              {loading ? <p className="mt-5 inline-flex items-center gap-2 text-sm text-slate-500"><RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />Loading rooms…</p> : publicRooms.length > 0 ? <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {publicRooms.map((room) => <article key={room.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/70 p-4">
                  <div><div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-indigo-950">{room.name}</h3><span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800">Public</span></div>{room.subject ? <span className="mt-2 inline-flex rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-800">{room.subject}</span> : null}<p className="mt-2 text-xs text-slate-500">{room.participantCount} active / up to {room.maxMembers}</p></div>
                  {room.isMember ? <button type="button" onClick={() => activateRoom(room)} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-3 text-sm font-bold text-indigo-800 hover:bg-indigo-50">Open room<ArrowRight className="h-4 w-4" aria-hidden="true" /></button> : <button type="button" disabled={pending || room.participantCount >= room.maxMembers} onClick={() => void joinRoom({ roomId: room.id })} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{room.participantCount >= room.maxMembers ? 'Room full' : 'Join room'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>}
                </article>)}
              </div> : <p className="mt-4 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-5 text-sm text-slate-600">No public rooms are open right now. Start one above and invite a study partner.</p>}
            </section>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
