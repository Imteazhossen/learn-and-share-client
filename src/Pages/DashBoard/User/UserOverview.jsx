// src/Pages/Dashboard/User/UserOverview.jsx
// =====================================================================
//  LEARN&SHARE — USER OVERVIEW PAGE  (class-based component)
// =====================================================================
//  The student's home screen. It shows:
//    1. A greeting, a one-line summary of today, and quick actions
//    2. 4 key numbers: credits, sessions taught, sessions joined, rating
//    3. UPCOMING SESSIONS (with join buttons) and what is waiting for a reply
//    4. GRAPHS: sessions per month, credits in / out per week,
//       a "give and take" seesaw, busiest days, top skills
//    5. RATINGS & REVIEWS: average, 1-5 star bars, latest comments
//    6. "Rate your sessions": rate people you finished a session with
//    7. MY SKILLS: what you teach and what you want to learn
//    8. SUGGESTED FOR YOU: students who teach what you want to learn
//    9. A "getting started" checklist
//
//  DESIGN IDEA — "COMMAND CENTER":
//    - The hero changes with the time of day (morning, afternoon, evening,
//      night): different colours and a sun / moon that floats.
//    - Charts are drawn by hand in SVG and DRAW THEMSELVES when you scroll
//      to them (lines trace, bars grow, rings fill, numbers count up).
//    - The "give and take" seesaw tips toward what you do more, and keeps
//      swaying gently.
//    - Cards lift and tilt toward your mouse; everything slides in on scroll.
//    People who turned on "reduce motion" on their device get a calm page.
//
//  File map:
//    A) Imports + settings       E) OverviewApi (server calls only)
//    B) Helper functions         F) UserOverviewView (the class component)
//    C) Page CSS (animations)    G) UserOverview (export, hands hooks to the class)
//    D) Small pieces and charts
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks (useAxiosSecure, useAuth,
//  useNavigate) and passes the results to the class as props.
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router';
import {
    FaCoins,
    FaLightbulb,
    FaBookOpen,
    FaStar,
    FaRegCalendarAlt,
    FaRegClock,
    FaVideo,
    FaMapMarkerAlt,
    FaChevronRight,
    FaPaperPlane,
    FaBell,
    FaCheck,
    FaArrowUp,
    FaArrowDown,
    FaChartLine,
    FaExternalLinkAlt,
    FaQuoteLeft,
    FaBalanceScale,
    FaSun,
    FaMoon,
    FaCloudSun,
    FaUserFriends,
    FaFlagCheckered,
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
const CHIP_COLORS = [PALETTE.lavender, PALETTE.pink, PALETTE.sky, PALETTE.mint];
const INK = '#1f2547';      // dark text that is easy to read on pastel colours
const ACCENT = '#6c72e8';   // stronger lavender-blue for lines and focus
const LINE_TEACH = '#8f95f2';
const LINE_LEARN = '#d58ad3';
const GOLD = '#f5b301';     // stars

const AVATARS = { male: boyImg, female: girlImg };
const POLL_MS = 60000;      // quietly refresh every minute

// Names of the week days (Saturday first, like the rest of the app)
const DAY_INFO = {
    sat: { letter: 'S', name: 'Saturday' }, sun: { letter: 'S', name: 'Sunday' }, mon: { letter: 'M', name: 'Monday' },
    tue: { letter: 'T', name: 'Tuesday' }, wed: { letter: 'W', name: 'Wednesday' }, thu: { letter: 'T', name: 'Thursday' },
    fri: { letter: 'F', name: 'Friday' },
};

// The hero looks different at different times of the day
const DAY_PARTS = {
    morning: { greeting: 'Good morning', icon: FaSun, colors: [PALETTE.sky, PALETTE.mint, PALETTE.lavender] },
    afternoon: { greeting: 'Good afternoon', icon: FaCloudSun, colors: [PALETTE.lavender, PALETTE.sky, PALETTE.mint] },
    evening: { greeting: 'Good evening', icon: FaCloudSun, colors: [PALETTE.pink, PALETTE.lavender, PALETTE.sky] },
    night: { greeting: 'Hello, night owl', icon: FaMoon, colors: [PALETTE.lavender, PALETTE.sky, PALETTE.pink] },
};

// Shared Tailwind / DaisyUI classes
const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';
const PRIMARY_BTN = 'btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700';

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
    show(message, { position: 'top-right', autoClose: 3200 });
};

const pad = (n) => String(n).padStart(2, '0');
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;

// Which part of the day is it in Bangladesh?
const getDayPart = () => {
    const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Dhaka' })) % 24;
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
};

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

// "5 min ago" ...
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

// Turns points [{x,y}] into a smooth SVG curve
const smoothPath = (points) =>
    points
        .map((p, i) => {
            if (i === 0) return `M${p.x},${p.y}`;
            const prev = points[i - 1];
            const mid = (prev.x + p.x) / 2;
            return `C${mid},${prev.y} ${mid},${p.y} ${p.x},${p.y}`;
        })
        .join(' ');

// A sentence about the day
const getSummary = (data) => {
    const upcoming = data?.upcoming?.length ?? 0;
    const incoming = data?.waiting?.pendingIncoming ?? 0;
    const toReview = data?.toReview?.length ?? 0;
    const parts = [];
    if (upcoming > 0) parts.push(`${upcoming} upcoming ${upcoming === 1 ? 'session' : 'sessions'}`);
    if (incoming > 0) parts.push(`${incoming} ${incoming === 1 ? 'request' : 'requests'} waiting for your reply`);
    if (toReview > 0) parts.push(`${toReview} ${toReview === 1 ? 'session' : 'sessions'} to rate`);
    if (parts.length > 0) return `You have ${parts.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
    if ((data?.kpis?.taught?.total ?? 0) + (data?.kpis?.learned?.total ?? 0) === 0) return 'Welcome! Request your first session or share a skill to get started.';
    return 'Nothing is waiting for you. A great time to book your next session.';
};

// The "getting started" tasks. Each knows if it is done and where to go.
const getTasks = (data) => {
    const k = data?.kpis ?? {};
    return [
        { key: 'profile', label: 'Complete your profile', hint: `${data?.profile?.completeness ?? 0}% done`, done: (data?.profile?.completeness ?? 0) >= 80, to: '/dashboard/myProfile' },
        { key: 'teach', label: 'Add a skill you can teach', hint: 'Earn 10 credits per session', done: (data?.skills?.teach ?? []).length > 0, to: '/dashboard/myProfile' },
        { key: 'learn', label: 'Add something you want to learn', hint: 'Get matched with teachers', done: (data?.skills?.learn ?? []).length > 0, to: '/dashboard/myProfile' },
        { key: 'availability', label: 'Set your availability', hint: 'Tell students when you are free', done: (data?.availability?.teachHours ?? 0) + (data?.availability?.learnHours ?? 0) > 0, to: '/dashboard/myAvailability' },
        { key: 'request', label: 'Request or accept a session', hint: 'Start swapping skills', done: (k.taught?.total ?? 0) + (k.learned?.total ?? 0) + (data?.upcoming?.length ?? 0) + (data?.waiting?.pendingOutgoing ?? 0) + (data?.waiting?.pendingIncoming ?? 0) > 0, to: '/dashboard/sessionRequest' },
        { key: 'complete', label: 'Complete your first session', hint: 'Credits move when it is completed', done: (k.taught?.total ?? 0) + (k.learned?.total ?? 0) > 0, to: '/dashboard/mySessions' },
    ];
};

// ---------------------------------------------------------------------
// C) PAGE CSS — all the animations (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  /* ---------- continuous animations ---------- */
  @keyframes ov-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(28px, -22px) scale(1.1); } }
  @keyframes ov-orb { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-14px) rotate(8deg); } }
  @keyframes ov-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes ov-sway { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } }
  @keyframes ov-twinkle { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.18); opacity: 0.8; } }
  @keyframes ov-ping { 0% { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0.5); } 100% { box-shadow: 0 0 0 10px rgba(108, 114, 232, 0); } }
  @keyframes ov-dot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.8); opacity: 0.35; } }
  @keyframes ov-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }

  .ov-blob  { animation: ov-blob var(--dur, 18s) ease-in-out infinite; }
  .ov-orb   { animation: ov-orb 7s ease-in-out infinite; }
  .ov-grad  { background-size: 220% 220%; animation: ov-grad 14s ease infinite; }
  .ov-sway  { animation: ov-sway 4.5s ease-in-out infinite; }
  .ov-twinkle { animation: ov-twinkle 2.6s ease-in-out infinite; transform-origin: center; }
  .ov-ping  { animation: ov-ping 1.8s ease-out infinite; }
  .ov-dot   { animation: ov-dot 1.6s ease-in-out infinite; }
  .ov-float { animation: ov-float 5s ease-in-out infinite; }

  /* ---------- scroll reveal ---------- */
  .ov-reveal {
    opacity: 0;
    transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms);
  }
  .ov-up    { transform: translateY(32px) scale(0.98); }
  .ov-left  { transform: translateX(-44px); }
  .ov-right { transform: translateX(44px); }
  .ov-scale { transform: scale(0.88); }
  .ov-reveal.is-in { opacity: 1; transform: none; }

  /* ---------- 3D tilt + light spot that follows the mouse ---------- */
  .ov-tilt { transition: transform 0.25s ease, box-shadow 0.3s ease; transform-style: preserve-3d; will-change: transform; }
  .ov-tilt:hover { box-shadow: 0 22px 44px -22px rgba(31, 37, 71, 0.38); }
  .ov-spot { position: relative; }
  .ov-spot::before {
    content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1;
    background: radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.5), transparent 60%);
    opacity: 0; transition: opacity 0.3s ease;
  }
  .ov-spot:hover::before { opacity: 1; }

  /* ---------- hover effects ---------- */
  .ov-lift { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .ov-lift:hover { transform: translateY(-4px); box-shadow: 0 16px 32px -20px rgba(31, 37, 71, 0.4); }
  .ov-lift:hover .ov-icon { transform: rotate(-10deg) scale(1.12); }
  .ov-icon { transition: transform 0.3s ease; }
  .ov-slide { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .ov-slide:hover { transform: translateX(6px); box-shadow: 0 12px 26px -18px rgba(31, 37, 71, 0.45); }

  /* ---------- calm mode ---------- */
  @media (prefers-reduced-motion: reduce) {
    .ov-blob, .ov-orb, .ov-grad, .ov-sway, .ov-twinkle, .ov-ping, .ov-dot, .ov-float { animation: none !important; }
    .ov-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .ov-tilt, .ov-lift, .ov-slide { transition: none; }
  }
`;

// ---------------------------------------------------------------------
// D) SMALL PIECES AND CHARTS (each one has exactly ONE visual job)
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
            { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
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
        <div ref={ref} className={`ov-reveal ov-${variant} ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>
            {children}
        </div>
    );
}

// A number that counts up from 0 when it appears (decimals = 1 for ratings)
function CountUp({ value, duration = 1300, decimals = 0 }) {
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
            setShown(target * (1 - Math.pow(1 - progress, 3)));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, value, duration]);

    return <span ref={ref}>{shown.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>;
}

// A card that tilts toward the mouse and shows a light spot (mouse devices only)
function TiltCard({ children, className = '', max = 6 }) {
    const ref = useRef(null);
    const canTilt = () =>
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: fine)')?.matches) && !prefersReducedMotion();

    const onMove = (event) => {
        const node = ref.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        node.style.setProperty('--mx', `${x * 100}%`);
        node.style.setProperty('--my', `${y * 100}%`);
        if (canTilt()) {
            node.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-3px)`;
        }
    };
    const onLeave = () => {
        if (ref.current) ref.current.style.transform = '';
    };

    return (
        <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`ov-tilt ov-spot ${className}`}>
            {children}
        </div>
    );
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

// Card title with a small coloured icon bubble
function CardTitle({ icon: Icon, color, title, subtitle, right }) {
    return (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: color, color: INK }}><Icon size={15} /></span>
                <div>
                    <h3 className="text-base font-extrabold text-gray-900">{title}</h3>
                    {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
                </div>
            </div>
            {right}
        </div>
    );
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

// Shows a rating like 4.5 as filled stars (the last one can be half full)
function Stars({ value = 0, size = 16 }) {
    const pct = Math.max(0, Math.min(100, (value / 5) * 100));
    const row = (color, twinkle) => (
        <span className="flex w-max gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => <FaStar key={i} size={size} style={{ color }} className={twinkle ? 'ov-twinkle' : ''} />)}
        </span>
    );
    return (
        <span className="relative inline-block" role="img" aria-label={`${value} out of 5 stars`}>
            {row('#e5e7eb', false)}
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>{row(GOLD, true)}</span>
        </span>
    );
}

// 5 stars you can click to give a rating
function StarPicker({ value, onChange, label }) {
    const [hover, setHover] = useState(0);
    const shown = hover || value;
    return (
        <div className="flex gap-1" role="radiogroup" aria-label={label} onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} ${i === 1 ? 'star' : 'stars'}`} onMouseEnter={() => setHover(i)} onClick={() => onChange?.(i)} className="transition-transform duration-200 hover:scale-125">
                    <FaStar size={24} style={{ color: i <= shown ? GOLD : '#e5e7eb' }} />
                </button>
            ))}
        </div>
    );
}

// A ring that fills up (used for the profile strength)
function ProgressRing({ percent = 0, size = 150, children }) {
    const [ref, inView] = useInView();
    const stroke = 13;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const filled = inView ? (Math.max(0, Math.min(100, percent)) / 100) * circumference : 0;

    return (
        <div ref={ref} className="relative" style={{ width: size, height: size }}>
            <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" role="img" aria-label={`Profile ${percent} percent complete`}>
                <defs>
                    <linearGradient id="ov-ring" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={LINE_TEACH} />
                        <stop offset="100%" stopColor={LINE_LEARN} />
                    </linearGradient>
                </defs>
                <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={stroke} />
                <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="url(#ov-ring)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${filled} ${circumference}`} style={{ transition: 'stroke-dasharray 1.6s cubic-bezier(0.22, 1, 0.36, 1)' }} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">{children}</div>
        </div>
    );
}

// Sessions per month: two smooth lines that draw themselves
function AreaChart({ months }) {
    const [ref, inView] = useInView();
    const list = Array.isArray(months) ? months : [];
    const W = 560, H = 230, L = 30, R = 14, T = 18, B = 34;
    const maxValue = Math.max(2, ...list.map((m) => Math.max(m?.taught ?? 0, m?.learned ?? 0)));
    const xs = (i) => L + (list.length > 1 ? (i / (list.length - 1)) * (W - L - R) : 0);
    const ys = (v) => T + (1 - v / maxValue) * (H - T - B);
    const empty = list.every((m) => (m?.taught ?? 0) + (m?.learned ?? 0) === 0);

    const series = [
        { key: 'taught', label: 'Taught', stroke: LINE_TEACH, fill: PALETTE.lavender },
        { key: 'learned', label: 'Learned', stroke: LINE_LEARN, fill: PALETTE.pink },
    ].map((s) => {
        const points = list.map((m, i) => ({ x: xs(i), y: ys(m?.[s.key] ?? 0), value: m?.[s.key] ?? 0, label: m?.label }));
        const line = smoothPath(points);
        const last = points[points.length - 1];
        const first = points[0];
        return { ...s, points, line, area: points.length ? `${line} L${last.x},${H - B} L${first.x},${H - B} Z` : '' };
    });

    return (
        <div ref={ref}>
            <div className="mb-2 flex items-center gap-4 text-xs font-bold text-gray-600">
                {series.map((s) => (
                    <span key={s.key} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.stroke }} /> {s.label}</span>
                ))}
            </div>
            <div className="relative">
                <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sessions taught and learned in the last 6 months">
                    <defs>
                        {series.map((s) => (
                            <linearGradient key={s.key} id={`ov-area-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={s.fill} stopOpacity="0.9" />
                                <stop offset="100%" stopColor={s.fill} stopOpacity="0" />
                            </linearGradient>
                        ))}
                    </defs>
                    {/* guide lines */}
                    {[0, 1, 2, 3].map((i) => {
                        const value = Math.round((maxValue / 3) * i);
                        const y = ys((maxValue / 3) * i);
                        return (
                            <g key={i}>
                                <line x1={L} x2={W - R} y1={y} y2={y} stroke="#eef0f4" strokeDasharray="4 5" />
                                <text x={L - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#9ca3af">{value}</text>
                            </g>
                        );
                    })}
                    {/* month names */}
                    {list.map((m, i) => <text key={m?.key ?? i} x={xs(i)} y={H - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#6b7280">{m?.label}</text>)}

                    {series.map((s) => (
                        <g key={s.key}>
                            <path d={s.area} fill={`url(#ov-area-${s.key})`} style={{ opacity: inView ? 0.55 : 0, transition: 'opacity 1.4s ease 0.5s' }} />
                            <path d={s.line} fill="none" stroke={s.stroke} strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={inView ? 0 : 1} style={{ transition: 'stroke-dashoffset 1.8s cubic-bezier(0.22, 1, 0.36, 1)' }} />
                            {s.points.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r={inView ? 4.5 : 0} fill="#fff" stroke={s.stroke} strokeWidth="2.5" style={{ transition: `r 0.4s ease ${0.9 + i * 0.12}s` }}>
                                    <title>{`${p.label}: ${p.value} ${s.label.toLowerCase()}`}</title>
                                </circle>
                            ))}
                        </g>
                    ))}
                </svg>
                {empty && <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm font-semibold text-gray-400">Complete a session to see your trend</p>}
            </div>
        </div>
    );
}

// Credits in (up) and out (down) for each of the last 8 weeks
function FlowBars({ weeks }) {
    const [ref, inView] = useInView();
    const list = Array.isArray(weeks) ? weeks : [];
    const max = Math.max(5, ...list.map((w) => Math.max(w?.earned ?? 0, w?.spent ?? 0)));
    const totalIn = list.reduce((t, w) => t + (w?.earned ?? 0), 0);
    const totalOut = list.reduce((t, w) => t + (w?.spent ?? 0), 0);
    const half = 78; // pixels above / below the middle line

    return (
        <div ref={ref}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-4 text-gray-600">
                    <span className="inline-flex items-center gap-1.5"><FaArrowUp size={10} style={{ color: '#2f9e5b' }} /> Earned {totalIn}</span>
                    <span className="inline-flex items-center gap-1.5"><FaArrowDown size={10} style={{ color: '#c0589d' }} /> Spent {totalOut}</span>
                </div>
                <span className="rounded-full px-3 py-1" style={{ backgroundColor: totalIn - totalOut >= 0 ? PALETTE.mint : PALETTE.pink, color: INK }}>Net {signed(totalIn - totalOut)}</span>
            </div>
            <div className="relative flex items-center justify-between gap-1.5" style={{ height: half * 2 + 28 }}>
                <span aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-gray-200" style={{ top: half }} />
                {list.map((w, i) => (
                    <div key={w?.start ?? i} className="group relative flex h-full flex-1 flex-col items-center" title={`${w?.label}: +${w?.earned ?? 0} / −${w?.spent ?? 0}`}>
                        <div className="flex w-full max-w-[28px] flex-col items-center justify-end" style={{ height: half }}>
                            <div className="w-full rounded-t-lg transition-all duration-300 group-hover:brightness-95" style={{ height: inView ? `${((w?.earned ?? 0) / max) * 100}%` : '0%', minHeight: (w?.earned ?? 0) > 0 ? 4 : 0, backgroundImage: `linear-gradient(180deg, ${PALETTE.mint}, ${PALETTE.lavender})`, transition: `height 1s cubic-bezier(0.22, 1, 0.36, 1) ${i * 80}ms` }} />
                        </div>
                        <div className="flex w-full max-w-[28px] flex-col items-center justify-start" style={{ height: half }}>
                            <div className="w-full rounded-b-lg transition-all duration-300 group-hover:brightness-95" style={{ height: inView ? `${((w?.spent ?? 0) / max) * 100}%` : '0%', minHeight: (w?.spent ?? 0) > 0 ? 4 : 0, backgroundImage: `linear-gradient(180deg, ${PALETTE.pink}, ${PALETTE.sky})`, transition: `height 1s cubic-bezier(0.22, 1, 0.36, 1) ${i * 80 + 100}ms` }} />
                        </div>
                        <span className="mt-1 text-[10px] font-bold text-gray-400 transition group-hover:text-gray-900">{w?.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// The "give and take" seesaw: it tips toward what you do more
function Seesaw({ taught = 0, learned = 0 }) {
    const [ref, inView] = useInView();
    const total = taught + learned;
    const angle = total === 0 ? 0 : Math.max(-16, Math.min(16, ((learned - taught) / total) * 16)); // learning more -> right side goes down
    const verdict = total === 0 ? 'No sessions yet' : Math.abs(taught - learned) <= 1 ? 'Nicely balanced' : taught > learned ? 'You give more than you take' : 'You take more than you give';

    return (
        <div ref={ref} className="text-center">
            <svg viewBox="0 0 320 190" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={`Taught ${taught} sessions, learned ${learned} sessions`}>
                {/* the stand */}
                <path d="M160 118 L132 176 L188 176 Z" fill={PALETTE.sky} />
                <rect x="104" y="172" width="112" height="10" rx="5" fill="#dbe3f1" />
                {/* the beam (tips, then keeps swaying a little) */}
                <g style={{ transformOrigin: '160px 118px', transform: `rotate(${inView ? angle : 0}deg)`, transition: 'transform 1.6s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                    <g className="ov-sway" style={{ transformOrigin: '160px 118px' }}>
                        <rect x="30" y="112" width="260" height="12" rx="6" fill="#e3e6f3" />
                        {/* left plate = teach */}
                        <circle cx="52" cy="82" r="34" fill={PALETTE.lavender} />
                        <line x1="52" y1="112" x2="52" y2="116" stroke="#cfd3ef" strokeWidth="3" />
                        <text x="52" y="80" textAnchor="middle" fontSize="26" fontWeight="900" fill={INK}>{taught}</text>
                        <text x="52" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill={INK}>TAUGHT</text>
                        {/* right plate = learn */}
                        <circle cx="268" cy="82" r="34" fill={PALETTE.pink} />
                        <line x1="268" y1="112" x2="268" y2="116" stroke="#e8c4e7" strokeWidth="3" />
                        <text x="268" y="80" textAnchor="middle" fontSize="26" fontWeight="900" fill={INK}>{learned}</text>
                        <text x="268" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill={INK}>LEARNED</text>
                    </g>
                </g>
                <circle cx="160" cy="118" r="9" fill={ACCENT} />
            </svg>
            <p className="-mt-1 text-sm font-extrabold" style={{ color: INK }}>{verdict}</p>
        </div>
    );
}

// Horizontal bars (used for the star distribution)
function BarRow({ label, value, max, color, delay }) {
    const [ref, inView] = useInView();
    return (
        <div ref={ref} className="flex items-center gap-2 text-xs font-bold text-gray-600">
            <span className="flex w-7 items-center gap-0.5">{label}<FaStar size={9} style={{ color: GOLD }} /></span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                <span className="block h-full rounded-full" style={{ width: inView ? `${max > 0 ? (value / max) * 100 : 0}%` : '0%', backgroundImage: `linear-gradient(90deg, ${color}, ${GOLD}66)`, transition: `width 1s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms` }} />
            </span>
            <span className="w-5 text-right">{value}</span>
        </div>
    );
}

// ---------------------------------------------------------------------
// E) OverviewApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class OverviewApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async getOverview() {
        const res = await this.http.get(`/overview/${this.email}`);
        return res?.data ?? null;
    }

    async createReview(payload) {
        const res = await this.http.post(`/reviews/${this.email}`, payload);
        return res?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// F) UserOverviewView — the class component that draws the page
// ---------------------------------------------------------------------
class UserOverviewView extends Component {
    constructor(props) {
        super(props);

        this.api = new OverviewApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;
        this.rateRef = React.createRef();

        this.state = {
            data: null,
            loading: true,
            loadError: '',
            drafts: {},        // ratings being typed: { sessionId: { rating, comment } }
            ratingBusy: null,  // id of the session being rated right now
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        this.load(false);
        this.pollTimer = setInterval(() => this.load(true), POLL_MS);
        document.addEventListener('visibilitychange', this.onVisible);
    }

    // If the login finishes AFTER this page opened, start loading when the email arrives
    componentDidUpdate(prevProps) {
        if (this.props?.email && prevProps?.email !== this.props.email) {
            this.api = new OverviewApi(this.props.axiosSecure, this.props.email);
            this.load(false);
        }
    }

    componentWillUnmount() {
        this.isAlive = false;
        clearInterval(this.pollTimer);
        document.removeEventListener('visibilitychange', this.onVisible);
    }

    safeSetState = (update) => {
        if (this.isAlive) this.setState(update);
    };

    onVisible = () => {
        if (!document.hidden) this.load(true);
    };

    // ---------- loading ----------
    // silent = true when the page refreshes by itself
    load = async (silent) => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }
        if (silent && typeof document !== 'undefined' && document.hidden) return;

        if (!silent) this.safeSetState({ loading: true, loadError: '' });
        try {
            const data = await this.api.getOverview();
            this.safeSetState({ data, loading: false, loadError: '' });
        } catch (error) {
            if (!silent) this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    // ---------- rating a finished session ----------
    setDraft = (sessionId, patch) => {
        this.setState((prev) => ({ drafts: { ...prev.drafts, [sessionId]: { rating: 0, comment: '', ...(prev.drafts?.[sessionId] ?? {}), ...patch } } }));
    };

    submitReview = async (item) => {
        const draft = this.state.drafts?.[item?.sessionId];
        if (!draft?.rating) {
            showToast('warning', 'Please tap the stars to choose a rating');
            return;
        }
        this.setState({ ratingBusy: item.sessionId });
        try {
            await this.api.createReview({ sessionId: item.sessionId, rating: draft.rating, comment: (draft.comment ?? '').trim() });
            showToast('success', `Thanks! You rated ${item.otherName}`);
            this.safeSetState({ ratingBusy: null });
            this.load(true);
        } catch (error) {
            this.safeSetState({ ratingBusy: null });
            showToast('error', getErrorMessage(error));
        }
    };

    go = (path) => this.props?.navigate?.(path);

    scrollToRate = () => this.rateRef?.current?.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero: greeting, summary, quick actions, profile ring ----
    renderHero() {
        const { data } = this.state;
        const part = DAY_PARTS[getDayPart()];
        const PartIcon = part.icon;
        const profile = data?.profile ?? {};
        const firstName = (profile?.name ?? this.props?.name ?? 'there').split(' ')[0];
        const completeness = profile?.completeness ?? 0;

        return (
            <section className="ov-grad relative overflow-hidden rounded-[2rem] border border-white p-6 shadow-sm md:p-8" style={{ backgroundImage: `linear-gradient(120deg, ${part.colors[0]}, ${part.colors[1]}, ${part.colors[2]})`, color: INK }}>
                <span aria-hidden="true" className="ov-blob pointer-events-none absolute -left-12 -top-14 h-52 w-52 rounded-full bg-white/40 blur-2xl" />
                <span aria-hidden="true" className="ov-blob pointer-events-none absolute -bottom-16 right-1/3 h-52 w-52 rounded-full bg-white/30 blur-2xl" style={{ '--dur': '24s' }} />
                <PartIcon aria-hidden="true" className="ov-orb pointer-events-none absolute right-8 top-6 hidden opacity-40 md:block" size={64} />

                <div className="relative grid items-center gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <Reveal>
                            <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold uppercase tracking-wider backdrop-blur">
                                <PartIcon size={11} /> Dashboard overview
                            </p>
                            <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">{part.greeting}, {firstName}</h1>
                            <p className="mt-2 max-w-xl text-base font-medium opacity-80">{getSummary(data)}</p>
                        </Reveal>
                        <Reveal delay={120}>
                            <div className="mt-6 flex flex-wrap gap-2">
                                <button type="button" onClick={() => this.go('/dashboard/sessionRequest')} className="btn btn-sm border-0 bg-white text-gray-800 shadow transition hover:-translate-y-0.5">
                                    <FaPaperPlane size={11} /> Request a session
                                </button>
                                <button type="button" onClick={() => this.go('/dashboard/myAvailability')} className="btn btn-sm border-0 bg-white/60 text-gray-800 transition hover:-translate-y-0.5 hover:bg-white">
                                    <FaRegClock size={11} /> My availability
                                </button>
                                <button type="button" onClick={() => this.go('/dashboard/notifications')} className="btn btn-sm border-0 bg-white/60 text-gray-800 transition hover:-translate-y-0.5 hover:bg-white">
                                    <FaBell size={11} /> Notifications
                                </button>
                            </div>
                        </Reveal>
                    </div>

                    <Reveal variant="right" delay={160} className="mx-auto">
                        <div className="flex flex-col items-center gap-3 rounded-3xl bg-white/50 p-5 backdrop-blur">
                            <ProgressRing percent={completeness} size={140}>
                                <div className="text-center">
                                    <Avatar gender={profile?.gender} name={profile?.name} size={56} className="mx-auto ring-4 ring-white" />
                                    <p className="mt-1 text-lg font-black"><CountUp value={completeness} />%</p>
                                </div>
                            </ProgressRing>
                            <p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Profile strength</p>
                            {completeness < 100 && (
                                <button type="button" onClick={() => this.go('/dashboard/myProfile')} className="text-xs font-extrabold underline">Complete your profile</button>
                            )}
                        </div>
                    </Reveal>
                </div>
            </section>
        );
    }

    // ---- 4 key numbers ----
    renderKpis() {
        const k = this.state.data?.kpis ?? {};
        const credits = k.credits ?? {};
        const change = credits.change7days ?? 0;
        const next = k.nextSession;

        const cards = [
            {
                key: 'credits', icon: FaCoins, label: 'Credits balance', color: PALETTE.mint, to: '/dashboard/wallet',
                value: <CountUp value={credits.balance ?? 0} />,
                hint: `${credits.available ?? 0} available · ${credits.reserved ?? 0} reserved`,
                chip: change !== 0 ? `${signed(change)} this week` : null, chipUp: change >= 0,
            },
            {
                key: 'taught', icon: FaLightbulb, label: 'Sessions taught', color: PALETTE.lavender, to: '/dashboard/mySessions',
                value: <CountUp value={k.taught?.total ?? 0} />,
                hint: `${k.taught?.hours ?? 0} hours of teaching`,
                chip: (k.taught?.thisMonth ?? 0) > 0 ? `+${k.taught.thisMonth} this month` : null, chipUp: true,
            },
            {
                key: 'learned', icon: FaBookOpen, label: 'Sessions joined', color: PALETTE.pink, to: '/dashboard/mySessions',
                value: <CountUp value={k.learned?.total ?? 0} />,
                hint: next ? `Next: ${formatDay(next.date)}` : 'No session booked',
                chip: (k.learned?.thisMonth ?? 0) > 0 ? `+${k.learned.thisMonth} this month` : null, chipUp: true,
            },
            {
                key: 'rating', icon: FaStar, label: 'Average rating', color: '#FFE08A', to: '/dashboard/myReviews',
                value: (k.rating?.count ?? 0) > 0 ? <CountUp value={k.rating.average} decimals={1} /> : '–',
                hint: (k.rating?.count ?? 0) > 0 ? `From ${k.rating.count} ${k.rating.count === 1 ? 'review' : 'reviews'}` : 'No reviews yet',
                chip: null, stars: k.rating?.average ?? 0,
            },
        ];

        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map((c, i) => {
                    const Icon = c.icon;
                    return (
                        <Reveal key={c.key} delay={i * 90} className="h-full">
                            <TiltCard className="h-full rounded-3xl">
                                <button type="button" onClick={() => this.go(c.to)} className="flex h-full w-full flex-col rounded-3xl p-5 text-left" style={{ backgroundImage: `linear-gradient(135deg, ${c.color}, ${c.color}99)`, color: INK }}>
                                    <span className="flex items-center justify-between">
                                        <span className="text-xs font-extrabold uppercase tracking-wide opacity-70">{c.label}</span>
                                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/60"><Icon size={14} /></span>
                                    </span>
                                    <span className="mt-3 text-4xl font-black leading-none">{c.value}</span>
                                    {c.stars !== undefined && <span className="mt-2"><Stars value={c.stars} size={14} /></span>}
                                    <span className="mt-2 text-xs font-medium opacity-70">{c.hint}</span>
                                    {c.chip && (
                                        <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-extrabold">
                                            {c.chipUp ? <FaArrowUp size={9} /> : <FaArrowDown size={9} />} {c.chip}
                                        </span>
                                    )}
                                </button>
                            </TiltCard>
                        </Reveal>
                    );
                })}
            </div>
        );
    }

    // ---- Upcoming sessions ----
    renderUpcoming() {
        const { upcoming = [], waiting = {} } = this.state.data ?? {};

        return (
            <Reveal variant="left">
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaRegCalendarAlt} color={PALETTE.sky} title="Upcoming sessions" subtitle="Accepted sessions coming up next"
                        right={<button type="button" onClick={() => this.go('/dashboard/mySessions')} className="btn btn-xs btn-ghost">All sessions <FaChevronRight size={9} /></button>} />

                    {upcoming.length === 0 ? (
                        <div className="rounded-2xl bg-gray-50 px-4 py-9 text-center">
                            <span className="ov-float mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: PALETTE.sky, color: INK }}><FaRegCalendarAlt size={18} /></span>
                            <p className="text-sm font-semibold text-gray-700">No upcoming sessions</p>
                            <button type="button" onClick={() => this.go('/dashboard/sessionRequest')} className={`${PRIMARY_BTN} mt-3`}><FaPaperPlane size={11} /> Request a session</button>
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {upcoming.map((s, i) => {
                                const teacher = s?.myRole === 'teacher';
                                return (
                                    <li key={s?.id ?? i} className="ov-slide flex flex-wrap items-center gap-4 rounded-2xl border border-gray-100 p-3 md:p-4">
                                        <DateTile date={s?.date} color={teacher ? PALETTE.lavender : PALETTE.pink} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-extrabold text-gray-900">{s?.topic}</p>
                                            <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                                                <Avatar gender={s?.otherGender} name={s?.otherName} size={18} />
                                                {teacher ? 'Teaching' : 'Learning from'} {s?.otherName}
                                            </p>
                                            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                                                <FaRegClock size={10} /> {formatRange(s?.startTime, s?.durationMinutes)} · {s?.mode}
                                            </p>
                                        </div>
                                        {s?.meeting?.link ? (
                                            <a href={s.meeting.link} target="_blank" rel="noopener noreferrer" className="btn btn-sm border-0 bg-blue-600 text-white transition hover:-translate-y-0.5 hover:bg-blue-700">
                                                <FaVideo size={11} /> Join <FaExternalLinkAlt size={9} />
                                            </a>
                                        ) : (
                                            <button type="button" onClick={() => this.go('/dashboard/mySessions')} className="btn btn-sm btn-outline transition hover:-translate-y-0.5">
                                                {s?.meeting?.location ? <><FaMapMarkerAlt size={10} /> Details</> : 'Details'}
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {((waiting?.pendingIncoming ?? 0) > 0 || (waiting?.pendingOutgoing ?? 0) > 0) && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {(waiting?.pendingIncoming ?? 0) > 0 && (
                                <button type="button" onClick={() => this.go('/dashboard/mySessions')} className="ov-ping inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold" style={{ backgroundColor: PALETTE.lavender, color: INK }}>
                                    <FaBell size={11} /> {waiting.pendingIncoming} {waiting.pendingIncoming === 1 ? 'request needs' : 'requests need'} your reply <FaChevronRight size={9} />
                                </button>
                            )}
                            {(waiting?.pendingOutgoing ?? 0) > 0 && (
                                <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold" style={{ backgroundColor: PALETTE.sky, color: INK }}>
                                    <FaRegClock size={11} /> Waiting for {waiting.pendingOutgoing} {waiting.pendingOutgoing === 1 ? 'reply' : 'replies'}
                                </span>
                            )}
                        </div>
                    )}
                </section>
            </Reveal>
        );
    }

    // ---- The two charts ----
    renderCharts() {
        const charts = this.state.data?.charts ?? {};
        return (
            <>
                <Reveal variant="left">
                    <section className={`${CARD} p-5 md:p-6`}>
                        <CardTitle icon={FaChartLine} color={PALETTE.lavender} title="Sessions per month" subtitle="Completed sessions in the last 6 months" />
                        <AreaChart months={charts?.months} />
                    </section>
                </Reveal>
                <Reveal variant="left" delay={100}>
                    <section className={`${CARD} p-5 md:p-6`}>
                        <CardTitle icon={FaCoins} color={PALETTE.mint} title="Credits in and out" subtitle="Last 8 weeks. Earned goes up, spent goes down" />
                        <FlowBars weeks={charts?.weeks} />
                    </section>
                </Reveal>
            </>
        );
    }

    // ---- Ratings and reviews ----
    renderReviews() {
        const rating = this.state.data?.rating ?? { average: 0, count: 0, distribution: {}, recent: [] };
        const max = Math.max(1, ...[1, 2, 3, 4, 5].map((n) => rating?.distribution?.[n] ?? 0));

        return (
            <Reveal variant="right">
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaStar} color="#FFE08A" title="Ratings & reviews"
                        right={<button type="button" onClick={() => this.go('/dashboard/myReviews')} className="btn btn-xs btn-ghost">See all <FaChevronRight size={9} /></button>} />

                    {rating.count === 0 ? (
                        <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">No reviews yet. Finish a session and ask your partner to rate you.</p>
                    ) : (
                        <>
                            <div className="flex items-center gap-4">
                                <div className="text-center">
                                    <p className="text-5xl font-black leading-none text-gray-900"><CountUp value={rating.average} decimals={1} /></p>
                                    <div className="mt-2"><Stars value={rating.average} size={14} /></div>
                                    <p className="mt-1 text-[11px] font-semibold text-gray-400">{rating.count} {rating.count === 1 ? 'review' : 'reviews'}</p>
                                </div>
                                <div className="flex-1 space-y-1.5">
                                    {[5, 4, 3, 2, 1].map((n, i) => <BarRow key={n} label={n} value={rating?.distribution?.[n] ?? 0} max={max} color={PALETTE.lavender} delay={i * 90} />)}
                                </div>
                            </div>

                            <ul className="mt-5 space-y-3">
                                {(rating.recent ?? []).slice(0, 3).map((r, i) => (
                                    <li key={r?.id ?? i} className="ov-slide rounded-2xl bg-gray-50 p-3.5">
                                        <div className="flex items-center gap-2.5">
                                            <Avatar gender={r?.reviewerGender} name={r?.reviewerName} size={28} />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-extrabold text-gray-800">{r?.reviewerName}</p>
                                                <p className="truncate text-[11px] text-gray-400">{r?.topic} · {timeAgo(r?.createdAt)}</p>
                                            </div>
                                            <Stars value={r?.rating ?? 0} size={11} />
                                        </div>
                                        {r?.comment && (
                                            <p className="mt-2 flex gap-2 text-xs text-gray-600"><FaQuoteLeft size={9} className="mt-0.5 shrink-0 text-gray-300" /> {r.comment}</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </section>
            </Reveal>
        );
    }

    // ---- Rate the sessions you finished ----
    renderToRate() {
        const { toReview = [] } = this.state.data ?? {};
        const { drafts, ratingBusy } = this.state;
        if (toReview.length === 0) return null;

        return (
            <Reveal variant="right" delay={80}>
                <section ref={this.rateRef} className="rounded-3xl p-5 md:p-6" style={{ backgroundImage: `linear-gradient(135deg, #FFE08A66, ${PALETTE.pink}66)` }}>
                    <CardTitle icon={FaStar} color="#FFE08A" title="Rate your sessions" subtitle="Tell others how it went" />
                    <ul className="space-y-3">
                        {toReview.map((item) => {
                            const draft = drafts?.[item?.sessionId] ?? { rating: 0, comment: '' };
                            const busy = ratingBusy === item?.sessionId;
                            return (
                                <li key={item?.sessionId} className="rounded-2xl bg-white p-4 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <Avatar gender={item?.otherGender} name={item?.otherName} size={36} />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-extrabold text-gray-900">{item?.topic}</p>
                                            <p className="truncate text-xs text-gray-500">{item?.myRole === 'teacher' ? 'You taught' : 'You learned from'} {item?.otherName} · {formatDay(item?.date)}</p>
                                        </div>
                                    </div>
                                    <div className="mt-3"><StarPicker value={draft.rating} onChange={(rating) => this.setDraft(item.sessionId, { rating })} label={`Rate ${item?.otherName}`} /></div>
                                    {draft.rating > 0 && (
                                        <div className="mt-3 space-y-2">
                                            <textarea rows={2} maxLength={300} value={draft.comment} onChange={(e) => this.setDraft(item.sessionId, { comment: e.target.value })} placeholder="Add a comment (optional)" className={TEXTAREA} />
                                            <button type="button" onClick={() => this.submitReview(item)} disabled={busy} className={`${PRIMARY_BTN} w-full`}>
                                                {busy ? <span className="loading loading-spinner loading-xs" /> : <FaCheck size={11} />} Send rating
                                            </button>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            </Reveal>
        );
    }

    // ---- Suggested students ----
    renderSuggestions() {
        const { suggestions = [], skills } = this.state.data ?? {};

        return (
            <Reveal variant="right" delay={120}>
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaUserFriends} color={PALETTE.sky} title="Suggested for you" subtitle="They teach what you want to learn" />
                    {suggestions.length === 0 ? (
                        <p className="rounded-2xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-400">
                            {(skills?.learn ?? []).length === 0 ? 'Add something you want to learn to see matches.' : 'No matching teachers yet. Check back soon!'}
                        </p>
                    ) : (
                        <ul className="space-y-2.5">
                            {suggestions.map((p, i) => (
                                <li key={p?.email ?? i}>
                                    <button type="button" onClick={() => this.go(`/dashboard/sessionRequest/${encodeURIComponent(p.email)}`)} className="ov-slide group flex w-full items-center gap-3 rounded-2xl border border-gray-100 p-3 text-left">
                                        <Avatar gender={p?.gender} name={p?.name} size={40} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-extrabold text-gray-900">{p?.name}</span>
                                            <span className="mt-0.5 flex flex-wrap gap-1">
                                                {(p?.matchedSkills ?? []).slice(0, 3).map((skill, j) => (
                                                    <span key={`${skill}-${j}`} className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ backgroundColor: CHIP_COLORS[(i + j) % 4], color: INK }}>{skill}</span>
                                                ))}
                                            </span>
                                        </span>
                                        <FaChevronRight size={11} className="text-gray-300 transition-transform duration-300 group-hover:translate-x-1" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </Reveal>
        );
    }

    // ---- My skills ----
    renderSkills() {
        const skills = this.state.data?.skills ?? { teach: [], learn: [] };

        const group = (title, Icon, list, colors, emptyText) => (
            <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-gray-400"><Icon size={11} /> {title}</p>
                {list.length === 0 ? (
                    <p className="text-sm text-gray-300">{emptyText}</p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {list.map((skill, i) => (
                            <span key={`${skill}-${i}`} className="rounded-full px-3.5 py-1.5 text-xs font-bold transition duration-300 hover:-translate-y-0.5 hover:shadow-md" style={{ backgroundColor: colors[i % colors.length], color: INK }}>{skill}</span>
                        ))}
                    </div>
                )}
            </div>
        );

        return (
            <Reveal variant="up">
                <section className={`${CARD} h-full p-5 md:p-6`}>
                    <CardTitle icon={FaLightbulb} color={PALETTE.pink} title="My skills" subtitle="What you teach and what you want to learn"
                        right={<button type="button" onClick={() => this.go('/dashboard/myProfile')} className="btn btn-xs btn-ghost">Edit <FaChevronRight size={9} /></button>} />
                    <div className="space-y-5">
                        {group('I can teach', FaLightbulb, skills.teach ?? [], [PALETTE.lavender, PALETTE.mint], 'Add a skill you can teach in your profile.')}
                        {group('I want to learn', FaBookOpen, skills.learn ?? [], [PALETTE.pink, PALETTE.sky], 'Add something you want to learn in your profile.')}
                    </div>
                </section>
            </Reveal>
        );
    }

    // ---- Seesaw ----
    renderBalance() {
        const k = this.state.data?.kpis ?? {};
        return (
            <Reveal variant="up" delay={100}>
                <section className={`${CARD} h-full p-5 md:p-6`}>
                    <CardTitle icon={FaBalanceScale} color={PALETTE.lavender} title="Give & take" subtitle="Sessions you taught against sessions you joined" />
                    <Seesaw taught={k.taught?.total ?? 0} learned={k.learned?.total ?? 0} />
                    <div className="mt-3 grid grid-cols-2 gap-3 text-center text-xs font-bold">
                        <span className="rounded-2xl px-3 py-2" style={{ backgroundColor: `${PALETTE.lavender}88`, color: INK }}>{k.taught?.hours ?? 0} h taught</span>
                        <span className="rounded-2xl px-3 py-2" style={{ backgroundColor: `${PALETTE.pink}88`, color: INK }}>{k.learned?.hours ?? 0} h learned</span>
                    </div>
                </section>
            </Reveal>
        );
    }

    // ---- Busiest days + top skills ----
    renderInsights() {
        const charts = this.state.data?.charts ?? {};
        const days = charts?.busiestDays ?? [];
        const maxDay = Math.max(1, ...days.map((d) => d?.count ?? 0));
        const top = charts?.topSkills ?? [];
        const maxTop = Math.max(1, ...top.map((t) => (t?.taught ?? 0) + (t?.learned ?? 0)));

        return (
            <Reveal variant="right" delay={160}>
                <section className={`${CARD} h-full p-5 md:p-6`}>
                    <CardTitle icon={FaChartLine} color={PALETTE.sky} title="Insights" subtitle="When and what you swap most" />

                    <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-gray-400">Busiest days</p>
                    <div className="flex items-end justify-between gap-1.5" style={{ height: 84 }}>
                        {days.map((d, i) => (
                            <div key={d?.day ?? i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${DAY_INFO[d?.day]?.name}: ${d?.count ?? 0} sessions`}>
                                <span className="text-[10px] font-extrabold text-gray-500 opacity-0 transition group-hover:opacity-100">{d?.count}</span>
                                <span className="w-full max-w-[22px] rounded-t-lg transition-all duration-700 group-hover:brightness-95" style={{ height: `${Math.max(((d?.count ?? 0) / maxDay) * 100, d?.count ? 12 : 4)}%`, backgroundColor: (d?.count ?? 0) === maxDay && maxDay > 0 && d?.count ? ACCENT : PALETTE.lavender, opacity: d?.count ? 1 : 0.4 }} />
                                <span className="text-[10px] font-bold text-gray-400">{DAY_INFO[d?.day]?.letter}</span>
                            </div>
                        ))}
                    </div>

                    <p className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-wide text-gray-400">Top skills in your sessions</p>
                    {top.length === 0 ? (
                        <p className="text-sm text-gray-300">Your most used skills appear here.</p>
                    ) : (
                        <ul className="space-y-2">
                            {top.map((t, i) => (
                                <li key={`${t?.name}-${i}`} className="text-xs font-bold text-gray-600">
                                    <div className="mb-1 flex justify-between"><span className="truncate">{t?.name}</span><span className="text-gray-400">{(t?.taught ?? 0) + (t?.learned ?? 0)}</span></div>
                                    <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-100" style={{ width: `${Math.max((((t?.taught ?? 0) + (t?.learned ?? 0)) / maxTop) * 100, 14)}%` }}>
                                        {(t?.taught ?? 0) > 0 && <span style={{ flex: t.taught, backgroundColor: PALETTE.lavender }} />}
                                        {(t?.learned ?? 0) > 0 && <span style={{ flex: t.learned, backgroundColor: PALETTE.pink }} />}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </Reveal>
        );
    }

    // ---- Getting started checklist ----
    renderChecklist() {
        const tasks = getTasks(this.state.data);
        const done = tasks.filter((t) => t.done).length;
        const all = done === tasks.length;

        return (
            <Reveal variant="scale">
                <section className={`${CARD} overflow-hidden p-5 md:p-6`}>
                    <CardTitle icon={FaFlagCheckered} color={PALETTE.mint} title={all ? 'You are all set!' : 'Getting started'} subtitle={`${done} of ${tasks.length} steps done`} />
                    <div className="mb-5 h-2.5 overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full" style={{ width: `${(done / tasks.length) * 100}%`, backgroundImage: `linear-gradient(90deg, ${PALETTE.mint}, ${PALETTE.sky}, ${PALETTE.lavender})`, transition: 'width 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }} />
                    </div>
                    <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {tasks.map((t) => (
                            <li key={t.key}>
                                <button type="button" onClick={() => (t.key === 'rate' ? this.scrollToRate() : this.go(t.to))} className="ov-slide group flex w-full items-center gap-3 rounded-2xl border border-gray-100 p-3 text-left" style={{ backgroundColor: t.done ? `${PALETTE.mint}33` : 'white' }}>
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white" style={{ backgroundColor: t.done ? '#3fbf72' : '#d9dce3' }}>
                                        <FaCheck size={11} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className={`block text-sm font-bold ${t.done ? 'text-gray-500 line-through decoration-gray-300' : 'text-gray-900'}`}>{t.label}</span>
                                        <span className="block text-xs text-gray-400">{t.hint}</span>
                                    </span>
                                    {!t.done && <FaChevronRight size={11} className="text-gray-300 transition-transform duration-300 group-hover:translate-x-1" />}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            </Reveal>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        // 1) First load in progress
        if (loading) return <Loading message="Preparing your overview..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load your overview</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={() => this.load(false)} className={`${PRIMARY_BTN} mt-4`}>Try again</button>
                </div>
            );
        }

        // 3) Normal page
        return (
            <div className="mx-auto max-w-7xl space-y-6">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderKpis()}

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* wide column */}
                    <div className="space-y-6 lg:col-span-2">
                        {this.renderUpcoming()}
                        {this.renderCharts()}
                    </div>
                    {/* narrow column */}
                    <div className="space-y-6">
                        {this.renderReviews()}
                        {this.renderToRate()}
                        {this.renderSuggestions()}
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {this.renderSkills()}
                    {this.renderBalance()}
                    {this.renderInsights()}
                </div>

                {this.renderChecklist()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function UserOverview() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};
    const navigate = useNavigate();

    return (
        <UserOverviewView
            axiosSecure={axiosSecure}
            navigate={navigate}
            email={(user?.email ?? '').trim().toLowerCase()}
            name={user?.displayName ?? ''}
        />
    );
}