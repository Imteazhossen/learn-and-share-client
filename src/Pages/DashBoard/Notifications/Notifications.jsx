// src/Pages/Dashboard/Notifications/Notifications.jsx
// =====================================================================
//  LEARN&SHARE — NOTIFICATIONS PAGE  (class-based component)
// =====================================================================
//  What the student sees here:
//    1. Every notification about their sessions:
//         - someone REQUESTED a session with them
//         - their request was ACCEPTED or DECLINED
//         - a session was CANCELLED or COMPLETED
//    2. RELATED INFORMATION under each one: tap a notification to open the
//       session ticket (topic, date, time, who, status, meeting link/place)
//    3. A live COUNTDOWN to their next accepted session
//    4. A reminder when students are WAITING for their reply
//    5. Filters (by kind, unread only), mark all read, delete, clear read
//    New notifications arrive by themselves (the page checks every 25
//    seconds) and a pop-up tells you about them.
//
//  DESIGN IDEA — "SIGNAL STREAM":
//    - The bell swings and sends out ripples while you have unread ones.
//    - The next session has a ticking countdown with flipping digits.
//    - Notifications are grouped by day. Unread ones glow softly and have a
//      pulsing dot. Each card has a colour edge and an icon orb that turns
//      when you hover. Tap to open the related session with a smooth
//      expand animation. Deleting slides the card away.
//    - Cards slide in from the sides when you scroll to them.
//    People who turned on "reduce motion" on their device get a calm page.
//
//  File map:
//    A) Imports + settings       E) NotificationsApi (server calls only)
//    B) Helper functions         F) NotificationsView (the class component)
//    C) Page CSS (animations)    G) Notifications (export, hands hooks to the class)
//    D) Small pieces
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks (useAxiosSecure, useAuth,
//  useNavigate) and passes the results to the class as props.
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router';
import {
    FaBell,
    FaCheck,
    FaCheckDouble,
    FaTimes,
    FaBan,
    FaTrophy,
    FaPaperPlane,
    FaTrashAlt,
    FaVideo,
    FaMapMarkerAlt,
    FaExternalLinkAlt,
    FaChevronDown,
    FaChevronRight,
    FaRegClock,
    FaRegCalendarAlt,
    FaInbox,
    FaChalkboardTeacher,
    FaUserGraduate,
    FaThLarge,
    FaBolt,
} from 'react-icons/fa';

// Your hooks
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useAuth from '../../../Hooks/useAuth';
// The loading animation made earlier
import Loading from '../../SharedComponents/Loading/Loading';

// Profile pictures
import boyImg from '../../../assets/boy.jpg';
import girlImg from '../../../assets/girl.jpg';

// ---------------------------------------------------------------------
// A) SETTINGS
// ---------------------------------------------------------------------

// Your highlight colours
const PALETTE = { lavender: '#C7CAFF', pink: '#F6C2F5', sky: '#B4DCFE', mint: '#B5F0C0' };
const INK = '#1f2547';      // dark text that is easy to read on pastel colours
const ACCENT = '#6c72e8';   // stronger lavender-blue for focus and glow

const AVATARS = { male: boyImg, female: girlImg };

const POLL_MS = 25000;       // look for new notifications every 25 seconds
const LEAVE_MS = 380;        // how long the "slide away" animation takes

// What each kind of notification looks like
const TYPE_META = {
    session_requested: { label: 'Requests', one: 'Request', icon: FaPaperPlane, color: PALETTE.sky },
    session_accepted: { label: 'Accepted', one: 'Accepted', icon: FaCheck, color: PALETTE.mint },
    session_rejected: { label: 'Declined', one: 'Declined', icon: FaTimes, color: PALETTE.pink },
    session_cancelled: { label: 'Cancelled', one: 'Cancelled', icon: FaBan, color: PALETTE.pink },
    session_completed: { label: 'Completed', one: 'Completed', icon: FaTrophy, color: PALETTE.lavender },
};
const FALLBACK_META = { label: 'Update', one: 'Update', icon: FaBell, color: PALETTE.lavender };

// The filter chips ("type" is what we send to the server)
const FILTERS = [
    { key: 'all', label: 'All', type: '', icon: FaThLarge, color: PALETTE.lavender },
    ...Object.entries(TYPE_META).map(([type, meta]) => ({ key: type, label: meta.label, type, icon: meta.icon, color: meta.color })),
];

// Session status colours (same as the other pages)
const STATUS_META = {
    pending: { label: 'Pending', color: PALETTE.sky },
    accepted: { label: 'Accepted', color: PALETTE.mint },
    completed: { label: 'Completed', color: PALETTE.lavender },
    rejected: { label: 'Declined', color: PALETTE.pink },
    cancelled: { label: 'Cancelled', color: PALETTE.pink },
};

const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';

// ---------------------------------------------------------------------
// B) HELPER FUNCTIONS (plain JavaScript)
// ---------------------------------------------------------------------

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const getErrorMessage = (error) =>
    error?.response?.data?.message ?? error?.message ?? 'Something went wrong. Please try again.';

// NOTE: <ToastContainer /> must be added ONCE in your app (main.jsx or RootLayout).
const showToast = (type, message) => {
    const show = toast?.[type] ?? toast;
    show(message, { position: 'top-right', autoClose: 4200 });
};

const pad = (n) => String(n).padStart(2, '0');

// "18:00" -> "6:00 PM"
const format12 = (time) => {
    const [hh, mm] = String(time ?? '').split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return '--';
    return `${hh % 12 === 0 ? 12 : hh % 12}:${pad(mm)} ${hh >= 12 ? 'PM' : 'AM'}`;
};

// "2026-12-10" + "18:00" + 60 -> "6:00 PM – 7:00 PM"
const formatRange = (start, minutes) => {
    const [hh, mm] = String(start ?? '').split(':').map(Number);
    if (Number.isNaN(hh)) return '--';
    const end = hh * 60 + mm + (minutes ?? 60);
    return `${format12(start)} – ${format12(`${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)}`)}`;
};

// "2026-12-10" -> "Thu, 10 Dec 2026"
const formatDateLong = (date) => {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    if (!y || !m || !d) return '-';
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
        timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    });
};

// "5 min ago" ...
const timeAgo = (value) => {
    const diff = Date.now() - new Date(value ?? 0).getTime();
    if (Number.isNaN(diff) || diff < 0) return 'just now';
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min} min ago`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `${hours} h ago`;
    return `${Math.floor(hours / 24)} d ago`;
};

// Day heading for the stream: "Today", "Yesterday" or "Mon, 3 Dec" (Bangladesh time)
const dayKey = (value) => {
    const d = new Date(value ?? 0);
    return Number.isNaN(d.getTime()) ? 'unknown' : d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
};
const dayLabel = (value) => {
    const key = dayKey(value);
    if (key === 'unknown') return 'Earlier';
    const today = dayKey(Date.now());
    const yesterday = dayKey(Date.now() - 86400000);
    if (key === today) return 'Today';
    if (key === yesterday) return 'Yesterday';
    return new Date(value).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' });
};

// Adds new notifications on top, refreshes the ones we already have
const mergeFresh = (current, fresh) => {
    const known = new Set(current.map((n) => n?.id));
    const added = fresh.filter((n) => !known.has(n?.id));
    const updated = current.map((n) => fresh.find((f) => f?.id === n?.id) ?? n);
    return [...added, ...updated];
};

// ---------------------------------------------------------------------
// C) PAGE CSS — all the animations (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  /* ---------- continuous animations ---------- */
  @keyframes nt-swing {
    0%, 55%, 100% { transform: rotate(0deg); }
    8%  { transform: rotate(16deg); }
    16% { transform: rotate(-14deg); }
    24% { transform: rotate(10deg); }
    32% { transform: rotate(-8deg); }
    40% { transform: rotate(5deg); }
    48% { transform: rotate(-2deg); }
  }
  @keyframes nt-ripple { 0% { transform: scale(0.6); opacity: 0.7; } 100% { transform: scale(2.1); opacity: 0; } }
  @keyframes nt-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(26px, -22px) scale(1.1); } }
  @keyframes nt-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes nt-glow {
    0%, 100% { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0), 0 10px 24px -18px rgba(108, 114, 232, 0.5); }
    50%      { box-shadow: 0 0 0 4px rgba(108, 114, 232, 0.14), 0 14px 30px -16px rgba(108, 114, 232, 0.6); }
  }
  @keyframes nt-dot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.8); opacity: 0.35; } }
  @keyframes nt-flip { from { transform: rotateX(-90deg); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes nt-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }

  .nt-swing  { animation: nt-swing 3.6s ease-in-out infinite; transform-origin: 50% 12%; }
  .nt-ripple { animation: nt-ripple 2.4s ease-out infinite; }
  .nt-blob   { animation: nt-blob var(--dur, 18s) ease-in-out infinite; }
  .nt-grad   { background-size: 220% 220%; animation: nt-grad 12s ease infinite; }
  .nt-unread { animation: nt-glow 3.2s ease-in-out infinite; }
  .nt-dot    { animation: nt-dot 1.6s ease-in-out infinite; }
  .nt-flip   { display: inline-block; animation: nt-flip 0.45s ease; }
  .nt-float  { animation: nt-float 5s ease-in-out infinite; }

  /* ---------- scroll reveal ---------- */
  .nt-reveal {
    opacity: 0;
    transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms);
  }
  .nt-up    { transform: translateY(30px) scale(0.98); }
  .nt-left  { transform: translateX(-44px); }
  .nt-right { transform: translateX(44px); }
  .nt-scale { transform: scale(0.88); }
  .nt-reveal.is-in { opacity: 1; transform: none; }

  /* ---------- hover effects ---------- */
  .nt-card { transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease; }
  .nt-card:hover { transform: translateY(-3px); box-shadow: 0 18px 36px -22px rgba(31, 37, 71, 0.45); }
  .nt-card:hover .nt-orb { transform: rotate(-12deg) scale(1.12); }
  .nt-card:hover .nt-arrow { transform: translateX(3px); }
  .nt-orb, .nt-arrow { transition: transform 0.3s ease; }
  .nt-chip { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .nt-chip:hover { transform: translateY(-3px); box-shadow: 0 12px 24px -14px rgba(31, 37, 71, 0.45); }

  /* ---------- smooth expand / collapse (grid-rows trick) ---------- */
  .nt-expand { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.42s ease; }
  .nt-expand.is-open { grid-template-rows: 1fr; }
  .nt-expand > div { overflow: hidden; }

  /* ---------- slide away when deleted ---------- */
  .nt-collapse { display: grid; grid-template-rows: 1fr; transition: grid-template-rows ${LEAVE_MS}ms ease, opacity ${LEAVE_MS}ms ease, transform ${LEAVE_MS}ms ease; }
  .nt-collapse > div { overflow: hidden; padding: 4px; margin: -4px; }
  .nt-collapse.is-leaving { grid-template-rows: 0fr; opacity: 0; transform: translateX(70px) scale(0.96); }

  /* ---------- calm mode ---------- */
  @media (prefers-reduced-motion: reduce) {
    .nt-swing, .nt-ripple, .nt-blob, .nt-grad, .nt-unread, .nt-dot, .nt-flip, .nt-float { animation: none !important; }
    .nt-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .nt-card, .nt-chip, .nt-expand, .nt-collapse { transition: none; }
  }
`;

// ---------------------------------------------------------------------
// D) SMALL PIECES (each one has exactly ONE visual job)
// ---------------------------------------------------------------------

// Tells us when an element enters the screen (only once)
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
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.1, rootMargin: '0px 0px -5% 0px' }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return [ref, inView];
}

// Wrap anything to make it fade / slide in when scrolled into view
function Reveal({ children, delay = 0, variant = 'up', className = '' }) {
    const [ref, inView] = useInView();
    return (
        <div ref={ref} className={`nt-reveal nt-${variant} ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>
            {children}
        </div>
    );
}

// A number that counts up from 0 when it appears
function CountUp({ value, duration = 1000 }) {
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
        const startTime = performance.now();
        const tick = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            setShown(Math.round(target * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, value, duration]);

    return <span ref={ref}>{shown.toLocaleString()}</span>;
}

function Avatar({ gender, name, size = 40 }) {
    const src = AVATARS?.[gender];
    const style = { width: size, height: size };
    return src ? (
        <img src={src} alt={name ?? 'Student'} style={style} className="shrink-0 rounded-full object-cover" />
    ) : (
        <span style={{ ...style, backgroundColor: PALETTE.lavender, color: INK, fontSize: size * 0.4 }} className="flex shrink-0 items-center justify-center rounded-full font-bold">
            {name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
        </span>
    );
}

function StatusChip({ status }) {
    const meta = STATUS_META?.[status] ?? STATUS_META.pending;
    return <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: meta.color, color: INK }}>{meta.label}</span>;
}

// Calendar tile: month on top, day number below
function DateTile({ date, color }) {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    const month = y ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'short' }) : '--';
    return (
        <div className="flex w-14 shrink-0 flex-col overflow-hidden rounded-2xl border border-gray-100 text-center shadow-sm">
            <span className="py-0.5 text-[10px] font-extrabold uppercase tracking-wider" style={{ backgroundColor: color ?? PALETTE.sky, color: INK }}>{month}</span>
            <span className="py-1.5 text-xl font-extrabold leading-none text-gray-900">{d || '-'}</span>
        </div>
    );
}

// A ticking countdown: days / hours / minutes / seconds with flipping digits
function Countdown({ startAt }) {
    const target = new Date(startAt ?? 0).getTime();
    const [left, setLeft] = useState(() => target - Date.now());

    useEffect(() => {
        const timer = setInterval(() => setLeft(target - Date.now()), 1000);
        return () => clearInterval(timer);
    }, [target]);

    if (Number.isNaN(target)) return null;
    if (left <= 0) {
        return <p className="text-lg font-extrabold" style={{ color: INK }}>Starting now!</p>;
    }

    const total = Math.floor(left / 1000);
    const parts = [
        { label: 'days', value: Math.floor(total / 86400) },
        { label: 'hours', value: Math.floor((total % 86400) / 3600) },
        { label: 'min', value: Math.floor((total % 3600) / 60) },
        { label: 'sec', value: total % 60 },
    ];

    return (
        <div className="flex gap-2" role="timer" aria-label={`${parts[0].value} days ${parts[1].value} hours ${parts[2].value} minutes left`}>
            {parts.map((p) => (
                <div key={p.label} className="min-w-[3.4rem] rounded-2xl bg-white/80 px-2 py-2 text-center shadow-sm backdrop-blur">
                    {/* the key changes with the number, so the flip animation plays again */}
                    <span key={p.value} className="nt-flip block text-2xl font-black leading-none" style={{ color: INK }}>{pad(p.value)}</span>
                    <span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">{p.label}</span>
                </div>
            ))}
        </div>
    );
}

// The "next session" card with the countdown
function NextSessionCard({ session, onOpen, onRequest }) {
    if (!session) {
        return (
            <div className="nt-grad flex h-full flex-col items-center justify-center rounded-3xl p-6 text-center" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.sky}, ${PALETTE.lavender}, ${PALETTE.pink})` }}>
                <span className="nt-float mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/70" style={{ color: ACCENT }}><FaRegCalendarAlt size={22} /></span>
                <p className="text-base font-extrabold" style={{ color: INK }}>No session coming up</p>
                <p className="mt-1 text-xs" style={{ color: INK, opacity: 0.7 }}>Accepted sessions appear here with a countdown.</p>
                <button type="button" onClick={onRequest} className="btn btn-sm mt-4 border-0 bg-white text-gray-800 shadow transition hover:-translate-y-0.5">
                    <FaPaperPlane size={11} /> Request a session
                </button>
            </div>
        );
    }

    const teacher = session?.myRole === 'teacher';
    return (
        <div className="nt-grad relative h-full overflow-hidden rounded-3xl p-6" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.mint}, ${PALETTE.sky}, ${PALETTE.lavender})`, color: INK }}>
            <span aria-hidden="true" className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/30" />
            <p className="relative inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                <FaBolt size={10} /> Next session
            </p>
            <h3 className="relative mt-3 truncate text-2xl font-black">{session?.topic}</h3>
            <p className="relative mt-1 flex items-center gap-2 text-sm font-semibold">
                <Avatar gender={session?.otherGender} name={session?.otherName} size={24} />
                {teacher ? 'You teach' : 'You learn from'} {session?.otherName}
            </p>
            <p className="relative mt-1 flex items-center gap-1.5 text-xs font-semibold opacity-80">
                <FaRegClock size={11} /> {formatDateLong(session?.date)} · {formatRange(session?.startTime, session?.durationMinutes)}
            </p>
            <div className="relative mt-4"><Countdown startAt={session?.startAt} /></div>
            <div className="relative mt-4 flex flex-wrap gap-2">
                {session?.meeting?.link && (
                    <a href={session.meeting.link} target="_blank" rel="noopener noreferrer" className="btn btn-sm border-0 bg-white text-gray-800 shadow transition hover:-translate-y-0.5">
                        <FaVideo size={11} /> Join <FaExternalLinkAlt size={9} />
                    </a>
                )}
                <button type="button" onClick={onOpen} className="btn btn-sm border-0 bg-white/60 text-gray-800 transition hover:-translate-y-0.5 hover:bg-white">
                    Details <FaChevronRight size={9} />
                </button>
            </div>
        </div>
    );
}

// The swinging bell with ripples
function BellOrb({ unread }) {
    return (
        <div className="relative flex h-24 w-24 items-center justify-center">
            {unread > 0 && (
                <>
                    <span aria-hidden="true" className="nt-ripple absolute inset-2 rounded-full" style={{ backgroundColor: PALETTE.pink }} />
                    <span aria-hidden="true" className="nt-ripple absolute inset-2 rounded-full" style={{ backgroundColor: PALETTE.lavender, animationDelay: '1.2s' }} />
                </>
            )}
            <span className={`${unread > 0 ? 'nt-swing' : ''} relative flex h-20 w-20 items-center justify-center rounded-3xl shadow-lg`} style={{ backgroundImage: `linear-gradient(135deg, ${PALETTE.lavender}, ${PALETTE.pink})`, color: INK }}>
                <FaBell size={32} />
            </span>
            {unread > 0 && (
                <span className="absolute right-0 top-0 flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-1.5 text-xs font-black shadow-md" style={{ color: ACCENT }}>
                    {unread > 99 ? '99+' : unread}
                </span>
            )}
        </div>
    );
}

// ONE notification card. Tap it to open the related session ticket.
function NotificationCard({ n, index, expanded, leaving, onToggle, onDelete, onOpenSessions }) {
    const meta = TYPE_META?.[n?.type] ?? FALLBACK_META;
    const Icon = meta.icon;
    const s = n?.session;
    const unread = !n?.read;
    const teacher = s?.myRole === 'teacher';

    return (
        <div className={`nt-collapse ${leaving ? 'is-leaving' : ''}`}>
            <div>
                <Reveal variant={index % 2 === 0 ? 'left' : 'right'} delay={(index % 4) * 60}>
                    <article className={`nt-card relative overflow-hidden rounded-3xl border bg-white ${unread ? 'nt-unread' : ''}`} style={{ borderColor: unread ? `${ACCENT}55` : '#eef0f4' }}>
                        {/* colour edge */}
                        <span aria-hidden="true" className="absolute inset-y-4 left-0 w-1.5 rounded-r-full" style={{ backgroundColor: meta.color }} />

                        <button type="button" onClick={() => onToggle?.(n)} aria-expanded={expanded} className="flex w-full items-start gap-4 p-4 pl-5 text-left md:p-5 md:pl-6">
                            <span className="nt-orb flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: meta.color, color: INK }}>
                                <Icon size={18} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2">
                                    <span className={`text-base text-gray-900 ${unread ? 'font-extrabold' : 'font-semibold'}`}>{n?.title}</span>
                                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: `${meta.color}`, color: INK }}>{meta.one}</span>
                                </span>
                                <span className="mt-1 block text-sm text-gray-600">{n?.message}</span>
                                <span className="mt-2 flex items-center gap-1.5 text-xs font-medium text-gray-400"><FaRegClock size={10} /> {timeAgo(n?.createdAt)}</span>
                            </span>
                            <span className="flex shrink-0 flex-col items-end gap-3">
                                {unread ? <span className="nt-dot h-3 w-3 rounded-full" style={{ backgroundColor: ACCENT }} aria-label="Unread" /> : <span className="h-3 w-3" />}
                                <FaChevronDown size={13} className="nt-arrow text-gray-400 transition-transform duration-300" style={{ transform: expanded ? 'rotate(180deg)' : 'none' }} />
                            </span>
                        </button>

                        {/* RELATED INFORMATION (opens smoothly) */}
                        <div className={`nt-expand ${expanded ? 'is-open' : ''}`}>
                            <div>
                                <div className="mx-4 mb-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 p-4 md:mx-5 md:mb-5">
                                    {s ? (
                                        <>
                                            <div className="flex flex-wrap items-start gap-4">
                                                <DateTile date={s?.date} color={STATUS_META?.[s?.status]?.color} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <p className="truncate text-base font-extrabold text-gray-900">{s?.topic}</p>
                                                        <StatusChip status={s?.status} />
                                                    </div>
                                                    <p className="mt-1 flex items-center gap-2 text-xs font-semibold text-gray-500">
                                                        <Avatar gender={s?.otherGender} name={s?.otherName} size={20} />
                                                        {teacher ? <FaChalkboardTeacher size={11} /> : <FaUserGraduate size={11} />}
                                                        {teacher ? 'You teach' : 'You learn from'} {s?.otherName}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {formatDateLong(s?.date)} · {formatRange(s?.startTime, s?.durationMinutes)} · {s?.mode}
                                                    </p>
                                                </div>
                                            </div>

                                            {s?.statusReason && (
                                                <p className="mt-3 rounded-xl px-3 py-2 text-xs" style={{ backgroundColor: `${PALETTE.pink}88`, color: INK }}>Reason: {s.statusReason}</p>
                                            )}

                                            {s?.meeting && (s.meeting.link || s.meeting.location || s.meeting.note) && (
                                                <div className="mt-3 space-y-2 text-sm">
                                                    {s.meeting.link && (
                                                        <a href={s.meeting.link} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 font-bold transition hover:opacity-80" style={{ backgroundColor: PALETTE.mint, color: INK }}>
                                                            <span className="flex items-center gap-2"><FaVideo size={13} /> Join online meeting</span>
                                                            <FaExternalLinkAlt size={10} />
                                                        </a>
                                                    )}
                                                    {s.meeting.location && <p className="flex items-start gap-2 text-gray-700"><FaMapMarkerAlt className="mt-0.5 shrink-0 text-gray-400" size={12} /> {s.meeting.location}</p>}
                                                    {s.meeting.note && <p className="rounded-xl bg-white px-3 py-2 text-xs text-gray-600">{s.meeting.note}</p>}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-sm text-gray-500">The session for this notification is no longer available.</p>
                                    )}

                                    <div className="mt-4 flex flex-wrap items-center gap-2">
                                        {s && (
                                            <button type="button" onClick={onOpenSessions} className="btn btn-sm border-0 bg-blue-600 text-white transition hover:-translate-y-0.5 hover:bg-blue-700">
                                                Open in My Sessions <FaChevronRight size={9} />
                                            </button>
                                        )}
                                        <button type="button" onClick={() => onDelete?.(n)} className="btn btn-sm btn-ghost ml-auto text-red-600 transition hover:bg-red-50">
                                            <FaTrashAlt size={11} /> Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </article>
                </Reveal>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------
// E) NotificationsApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class NotificationsApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async getCenter({ type, unread, page }) {
        const res = await this.http.get(`/notification-center/${this.email}`, {
            params: { page, limit: 15, ...(type ? { type } : {}), ...(unread ? { unread: 1 } : {}) },
        });
        return {
            items: Array.isArray(res?.data?.items) ? res.data.items : [],
            hasMore: Boolean(res?.data?.hasMore),
            summary: res?.data?.summary ?? { total: 0, unread: 0, byType: {}, pendingReplies: 0, nextSession: null },
        };
    }

    async markRead(id) {
        await this.http.patch(`/notification-center/${this.email}/${encodeURIComponent(id)}/read`);
    }

    async markAllRead() {
        await this.http.patch(`/notification-center/${this.email}/read-all`);
    }

    async remove(id) {
        await this.http.delete(`/notification-center/${this.email}/${encodeURIComponent(id)}`);
    }

    async clearRead() {
        await this.http.delete(`/notification-center/${this.email}`);
    }
}

// ---------------------------------------------------------------------
// F) NotificationsView — the class component that draws the page
// ---------------------------------------------------------------------
class NotificationsView extends Component {
    constructor(props) {
        super(props);

        this.api = new NotificationsApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;
        this.seenIds = null;     // ids we already know about (to pop up only NEW ones)
        this.request = 0;        // counts requests so old answers are ignored

        this.state = {
            items: [],
            summary: { total: 0, unread: 0, byType: {}, pendingReplies: 0, nextSession: null },
            page: 1,
            hasMore: false,
            loading: true,
            loadError: '',
            loadingMore: false,

            filter: 'all',          // key of the selected chip
            onlyUnread: false,

            expandedId: null,       // the open notification
            leavingId: null,        // the one sliding away
            confirmClear: false,    // "delete all read?" box
            working: false,         // a bulk action is running
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        this.load(true, false);
        this.pollTimer = setInterval(() => this.load(true, true), POLL_MS);
    }

    // If the login finishes AFTER this page opened, start loading when the email arrives
    componentDidUpdate(prevProps) {
        if (this.props?.email && prevProps?.email !== this.props.email) {
            this.api = new NotificationsApi(this.props.axiosSecure, this.props.email);
            this.load(true, false);
        }
    }

    componentWillUnmount() {
        this.isAlive = false;
        clearInterval(this.pollTimer);
    }

    safeSetState = (update, callback) => {
        if (this.isAlive) this.setState(update, callback);
    };

    // ---------- loading ----------
    currentFilter = () => FILTERS.find((f) => f.key === this.state.filter) ?? FILTERS[0];

    // reset = true -> page 1 | false -> next page | silent = the page refreshes by itself
    load = async (reset, silent) => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }
        if (silent && typeof document !== 'undefined' && document.hidden) return;

        const request = ++this.request;
        const page = reset ? 1 : this.state.page + 1;
        if (!silent) this.safeSetState(reset ? { loading: true, loadError: '' } : { loadingMore: true });

        try {
            const result = await this.api.getCenter({ type: this.currentFilter().type, unread: this.state.onlyUnread, page });
            if (request !== this.request) return; // a newer request started: ignore this answer

            // Pop-up for notifications that arrived since the last check
            if (silent && this.seenIds) {
                result.items
                    .filter((n) => !n?.read && !this.seenIds.has(n?.id))
                    .slice(0, 3)
                    .forEach((n) => showToast(n?.type === 'session_requested' ? 'info' : 'success', `${n?.title}: ${n?.message}`));
            }
            this.seenIds = new Set([...(this.seenIds ?? []), ...result.items.map((n) => n?.id)]);

            this.safeSetState((prev) => ({
                items: silent
                    ? mergeFresh(prev.items, result.items)
                    : reset
                    ? result.items
                    : [...prev.items, ...result.items.filter((n) => !prev.items.some((x) => x?.id === n?.id))], // never show the same one twice
                summary: result.summary,
                page: silent ? prev.page : page,
                hasMore: silent ? prev.hasMore : result.hasMore,
                loading: false,
                loadingMore: false,
                loadError: '',
            }));
        } catch (error) {
            if (request !== this.request) return;
            if (!silent) {
                this.safeSetState({ loading: false, loadingMore: false, loadError: reset ? getErrorMessage(error) : '' });
                if (!reset) showToast('error', getErrorMessage(error));
            }
        }
    };

    // ---------- filters ----------
    chooseFilter = (key) => {
        if (key !== this.state.filter) this.setState({ filter: key, expandedId: null }, () => this.load(true, false));
    };

    toggleUnread = () => {
        this.setState((p) => ({ onlyUnread: !p.onlyUnread, expandedId: null }), () => this.load(true, false));
    };

    // ---------- one notification ----------
    // Opens / closes the related info. Opening an unread one marks it read.
    toggleCard = (n) => {
        const opening = this.state.expandedId !== n?.id;
        this.setState({ expandedId: opening ? n.id : null });
        if (opening && !n?.read) this.markRead(n);
    };

    markRead = async (n) => {
        // show it right away, then tell the server
        this.safeSetState((prev) => ({
            items: prev.items.map((x) => (x?.id === n?.id ? { ...x, read: true } : x)),
            summary: { ...prev.summary, unread: Math.max((prev.summary?.unread ?? 1) - 1, 0) },
        }));
        try {
            await this.api.markRead(n.id);
        } catch (error) {
            showToast('error', getErrorMessage(error));
        }
    };

    markAllRead = async () => {
        this.setState({ working: true });
        try {
            await this.api.markAllRead();
            this.safeSetState((prev) => ({
                items: prev.items.map((x) => ({ ...x, read: true })),
                summary: { ...prev.summary, unread: 0 },
                working: false,
            }));
            showToast('success', 'All notifications marked as read');
        } catch (error) {
            this.safeSetState({ working: false });
            showToast('error', getErrorMessage(error));
        }
    };

    deleteOne = async (n) => {
        this.setState({ leavingId: n.id }); // starts the slide-away animation
        try {
            await this.api.remove(n.id);
            setTimeout(() => {
                this.safeSetState((prev) => ({
                    items: prev.items.filter((x) => x?.id !== n.id),
                    leavingId: null,
                    expandedId: prev.expandedId === n.id ? null : prev.expandedId,
                    summary: {
                        ...prev.summary,
                        total: Math.max((prev.summary?.total ?? 1) - 1, 0),
                        unread: n?.read ? prev.summary?.unread : Math.max((prev.summary?.unread ?? 1) - 1, 0),
                    },
                }));
            }, prefersReducedMotion() ? 0 : LEAVE_MS);
        } catch (error) {
            this.safeSetState({ leavingId: null });
            showToast('error', getErrorMessage(error));
        }
    };

    clearRead = async () => {
        this.setState({ working: true });
        try {
            await this.api.clearRead();
            this.safeSetState({ working: false, confirmClear: false, expandedId: null });
            showToast('success', 'Read notifications deleted');
            this.load(true, false);
        } catch (error) {
            this.safeSetState({ working: false, confirmClear: false });
            showToast('error', getErrorMessage(error));
        }
    };

    goSessions = () => this.props?.navigate?.('/dashboard/mySessions');
    goRequest = () => this.props?.navigate?.('/dashboard/sessionRequest');

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero: bell + buttons, next session ----
    renderHero() {
        const { summary, working } = this.state;
        const unread = summary?.unread ?? 0;
        const readCount = Math.max((summary?.total ?? 0) - unread, 0);

        return (
            <section className={`relative overflow-hidden ${CARD} p-6 md:p-8`}>
                <span aria-hidden="true" className="nt-blob pointer-events-none absolute -left-14 -top-14 h-52 w-52 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.pink }} />
                <span aria-hidden="true" className="nt-blob pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.sky, '--dur': '22s' }} />
                <span aria-hidden="true" className="nt-blob pointer-events-none absolute -right-12 -top-10 h-44 w-44 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.mint, '--dur': '26s' }} />

                <div className="relative grid gap-8 lg:grid-cols-5 lg:items-stretch">
                    <Reveal variant="left" className="lg:col-span-3">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                            <BellOrb unread={unread} />
                            <div>
                                <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gray-600 backdrop-blur">
                                    <FaInbox size={11} /> Signal stream
                                </p>
                                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">Notifications</h1>
                                <p className="mt-1 max-w-md text-sm text-gray-600">
                                    {unread > 0 ? (
                                        <>You have <span className="font-extrabold" style={{ color: ACCENT }}><CountUp value={unread} /> unread</span> {unread === 1 ? 'notification' : 'notifications'} about your sessions.</>
                                    ) : (
                                        'You are all caught up. New requests and replies will appear here.'
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-wrap gap-2">
                            <button type="button" onClick={this.markAllRead} disabled={unread === 0 || working} className="btn btn-sm border-0 text-gray-800 transition hover:-translate-y-0.5 disabled:opacity-50" style={{ backgroundColor: PALETTE.mint }}>
                                <FaCheckDouble size={11} /> Mark all read
                            </button>
                            <button type="button" onClick={() => this.setState({ confirmClear: true })} disabled={readCount === 0 || working} className="btn btn-sm btn-outline border-red-200 text-red-600 transition hover:-translate-y-0.5 hover:border-red-600 hover:bg-red-600 hover:text-white disabled:opacity-50">
                                <FaTrashAlt size={11} /> Clear read ({readCount})
                            </button>
                            <button type="button" onClick={this.goSessions} className="btn btn-sm border-0 bg-blue-600 text-white transition hover:-translate-y-0.5 hover:bg-blue-700">
                                My Sessions <FaChevronRight size={9} />
                            </button>
                        </div>
                    </Reveal>

                    <Reveal variant="right" delay={120} className="lg:col-span-2">
                        <NextSessionCard session={summary?.nextSession} onOpen={this.goSessions} onRequest={this.goRequest} />
                    </Reveal>
                </div>
            </section>
        );
    }

    // ---- "students are waiting for you" ----
    renderWaiting() {
        const waiting = this.state.summary?.pendingReplies ?? 0;
        if (waiting === 0) return null;

        return (
            <Reveal variant="scale">
                <button type="button" onClick={this.goSessions} className="nt-grad nt-chip group flex w-full items-center gap-4 rounded-3xl p-4 text-left md:p-5" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.lavender}, ${PALETTE.pink}, ${PALETTE.sky})`, color: INK }}>
                    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/80">
                        <span aria-hidden="true" className="nt-ripple absolute inset-0 rounded-2xl" style={{ backgroundColor: ACCENT, opacity: 0.35 }} />
                        <FaPaperPlane size={18} style={{ color: ACCENT }} className="relative" />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block text-base font-extrabold">{waiting} {waiting === 1 ? 'student is' : 'students are'} waiting for your reply</span>
                        <span className="block text-xs font-medium opacity-75">Accept or decline their session requests in My Sessions.</span>
                    </span>
                    <FaChevronRight className="transition-transform duration-300 group-hover:translate-x-1.5" />
                </button>
            </Reveal>
        );
    }

    // ---- Filter chips + unread switch ----
    renderFilters() {
        const { filter, onlyUnread, summary } = this.state;

        return (
            <Reveal>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex flex-1 gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Notification kinds">
                        {FILTERS.map((f) => {
                            const Icon = f.icon;
                            const selected = filter === f.key;
                            const count = f.key === 'all' ? summary?.total ?? 0 : summary?.byType?.[f.type] ?? 0;
                            return (
                                <button key={f.key} type="button" role="tab" aria-selected={selected} onClick={() => this.chooseFilter(f.key)} className="nt-chip flex shrink-0 items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold" style={{ backgroundColor: selected ? f.color : 'white', borderColor: selected ? ACCENT : '#eef0f4', color: INK }}>
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: selected ? 'rgba(255,255,255,0.7)' : f.color }}><Icon size={11} /></span>
                                    {f.label}
                                    <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">{count}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Unread only switch */}
                    <button type="button" role="switch" aria-checked={onlyUnread} onClick={this.toggleUnread} className="flex shrink-0 items-center gap-2 rounded-full border-2 border-gray-100 bg-white px-3 py-2 text-xs font-bold text-gray-700 transition hover:-translate-y-0.5 hover:shadow-md">
                        <span className="relative h-5 w-9 rounded-full transition-colors" style={{ backgroundColor: onlyUnread ? ACCENT : '#d9dce3' }}>
                            <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all" style={{ left: onlyUnread ? 18 : 2 }} />
                        </span>
                        Unread only
                    </button>
                </div>
            </Reveal>
        );
    }

    // ---- The stream, grouped by day ----
    renderStream() {
        const { items, hasMore, loadingMore, expandedId, leavingId, filter, onlyUnread, summary } = this.state;

        if (items.length === 0) {
            const nothingAtAll = (summary?.total ?? 0) === 0;
            return (
                <Reveal variant="scale">
                    <div className={`${CARD} px-6 py-16 text-center`}>
                        <span className="nt-float mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl" style={{ backgroundImage: `linear-gradient(135deg, ${PALETTE.lavender}, ${PALETTE.mint})`, color: INK }}>
                            <FaBell size={30} />
                        </span>
                        <h3 className="text-lg font-bold text-gray-900">{nothingAtAll ? 'No notifications yet' : 'Nothing here'}</h3>
                        <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                            {nothingAtAll
                                ? 'When someone requests a session, or replies to yours, you will see it here.'
                                : onlyUnread || filter !== 'all' ? 'No notifications match these filters.' : 'All clear.'}
                        </p>
                        {nothingAtAll ? (
                            <button type="button" onClick={this.goRequest} className="btn btn-sm mt-5 border-0 bg-blue-600 text-white hover:bg-blue-700"><FaPaperPlane size={11} /> Request a session</button>
                        ) : (
                            <button type="button" onClick={() => this.setState({ filter: 'all', onlyUnread: false }, () => this.load(true, false))} className="btn btn-sm mt-5 border-0 bg-blue-600 text-white hover:bg-blue-700">Show everything</button>
                        )}
                    </div>
                </Reveal>
            );
        }

        // Group by day: [["Today", [n, n]], ["Yesterday", [n]]]
        const groups = [];
        items.forEach((n) => {
            const label = dayLabel(n?.createdAt);
            const last = groups[groups.length - 1];
            if (last && last[0] === label) last[1].push(n);
            else groups.push([label, [n]]);
        });

        let index = 0;
        return (
            <div className="space-y-8">
                {groups.map(([label, list]) => (
                    <section key={label}>
                        <Reveal variant="left">
                            <h3 className="mb-3 inline-flex items-center gap-2 rounded-full bg-gray-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-gray-500">
                                {label} <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-gray-400">{list.length}</span>
                            </h3>
                        </Reveal>
                        <div className="space-y-3">
                            {list.map((n) => (
                                <NotificationCard
                                    key={n?.id}
                                    n={n}
                                    index={index++}
                                    expanded={expandedId === n?.id}
                                    leaving={leavingId === n?.id}
                                    onToggle={this.toggleCard}
                                    onDelete={this.deleteOne}
                                    onOpenSessions={this.goSessions}
                                />
                            ))}
                        </div>
                    </section>
                ))}

                {hasMore && (
                    <Reveal className="text-center">
                        <button type="button" onClick={() => this.load(false, false)} disabled={loadingMore} className="btn border-0 text-gray-800 transition hover:-translate-y-0.5" style={{ backgroundColor: PALETTE.sky }}>
                            {loadingMore && <span className="loading loading-spinner loading-xs" />} Show older notifications
                        </button>
                    </Reveal>
                )}
            </div>
        );
    }

    // ---- "Delete all read?" box ----
    renderConfirm() {
        const { confirmClear, working, summary } = this.state;
        if (!confirmClear) return null;
        const readCount = Math.max((summary?.total ?? 0) - (summary?.unread ?? 0), 0);

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true">
                <div className="modal-box bg-white">
                    <h3 className="text-lg font-bold text-gray-900">Delete read notifications?</h3>
                    <p className="py-3 text-sm text-gray-600">{readCount} read {readCount === 1 ? 'notification' : 'notifications'} will be deleted for good. Unread ones stay.</p>
                    <div className="modal-action">
                        <button type="button" onClick={() => this.setState({ confirmClear: false })} disabled={working} className="btn btn-sm btn-ghost">Keep them</button>
                        <button type="button" onClick={this.clearRead} disabled={working} className="btn btn-sm border-0 bg-red-600 text-white hover:bg-red-700">
                            {working && <span className="loading loading-spinner loading-xs" />} Yes, delete
                        </button>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={() => !working && this.setState({ confirmClear: false })} />
            </div>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        // 1) First load in progress
        if (loading) return <Loading message="Checking for news..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load your notifications</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={() => this.load(true, false)} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">Try again</button>
                </div>
            );
        }

        // 3) Normal page
        return (
            <div className="mx-auto max-w-4xl space-y-6">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderWaiting()}
                {this.renderFilters()}
                {this.renderStream()}
                {this.renderConfirm()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function Notifications() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};
    const navigate = useNavigate();

    return (
        <NotificationsView
            axiosSecure={axiosSecure}
            navigate={navigate}
            email={(user?.email ?? '').trim().toLowerCase()}
        />
    );
}