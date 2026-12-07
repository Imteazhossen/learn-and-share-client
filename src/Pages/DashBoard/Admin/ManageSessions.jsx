// src/Pages/DashBoard/Admin/ManageSessions.jsx
// =====================================================================
//  LEARN&SHARE — ADMIN SESSION MANAGEMENT  (class-based component)
//  View every session, edit its schedule and meeting info, cancel,
//  complete, reopen or delete it. Every change is saved through the backend
//  and both students get a notification.
//
//  File map:
//    A) Imports + settings     D) Small pieces (Reveal, CountUp, modals, card)
//    B) Helper functions       E) SessionsApi (server calls only)
//    C) Page CSS               F) ManageSessionsView (class component)
//                              G) ManageSessions (export, hands hooks to the class)
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
    FaCalendarAlt, FaHourglassHalf, FaCheckCircle, FaBan, FaExclamationTriangle, FaSearch, FaTimes,
    FaChevronLeft, FaChevronRight, FaInbox, FaEye, FaPen, FaUndo, FaTrashAlt, FaCheck, FaRegClock,
    FaVideo, FaMapMarkerAlt, FaArrowRight, FaLayerGroup,
} from 'react-icons/fa';

import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useAuth from '../../../Hooks/useAuth';
import Loading from '../../SharedComponents/Loading/Loading';

import boyImg from '../../../assets/boy.jpg';
import girlImg from '../../../assets/girl.jpg';

// ---------------------------------------------------------------------
// A) SETTINGS
// ---------------------------------------------------------------------
const PALETTE = { lavender: '#C7CAFF', pink: '#F6C2F5', sky: '#B4DCFE', mint: '#B5F0C0' };
const GOLD_SOFT = '#FFE08A';
const GREY_SOFT = '#E5E7EB';
const INK = '#1f2547';
const ACCENT = '#6c72e8';

const AVATARS = { male: boyImg, female: girlImg };
const POLL_MS = 60000;
const DURATIONS = [30, 45, 60, 90, 120];
const MODES = ['Online', 'In-person'];

const STATUS_INFO = {
    pending: { label: 'Pending', color: GOLD_SOFT },
    accepted: { label: 'Accepted', color: PALETTE.sky },
    completed: { label: 'Completed', color: PALETTE.mint },
    cancelled: { label: 'Cancelled', color: GREY_SOFT },
    rejected: { label: 'Declined', color: PALETTE.pink },
};
const STATUS_TABS = [
    { value: '', label: 'All', color: PALETTE.lavender },
    { value: 'pending', label: 'Pending', color: GOLD_SOFT },
    { value: 'accepted', label: 'Accepted', color: PALETTE.sky },
    { value: 'completed', label: 'Completed', color: PALETTE.mint },
    { value: 'cancelled', label: 'Cancelled', color: GREY_SOFT },
    { value: 'rejected', label: 'Declined', color: PALETTE.pink },
];
const FLAG_TEXT = { not_completed: 'Date passed, not completed', expired_request: 'Date passed, never answered' };

const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const SELECT = 'select select-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';
const PRIMARY_BTN = 'btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700';
const DANGER_BTN = 'btn btn-sm border-0 bg-rose-500 text-white hover:bg-rose-600';

// ---------------------------------------------------------------------
// B) HELPERS
// ---------------------------------------------------------------------
const prefersReducedMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const getErrorMessage = (error) =>
    error?.response?.data?.message ?? error?.message ?? 'Something went wrong. Please try again.';

// NOTE: <ToastContainer /> must be added ONCE in your app.
const showToast = (type, message) => {
    const show = toast?.[type] ?? toast;
    show(message, { position: 'top-right', autoClose: 3200 });
};

const pad = (n) => String(n).padStart(2, '0');

// "18:00" -> "6:00 PM"
const format12 = (time) => {
    const [hh, mm] = String(time ?? '').split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return '--';
    return `${hh % 12 === 0 ? 12 : hh % 12}:${pad(mm)} ${hh >= 12 ? 'PM' : 'AM'}`;
};

// "18:00" + 60 -> "6:00 PM – 7:00 PM"
const formatRange = (start, minutes) => {
    const [hh, mm] = String(start ?? '').split(':').map(Number);
    if (Number.isNaN(hh)) return '--';
    const end = hh * 60 + mm + (minutes ?? 60);
    return `${format12(start)} – ${format12(`${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)}`)}`;
};

// "2026-12-10" -> "Thu, 10 Dec"
const formatDay = (date) => {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    if (!y || !m || !d) return '-';
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
};

const formatStamp = (value) =>
    value ? new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '-';

const timeAgo = (value) => {
    const diff = Date.now() - new Date(value ?? 0).getTime();
    if (Number.isNaN(diff) || diff < 0) return 'just now';
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min} min ago`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.floor(hours / 24);
    return days < 30 ? `${days} d ago` : `${Math.floor(days / 30)} mo ago`;
};

const getSummary = (stats) => {
    if (!stats) return '';
    const base = `${stats.total} sessions, ${stats.upcomingWeek} coming up in the next 7 days.`;
    return stats.attention > 0
        ? `${base} ${stats.attention} ${stats.attention === 1 ? 'needs' : 'need'} your attention.`
        : `${base} Nothing is stuck.`;
};

// ---------------------------------------------------------------------
// C) PAGE CSS
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes ms-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(28px, -22px) scale(1.1); } }
  @keyframes ms-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes ms-ping { 0% { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0.5); } 100% { box-shadow: 0 0 0 10px rgba(108, 114, 232, 0); } }
  @keyframes ms-pop { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: none; } }
  .ms-blob { animation: ms-blob var(--dur, 18s) ease-in-out infinite; }
  .ms-grad { background-size: 220% 220%; animation: ms-grad 14s ease infinite; }
  .ms-ping { animation: ms-ping 1.8s ease-out infinite; }
  .ms-pop  { animation: ms-pop 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
  .ms-reveal { opacity: 0; transform: translateY(28px) scale(0.98); transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms); }
  .ms-reveal.is-in { opacity: 1; transform: none; }
  .ms-lift { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .ms-lift:hover { transform: translateY(-4px); box-shadow: 0 16px 32px -20px rgba(31, 37, 71, 0.4); }
  .ms-slide { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .ms-slide:hover { transform: translateX(4px); box-shadow: 0 12px 26px -18px rgba(31, 37, 71, 0.45); }
  @media (prefers-reduced-motion: reduce) {
    .ms-blob, .ms-grad, .ms-ping, .ms-pop { animation: none !important; }
    .ms-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .ms-lift, .ms-slide { transition: none; }
  }
`;

// ---------------------------------------------------------------------
// D) SMALL PIECES
// ---------------------------------------------------------------------
function useInView() {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const node = ref.current;
        if (!node) return undefined;
        if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
            setInView(true);
            return undefined;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry?.isIntersecting) {
                setInView(true);
                observer.disconnect();
            }
        }, { threshold: 0.12 });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);
    return [ref, inView];
}

function Reveal({ children, delay = 0, className = '' }) {
    const [ref, inView] = useInView();
    return <div ref={ref} className={`ms-reveal ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>{children}</div>;
}

function CountUp({ value, duration = 1100 }) {
    const [ref, inView] = useInView();
    const [shown, setShown] = useState(0);
    useEffect(() => {
        if (!inView) return undefined;
        const target = Number(value) || 0;
        if (prefersReducedMotion() || target === 0) {
            setShown(target);
            return undefined;
        }
        let frame;
        const start = performance.now();
        const tick = (now) => {
            const p = Math.min((now - start) / duration, 1);
            setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
            if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, value, duration]);
    return <span ref={ref}>{shown.toLocaleString()}</span>;
}

function Avatar({ gender, name, size = 40, className = '' }) {
    const src = AVATARS?.[gender];
    const style = { width: size, height: size };
    return src ? (
        <img src={src} alt={name ?? 'Student'} style={style} className={`shrink-0 rounded-full object-cover ${className}`} />
    ) : (
        <span style={{ ...style, backgroundColor: PALETTE.lavender, color: INK, fontSize: size * 0.4 }} className={`flex shrink-0 items-center justify-center rounded-full font-bold ${className}`}>
            {name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
        </span>
    );
}

function Chip({ children, color = '#f3f4f6' }) {
    return <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: color, color: INK }}>{children}</span>;
}

// Calendar tile: month on top, day number below
function DateTile({ date, color }) {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    const month = y ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'short' }) : '--';
    return (
        <div className="flex w-14 shrink-0 flex-col overflow-hidden rounded-2xl border border-gray-100 text-center shadow-sm">
            <span className="py-0.5 text-[10px] font-extrabold uppercase tracking-wider" style={{ backgroundColor: color, color: INK }}>{month}</span>
            <span className="py-1.5 text-xl font-extrabold leading-none text-gray-900">{d || '-'}</span>
        </div>
    );
}

function Modal({ title, onClose, children, wide = false }) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" aria-label={title} className={`${CARD} ms-pop max-h-[90vh] w-full overflow-auto p-6 shadow-xl ${wide ? 'max-w-xl' : 'max-w-md'}`}>
                <div className="mb-4 flex items-start justify-between gap-4">
                    <h3 className="text-lg font-black text-gray-900">{title}</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="btn btn-circle btn-ghost btn-xs"><FaTimes size={12} /></button>
                </div>
                {children}
            </div>
        </div>
    );
}

const Label = ({ text, children }) => (
    <label className="mb-3 block text-sm font-bold text-gray-700">
        {text}
        <div className="mt-1 font-normal">{children}</div>
    </label>
);

// Shows who teaches whom
function People({ s }) {
    return (
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1.5"><Avatar gender={s.teacher.gender} name={s.teacher.name} size={22} /> <b className="text-gray-800">{s.teacher.name}</b> teaches</span>
            <FaArrowRight size={9} className="text-gray-300" />
            <span className="inline-flex items-center gap-1.5"><Avatar gender={s.learner.gender} name={s.learner.name} size={22} /> <b className="text-gray-800">{s.learner.name}</b> learns</span>
        </div>
    );
}

// ---- Cancel / complete / reopen / delete (single or bulk) ----
function ActionModal({ modal, busy, onClose, onSubmit }) {
    const { kind, session, count } = modal;
    const isBulk = kind.startsWith('bulk-');
    const action = kind.replace('bulk-', '');
    const [text, setText] = useState('');
    const who = isBulk ? `${count} sessions` : `“${session.topic}”`;
    const title = { cancel: `Cancel ${who}?`, complete: `Complete ${who}?`, reopen: `Reopen ${who}?`, delete: `Delete ${who}?` }[action];

    return (
        <Modal title={title} onClose={onClose}>
            {!isBulk && (
                <div className="mb-3 rounded-2xl bg-gray-50 p-3">
                    <People s={session} />
                    <p className="mt-2 text-xs text-gray-500">{formatDay(session.date)} · {formatRange(session.startTime, session.durationMinutes)}</p>
                </div>
            )}

            {action === 'cancel' && <p className="mb-3 text-sm text-gray-600">Both students are told. The reason below is shown to them.</p>}
            {action === 'complete' && (
                <p className="mb-3 rounded-2xl p-3 text-sm" style={{ backgroundColor: `${PALETTE.mint}66`, color: INK }}>
                    Credits move now: <b>{session.learner.name}</b> pays <b>{session.creditCost}</b> and <b>{session.teacher.name}</b> earns <b>{session.creditReward}</b>.
                    This works only if the learner still has enough credits.
                </p>
            )}
            {action === 'reopen' && <p className="mb-3 text-sm text-gray-600">The session goes back to “Pending” and the teacher is asked to reply again. The learner needs {session.creditCost} available credits.</p>}
            {action === 'delete' && (
                <p className="mb-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">
                    Pending, accepted, declined and cancelled sessions are deleted for good (students are told if it was open). Completed sessions are only hidden from this list,
                    because wallets and ratings depend on them.
                </p>
            )}

            {(action === 'cancel' || action === 'complete') && (
                <Label text={action === 'cancel' ? 'Reason (the students will see it)' : 'Note (optional)'}>
                    <textarea rows={3} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className={TEXTAREA} />
                    <span className="text-xs text-gray-400">{text.length}/200</span>
                </Label>
            )}

            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="btn btn-sm btn-ghost">Back</button>
                <button type="button" disabled={busy} onClick={() => onSubmit({ reason: text.trim() })} className={action === 'cancel' || action === 'delete' ? DANGER_BTN : PRIMARY_BTN}>
                    {busy ? <span className="loading loading-spinner loading-xs" /> : null}
                    {{ cancel: 'Cancel session', complete: 'Complete session', reopen: 'Reopen', delete: 'Delete' }[action]}
                </button>
            </div>
        </Modal>
    );
}

// ---- Edit schedule + meeting info ----
function EditModal({ session, busy, onClose, onSubmit }) {
    const [form, setForm] = useState({
        date: session.date,
        startTime: session.startTime,
        durationMinutes: session.durationMinutes,
        mode: session.mode,
        meetingLink: session.meeting?.link ?? '',
        meetingLocation: session.meeting?.location ?? '',
        meetingNote: session.meeting?.note ?? '',
    });
    const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
    const needsMeeting = session.status === 'accepted';
    const meetingOk = !needsMeeting || form.meetingLink.trim() || form.meetingLocation.trim();

    return (
        <Modal title="Edit session" onClose={onClose} wide>
            <div className="mb-4 rounded-2xl bg-gray-50 p-3">
                <p className="text-sm font-extrabold text-gray-900">{session.topic}</p>
                <div className="mt-1.5"><People s={session} /></div>
            </div>

            <div className="grid gap-x-3 sm:grid-cols-2">
                <Label text="Date"><input type="date" value={form.date} onChange={set('date')} className={INPUT} /></Label>
                <Label text="Start time"><input type="time" value={form.startTime} onChange={set('startTime')} className={INPUT} /></Label>
                <Label text="Duration">
                    <select value={form.durationMinutes} onChange={set('durationMinutes')} className={SELECT}>
                        {DURATIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}
                    </select>
                </Label>
                <Label text="Mode">
                    <select value={form.mode} onChange={set('mode')} className={SELECT}>
                        {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                </Label>
            </div>
            <Label text={`Meeting link${needsMeeting ? ' (or a place below)' : ' (optional)'}`}>
                <input value={form.meetingLink} onChange={set('meetingLink')} placeholder="https://meet.google.com/..." className={INPUT} />
            </Label>
            <Label text="Meeting place (in-person)">
                <input maxLength={120} value={form.meetingLocation} onChange={set('meetingLocation')} className={INPUT} />
            </Label>
            <Label text="Meeting note (optional)">
                <input maxLength={200} value={form.meetingNote} onChange={set('meetingNote')} className={INPUT} />
            </Label>
            {!meetingOk && <p className="mb-2 text-xs font-semibold text-rose-500">An accepted session needs a meeting link or a place.</p>}

            <p className="text-xs text-gray-400">Both students are notified about the change.</p>
            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="btn btn-sm btn-ghost">Cancel</button>
                <button type="button" disabled={busy || !meetingOk} onClick={() => onSubmit({ ...form, durationMinutes: Number(form.durationMinutes) })} className={PRIMARY_BTN}>
                    {busy ? <span className="loading loading-spinner loading-xs" /> : <FaCheck size={11} />} Save changes
                </button>
            </div>
        </Modal>
    );
}

// ---- Full details (loads its own data) ----
function DetailsModal({ api, session, onClose }) {
    const [info, setInfo] = useState(null);

    useEffect(() => {
        let alive = true;
        api.details(session.id)
            .then((res) => alive && setInfo(res))
            .catch((error) => {
                showToast('error', getErrorMessage(error));
                onClose();
            });
        return () => { alive = false; };
    }, [api, session.id, onClose]);

    const s = info ?? session;
    const st = STATUS_INFO[s.status] ?? STATUS_INFO.pending;

    return (
        <Modal title="Session details" onClose={onClose} wide>
            <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-lg font-black text-gray-900">{s.topic}</h4>
                <Chip color={st.color}>{st.label}</Chip>
                <Chip color={`${PALETTE.lavender}99`}>{s.mode}</Chip>
            </div>
            <div className="mt-2"><People s={s} /></div>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-700">
                <FaRegClock size={12} /> {formatDay(s.date)} · {formatRange(s.startTime, s.durationMinutes)}
            </p>
            {s.objectives && <p className="mt-3 rounded-2xl bg-gray-50 p-3 text-sm text-gray-600">{s.objectives}</p>}

            {s.meeting && (s.meeting.link || s.meeting.location) && (
                <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                    {s.meeting.link ? <FaVideo size={12} /> : <FaMapMarkerAlt size={12} />}
                    {s.meeting.link ? <a href={s.meeting.link} target="_blank" rel="noopener noreferrer" className="link link-primary break-all">{s.meeting.link}</a> : s.meeting.location}
                    {s.meeting.note ? <span className="text-gray-400">· {s.meeting.note}</span> : null}
                </p>
            )}
            {s.statusReason && <p className="mt-3 text-xs font-semibold text-rose-600">Reason: {s.statusReason}</p>}

            <div className="mt-3 flex flex-wrap gap-1.5">
                <Chip color={`${PALETTE.sky}99`}>Learner pays {s.creditCost}</Chip>
                <Chip color={`${PALETTE.mint}99`}>Teacher earns {s.creditReward}</Chip>
                {s.withinAvailability === false && <Chip color={GOLD_SOFT}>Outside the teacher’s free time</Chip>}
                {(s.flags ?? []).map((f) => <Chip key={f} color="#fecaca">{FLAG_TEXT[f]}</Chip>)}
            </div>

            {!info ? (
                <p className="py-8 text-center"><span className="loading loading-spinner loading-sm" /></p>
            ) : (
                <>
                    <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs font-bold">
                        <span className="rounded-2xl px-3 py-2" style={{ backgroundColor: `${PALETTE.lavender}88`, color: INK }}>{info.teacher.name}: {info.teacherBalance} credits</span>
                        <span className="rounded-2xl px-3 py-2" style={{ backgroundColor: `${PALETTE.pink}88`, color: INK }}>{info.learner.name}: {info.learnerBalance} credits</span>
                    </div>

                    <h5 className="mb-2 mt-5 text-sm font-extrabold text-gray-900">History</h5>
                    <ul className="space-y-1.5">
                        {[...info.history].reverse().map((h, i) => (
                            <li key={i} className="flex items-center gap-3 rounded-2xl border border-gray-100 p-2.5 text-xs">
                                <Chip color={(STATUS_INFO[h.status] ?? STATUS_INFO.pending).color}>{(STATUS_INFO[h.status] ?? STATUS_INFO.pending).label}</Chip>
                                <span className="min-w-0 flex-1 truncate text-gray-600">{h.note || 'Status changed'} · {h.by}</span>
                                <span className="shrink-0 text-gray-400">{formatStamp(h.at)}</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Modal>
    );
}

// ---- One session card ----
function SessionCard({ s, selected, onSelect, onAction, busy }) {
    const st = STATUS_INFO[s.status] ?? STATUS_INFO.pending;
    const open = s.status === 'pending' || s.status === 'accepted';

    return (
        <li className="ms-lift rounded-3xl border border-gray-100 bg-white p-4 shadow-sm md:p-5">
            <div className="flex gap-3">
                <input type="checkbox" checked={selected} onChange={() => onSelect(s.id)} aria-label={`Select ${s.topic}`} className="checkbox checkbox-sm mt-3" />
                <DateTile date={s.date} color={st.color} />

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-extrabold text-gray-900">{s.topic}</h3>
                        <Chip color={st.color}>{st.label}</Chip>
                        <Chip color={`${PALETTE.lavender}99`}>{s.mode}</Chip>
                        {s.flags.map((f) => (
                            <span key={f} className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700"><FaExclamationTriangle size={9} /> {FLAG_TEXT[f]}</span>
                        ))}
                    </div>

                    <div className="mt-2"><People s={s} /></div>

                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-gray-500">
                        <span className="inline-flex items-center gap-1.5"><FaRegClock size={10} /> {formatDay(s.date)} · {formatRange(s.startTime, s.durationMinutes)}</span>
                        {s.meeting?.link && <span className="inline-flex items-center gap-1.5"><FaVideo size={10} /> Link added</span>}
                        {s.meeting?.location && <span className="inline-flex items-center gap-1.5"><FaMapMarkerAlt size={10} /> {s.meeting.location}</span>}
                        <span className="text-gray-400">Requested {timeAgo(s.createdAt)}</span>
                    </p>
                    {s.statusReason && <p className="mt-1.5 text-xs font-semibold text-rose-600">Reason: {s.statusReason}</p>}
                </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3">
                <button type="button" onClick={() => onAction('details', s)} className="btn btn-sm btn-ghost"><FaEye size={11} /> Details</button>
                {open && <button type="button" disabled={busy} onClick={() => onAction('edit', s)} className="btn btn-sm btn-outline"><FaPen size={10} /> Edit</button>}
                {s.status === 'accepted' && <button type="button" disabled={busy} onClick={() => onAction('complete', s)} className={PRIMARY_BTN}><FaCheck size={11} /> Complete</button>}
                {open && <button type="button" disabled={busy} onClick={() => onAction('cancel', s)} className="btn btn-sm btn-ghost text-rose-500 hover:bg-rose-50"><FaBan size={11} /> Cancel</button>}
                {(s.status === 'rejected' || s.status === 'cancelled') && <button type="button" disabled={busy} onClick={() => onAction('reopen', s)} className="btn btn-sm btn-outline"><FaUndo size={10} /> Reopen</button>}
                <button type="button" disabled={busy} onClick={() => onAction('delete', s)} className="btn btn-sm btn-ghost text-rose-600 hover:bg-rose-50"><FaTrashAlt size={11} /> Delete</button>
            </div>
        </li>
    );
}

// ---------------------------------------------------------------------
// E) SessionsApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class SessionsApi {
    constructor(http, email) {
        this.http = http;
        this.base = `/admin/sessions/${encodeURIComponent(email ?? '')}`;
    }

    async list(params) {
        return (await this.http.get(this.base, { params }))?.data;
    }

    async details(id) {
        return (await this.http.get(`${this.base}/${id}`))?.data;
    }

    async edit(id, body) {
        return (await this.http.patch(`${this.base}/${id}`, body))?.data;
    }

    async act(id, action, body) {
        return (await this.http.patch(`${this.base}/${id}/${action}`, body))?.data;
    }

    async remove(id) {
        return (await this.http.delete(`${this.base}/${id}`))?.data;
    }

    async bulk(body) {
        return (await this.http.post(`${this.base}/bulk`, body))?.data;
    }
}

// ---------------------------------------------------------------------
// F) ManageSessionsView — the class component
// ---------------------------------------------------------------------
class ManageSessionsView extends Component {
    constructor(props) {
        super(props);
        this.api = new SessionsApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;
        this.searchTimer = null;

        this.state = {
            data: { items: [], page: 1, hasMore: false, total: 0, stats: null },
            loading: true,
            loadError: '',
            status: '',
            attention: false,
            search: '',
            q: '',
            sort: 'newest',
            page: 1,
            selected: new Set(),
            modal: null,
            busy: false,
        };
    }

    componentDidMount() {
        this.isAlive = true;
        this.load(false);
        this.pollTimer = setInterval(() => this.load(true), POLL_MS);
    }

    componentDidUpdate(prevProps) {
        if (this.props?.email && prevProps?.email !== this.props.email) {
            this.api = new SessionsApi(this.props.axiosSecure, this.props.email);
            this.load(false);
        }
    }

    componentWillUnmount() {
        this.isAlive = false;
        clearInterval(this.pollTimer);
        clearTimeout(this.searchTimer);
    }

    safeSetState = (update) => {
        if (this.isAlive) this.setState(update);
    };

    // ---------- loading ----------
    load = async (silent) => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }
        if (silent && typeof document !== 'undefined' && document.hidden) return;

        const { status, attention, q, sort, page } = this.state;
        if (!silent) this.safeSetState({ loading: true, loadError: '' });
        try {
            const data = await this.api.list({ status, q, sort, page, limit: 10, ...(attention ? { attention: 'true' } : {}) });
            this.safeSetState((prev) => ({
                data,
                loading: false,
                loadError: '',
                selected: new Set([...prev.selected].filter((id) => data.items.some((s) => s.id === id))),
            }));
        } catch (error) {
            if (!silent) this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    setFilter = (patch) => this.setState({ ...patch, page: 1, selected: new Set() }, () => this.load(false));

    onSearch = (value) => {
        this.setState({ search: value });
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.setFilter({ q: value.trim() }), 350);
    };

    goToPage = (page) => this.setState({ page, selected: new Set() }, () => this.load(false));

    // ---------- selection ----------
    toggle = (id) =>
        this.setState((prev) => {
            const next = new Set(prev.selected);
            next.has(id) ? next.delete(id) : next.add(id);
            return { selected: next };
        });

    toggleAll = () =>
        this.setState((prev) => {
            const ids = prev.data.items.map((s) => s.id);
            const all = ids.length > 0 && ids.every((id) => prev.selected.has(id));
            return { selected: all ? new Set() : new Set(ids) };
        });

    // ---------- actions ----------
    onAction = (kind, session) => this.setState({ modal: { kind, session } });
    closeModal = () => this.setState({ modal: null });

    // Runs one server call, then refreshes the list
    runAction = async (work, successText) => {
        this.setState({ busy: true });
        try {
            const message = await work();
            showToast('success', message ?? successText);
            this.safeSetState({ modal: null, selected: new Set() });
            await this.load(true);
        } catch (error) {
            showToast('error', getErrorMessage(error));
        } finally {
            this.safeSetState({ busy: false });
        }
    };

    submitAction = ({ reason }) => {
        const { kind, session } = this.state.modal;

        if (kind.startsWith('bulk-')) {
            const action = kind.replace('bulk-', '');
            return this.runAction(async () => {
                const res = await this.api.bulk({ action, ids: [...this.state.selected], reason });
                if (res?.failed?.length) {
                    showToast('warning', `${res.done} done, ${res.failed.length} failed: ${res.failed[0].message}`);
                    return `${res.done} sessions updated`;
                }
                return `${res?.done ?? 0} sessions updated`;
            });
        }
        if (kind === 'delete') {
            return this.runAction(async () => {
                const res = await this.api.remove(session.id);
                return res?.archived ? 'Hidden from this list. The wallet history stays.' : 'Session deleted';
            });
        }
        return this.runAction(async () => {
            await this.api.act(session.id, kind, { reason });
            return { cancel: 'Session cancelled', complete: 'Session completed and credits moved', reopen: 'Session reopened' }[kind];
        });
    };

    submitEdit = (form) => {
        const { session } = this.state.modal;
        return this.runAction(async () => {
            await this.api.edit(session.id, form);
            return 'Session updated. Both students were notified.';
        });
    };

    // =================================================================
    //  RENDER HELPERS
    // =================================================================
    renderHero() {
        const stats = this.state.data?.stats;
        return (
            <section className="ms-grad relative overflow-hidden rounded-[2rem] border border-white p-6 shadow-sm md:p-8" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.sky}, ${PALETTE.lavender}, ${PALETTE.mint})`, color: INK }}>
                <span aria-hidden="true" className="ms-blob pointer-events-none absolute -left-12 -top-14 h-52 w-52 rounded-full bg-white/40 blur-2xl" />
                <span aria-hidden="true" className="ms-blob pointer-events-none absolute -bottom-16 right-1/3 h-52 w-52 rounded-full bg-white/30 blur-2xl" style={{ '--dur': '24s' }} />
                <div className="relative flex flex-wrap items-end justify-between gap-6">
                    <Reveal>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold uppercase tracking-wider backdrop-blur">
                            <FaCalendarAlt size={11} /> Admin session management
                        </p>
                        <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">Manage sessions</h1>
                        <p className="mt-2 max-w-xl text-base font-medium opacity-80">{getSummary(stats)}</p>
                    </Reveal>
                    {stats?.attention > 0 && (
                        <Reveal delay={120}>
                            <button type="button" onClick={() => this.setFilter({ attention: true, status: '' })} className="ms-ping inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-extrabold">
                                <FaExclamationTriangle size={11} /> {stats.attention} need attention
                            </button>
                        </Reveal>
                    )}
                </div>
            </section>
        );
    }

    renderKpis() {
        const stats = this.state.data?.stats;
        if (!stats) return null;

        const cards = [
            { key: 'total', icon: FaLayerGroup, label: 'All sessions', color: PALETTE.lavender, value: stats.total, hint: `${stats.cancelled + stats.rejected} cancelled or declined`, on: () => this.setFilter({ status: '', attention: false }) },
            { key: 'pending', icon: FaHourglassHalf, label: 'Pending', color: GOLD_SOFT, value: stats.pending, hint: 'Waiting for a teacher', on: () => this.setFilter({ status: 'pending', attention: false }) },
            { key: 'accepted', icon: FaCalendarAlt, label: 'Accepted', color: PALETTE.sky, value: stats.accepted, hint: `${stats.upcomingWeek} in the next 7 days`, on: () => this.setFilter({ status: 'accepted', attention: false }) },
            { key: 'completed', icon: FaCheckCircle, label: 'Completed', color: PALETTE.mint, value: stats.completed, hint: 'Credits already moved', on: () => this.setFilter({ status: 'completed', attention: false }) },
        ];

        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map((c, i) => {
                    const Icon = c.icon;
                    return (
                        <Reveal key={c.key} delay={i * 90} className="h-full">
                            <button type="button" onClick={c.on} className="ms-lift flex h-full w-full flex-col rounded-3xl p-5 text-left" style={{ backgroundImage: `linear-gradient(135deg, ${c.color}, ${c.color}99)`, color: INK }}>
                                <span className="flex items-center justify-between">
                                    <span className="text-xs font-extrabold uppercase tracking-wide opacity-70">{c.label}</span>
                                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/60"><Icon size={14} /></span>
                                </span>
                                <span className="mt-3 text-4xl font-black leading-none"><CountUp value={c.value} /></span>
                                <span className="mt-2 text-xs font-medium opacity-70">{c.hint}</span>
                            </button>
                        </Reveal>
                    );
                })}
            </div>
        );
    }

    renderToolbar() {
        const { status, attention, search, sort } = this.state;
        return (
            <Reveal>
                <section className={`${CARD} flex flex-wrap items-center gap-3 p-4`}>
                    <div className="flex flex-wrap gap-1.5" role="tablist">
                        {STATUS_TABS.map((t) => {
                            const active = status === t.value && !attention;
                            return (
                                <button key={t.label} type="button" role="tab" aria-selected={active} onClick={() => this.setFilter({ status: t.value, attention: false })} className="rounded-full px-4 py-1.5 text-xs font-extrabold transition hover:-translate-y-0.5" style={{ backgroundColor: active ? t.color : '#f3f4f6', color: INK, boxShadow: active ? `0 0 0 2px ${ACCENT}55` : 'none' }}>
                                    {t.label}
                                </button>
                            );
                        })}
                        <button type="button" aria-pressed={attention} onClick={() => this.setFilter({ attention: !attention, status: '' })} className="rounded-full px-4 py-1.5 text-xs font-extrabold transition hover:-translate-y-0.5" style={{ backgroundColor: attention ? '#fecaca' : '#f3f4f6', color: INK, boxShadow: attention ? `0 0 0 2px ${ACCENT}55` : 'none' }}>
                            Needs attention
                        </button>
                    </div>
                    <label className="relative ml-auto min-w-[200px] flex-1 sm:max-w-xs">
                        <FaSearch size={12} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input value={search} onChange={(e) => this.onSearch(e.target.value)} placeholder="Search topic, name or email" aria-label="Search sessions" className={`${INPUT} input-sm pl-9`} />
                    </label>
                    <select value={sort} onChange={(e) => this.setFilter({ sort: e.target.value })} aria-label="Sort sessions" className="select select-bordered select-sm bg-white">
                        <option value="newest">Newest requests</option>
                        <option value="soonest">Soonest date first</option>
                        <option value="oldest">Oldest requests</option>
                    </select>
                </section>
            </Reveal>
        );
    }

    renderBulkBar() {
        const { data, selected } = this.state;
        if (data.items.length === 0) return null;
        const all = data.items.every((s) => selected.has(s.id));

        return (
            <div className="flex flex-wrap items-center gap-3 px-1 text-sm">
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-gray-600">
                    <input type="checkbox" checked={all} onChange={this.toggleAll} className="checkbox checkbox-sm" /> Select all on this page
                </label>
                {selected.size > 0 && (
                    <div className="ms-pop flex flex-wrap items-center gap-2 rounded-full px-3 py-1" style={{ backgroundColor: `${PALETTE.lavender}88` }}>
                        <span className="text-xs font-extrabold" style={{ color: INK }}>{selected.size} selected</span>
                        <button type="button" onClick={() => this.setState({ modal: { kind: 'bulk-cancel', count: selected.size } })} className="btn btn-xs btn-outline">Cancel</button>
                        <button type="button" onClick={() => this.setState({ modal: { kind: 'bulk-delete', count: selected.size } })} className="btn btn-xs border-0 bg-rose-500 text-white hover:bg-rose-600">Delete</button>
                    </div>
                )}
                <span className="ml-auto text-xs font-semibold text-gray-400">{data.total} {data.total === 1 ? 'session' : 'sessions'}</span>
            </div>
        );
    }

    renderList() {
        const { data, selected, busy, page } = this.state;

        if (data.items.length === 0) {
            return (
                <div className="rounded-3xl bg-gray-50 px-4 py-14 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: PALETTE.sky, color: INK }}><FaInbox size={18} /></span>
                    <p className="text-sm font-semibold text-gray-700">No sessions found</p>
                    <p className="text-xs text-gray-400">Try another status or clear the search.</p>
                </div>
            );
        }

        return (
            <>
                <ul className="space-y-4">
                    {data.items.map((s, i) => (
                        <Reveal key={s.id} delay={Math.min(i, 5) * 60}>
                            <SessionCard s={s} selected={selected.has(s.id)} onSelect={this.toggle} onAction={this.onAction} busy={busy} />
                        </Reveal>
                    ))}
                </ul>
                {(page > 1 || data.hasMore) && (
                    <div className="mt-6 flex items-center justify-center gap-3">
                        <button type="button" disabled={page <= 1} onClick={() => this.goToPage(page - 1)} className="btn btn-sm btn-outline"><FaChevronLeft size={10} /> Previous</button>
                        <span className="text-xs font-bold text-gray-500">Page {page}</span>
                        <button type="button" disabled={!data.hasMore} onClick={() => this.goToPage(page + 1)} className="btn btn-sm btn-outline">Next <FaChevronRight size={10} /></button>
                    </div>
                )}
            </>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError, modal, busy, data } = this.state;

        if (loading && !data.stats) return <Loading message="Loading sessions..." />;

        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load the sessions</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={() => this.load(false)} className={`${PRIMARY_BTN} mt-4`}>Try again</button>
                </div>
            );
        }

        return (
            <div className="mx-auto max-w-7xl space-y-6">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderKpis()}
                {this.renderToolbar()}
                <div className="space-y-3">
                    {this.renderBulkBar()}
                    <div className={loading ? 'pointer-events-none opacity-60 transition' : 'transition'}>{this.renderList()}</div>
                </div>

                {modal?.kind === 'details' && <DetailsModal api={this.api} session={modal.session} onClose={this.closeModal} />}
                {modal?.kind === 'edit' && <EditModal session={modal.session} busy={busy} onClose={this.closeModal} onSubmit={this.submitEdit} />}
                {modal && !['details', 'edit'].includes(modal.kind) && (
                    <ActionModal key={modal.kind + (modal.session?.id ?? 'bulk')} modal={modal} busy={busy} onClose={this.closeModal} onSubmit={this.submitAction} />
                )}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component — it only calls hooks and passes props
// ---------------------------------------------------------------------
export default function ManageSessions() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};

    return <ManageSessionsView axiosSecure={axiosSecure} email={(user?.email ?? '').trim().toLowerCase()} />;
}