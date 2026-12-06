// src/Pages/Dashboard/User/Wallet.jsx
// =====================================================================
//  LEARN&SHARE — WALLET PAGE  (class-based component)
// =====================================================================
//  What the student sees here:
//    1. Their TOTAL credits on a glossy "credit card"
//    2. A ring showing AVAILABLE credits vs credits RESERVED for open
//       session requests
//    3. How much they EARNED (teaching), SPENT (learning) and RECEIVED
//       (from the admin), and how many sessions that was
//    4. A 6-month chart of credits coming in and going out
//    5. "Coming up": sessions that will add or take credits soon
//    6. A full TIMELINE of every credit movement with the balance after it
//    7. A form to REQUEST more credits from the admin + request history
//
//  DESIGN IDEA — "CREDIT VAULT":
//    - The balance is a living credit card: it tilts toward your mouse,
//      a light sheen sweeps across it, and coins float and spin around it.
//    - Money going IN is mint / lavender, money going OUT is pink / sky.
//    - Numbers count up, ring and bars draw themselves, and the timeline
//      items slide in from the sides when you scroll to them.
//    People who turned on "reduce motion" on their device get a calm page.
//
//  File map:
//    A) Imports + settings       E) WalletApi (server calls only)
//    B) Helper functions         F) WalletView (the class component)
//    C) Page CSS (animations)    G) Wallet (export, hands hooks to the class)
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
    FaCoins,
    FaArrowUp,
    FaArrowDown,
    FaGift,
    FaLightbulb,
    FaBookOpen,
    FaRegCalendarAlt,
    FaRegClock,
    FaPaperPlane,
    FaCheck,
    FaTimes,
    FaHourglassHalf,
    FaChevronRight,
    FaHistory,
    FaChartBar,
    FaLock,
    FaInfoCircle,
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
const ACCENT = '#6c72e8';   // stronger lavender-blue for focus and lines

const AVATARS = { male: boyImg, female: girlImg };

const POLL_MS = 60000;      // quietly refresh every minute
const MAX_CREDIT_REQUEST = 50; // same limit as the backend
const QUICK_AMOUNTS = [5, 10, 20, 50];
const TX_STEP = 8;          // how many timeline rows to show at a time

// What each kind of credit movement looks like
const TX_META = {
    earned: { label: 'Earned', icon: FaArrowUp, color: PALETTE.mint },
    spent: { label: 'Spent', icon: FaArrowDown, color: PALETTE.pink },
    granted: { label: 'From admin', icon: FaGift, color: PALETTE.lavender },
    bonus: { label: 'Welcome', icon: FaCoins, color: PALETTE.sky },
};

// Timeline filter chips
const FILTERS = [
    { key: 'all', label: 'All', test: () => true },
    { key: 'earned', label: 'Earned', test: (t) => t?.type === 'earned' },
    { key: 'spent', label: 'Spent', test: (t) => t?.type === 'spent' },
    { key: 'received', label: 'Received', test: (t) => ['granted', 'bonus'].includes(t?.type) },
];

// Credit request status
const REQUEST_META = {
    pending: { label: 'Pending', color: PALETTE.sky, icon: FaHourglassHalf },
    approved: { label: 'Approved', color: PALETTE.mint, icon: FaCheck },
    rejected: { label: 'Rejected', color: PALETTE.pink, icon: FaTimes },
};

// Positions of the floating coins around the hero
const COIN_SPOTS = [
    { style: { top: '6%', left: '4%' }, size: 34, dur: '6s', delay: '0s' },
    { style: { top: '18%', right: '6%' }, size: 28, dur: '7s', delay: '0.8s' },
    { style: { bottom: '12%', left: '9%' }, size: 24, dur: '5.5s', delay: '1.5s' },
    { style: { bottom: '20%', right: '12%' }, size: 38, dur: '8s', delay: '0.4s' },
    { style: { top: '48%', left: '46%' }, size: 20, dur: '6.5s', delay: '2s' },
];

// Shared Tailwind / DaisyUI classes
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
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
    show(message, { position: 'top-right', autoClose: 3200 });
};

// "+10" / "-5"
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;

// Date -> "12 Nov 2026" (Bangladesh time). "-" if the date is bad.
const formatDay = (value) => {
    const d = value ? new Date(value) : null;
    return d && !Number.isNaN(d.getTime())
        ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' })
        : '-';
};

// Date -> "November 2026" (used for the month headings in the timeline)
const formatMonth = (value) => {
    const d = value ? new Date(value) : null;
    return d && !Number.isNaN(d.getTime())
        ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' })
        : 'Earlier';
};

// "2026-12-10" + "18:30" -> "10 Dec · 6:30 PM"
const formatWhen = (date, time) => {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    const [hh, mm] = String(time ?? '').split(':').map(Number);
    if (!y || Number.isNaN(hh)) return '-';
    const day = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return `${day} · ${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
};

// "5 min ago" ...
const timeAgo = (value) => {
    const diff = Date.now() - new Date(value ?? 0).getTime();
    if (Number.isNaN(diff) || diff < 0) return '';
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min} min ago`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `${hours} h ago`;
    return `${Math.floor(hours / 24)} d ago`;
};

// A friendly sentence about the wallet
const getInsight = (w) => {
    if (!w) return '';
    if ((w.available ?? 0) < (w.rules?.cost ?? 5)) return 'Your available credits are low. Teach a session to earn 10 credits, or request credits below.';
    if ((w.pendingEarnings ?? 0) > 0) return `You will earn ${w.pendingEarnings} credits when your accepted teaching sessions are completed.`;
    if ((w.totals?.earned ?? 0) > (w.totals?.spent ?? 0)) return 'Nice! You give more than you take. Keep sharing your skills.';
    return 'Teach a session to earn 10 credits. Learning one costs 5.';
};

// ---------------------------------------------------------------------
// C) PAGE CSS — all the animations (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  /* ---------- continuous animations ---------- */
  @keyframes wl-coin {
    0%, 100% { transform: translateY(0) rotateY(0deg); }
    50%      { transform: translateY(-18px) rotateY(180deg); }
  }
  @keyframes wl-sheen {
    0%        { transform: translateX(-140%) skewX(-18deg); }
    55%, 100% { transform: translateX(300%) skewX(-18deg); }
  }
  @keyframes wl-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes wl-blob {
    0%, 100% { transform: translate(0, 0) scale(1); }
    50%      { transform: translate(28px, -22px) scale(1.1); }
  }
  @keyframes wl-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.8); opacity: 0.35; } }
  @keyframes wl-breathe { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.08); } }

  .wl-coin  { animation: wl-coin var(--dur, 6s) ease-in-out var(--delay, 0s) infinite; transform-style: preserve-3d; }
  .wl-grad  { background-size: 220% 220%; animation: wl-grad 14s ease infinite; }
  .wl-blob  { animation: wl-blob var(--dur, 18s) ease-in-out infinite; }
  .wl-pulse { animation: wl-pulse 1.7s ease-in-out infinite; }
  .wl-breathe { animation: wl-breathe 3.5s ease-in-out infinite; }

  /* the light that sweeps across the credit card */
  .wl-sheen { position: relative; overflow: hidden; }
  .wl-sheen::after {
    content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 38%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
    animation: wl-sheen 5.5s ease-in-out infinite; pointer-events: none;
  }

  /* ---------- scroll reveal ---------- */
  .wl-reveal {
    opacity: 0;
    transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms);
  }
  .wl-up    { transform: translateY(32px) scale(0.98); }
  .wl-left  { transform: translateX(-44px); }
  .wl-right { transform: translateX(44px); }
  .wl-scale { transform: scale(0.88); }
  .wl-reveal.is-in { opacity: 1; transform: none; }

  /* ---------- 3D tilt + light spot that follows the mouse ---------- */
  .wl-tilt { transition: transform 0.25s ease, box-shadow 0.3s ease; transform-style: preserve-3d; will-change: transform; }
  .wl-tilt:hover { box-shadow: 0 22px 44px -22px rgba(31, 37, 71, 0.38); }
  .wl-spot { position: relative; }
  .wl-spot::before {
    content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1;
    background: radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.5), transparent 60%);
    opacity: 0; transition: opacity 0.3s ease;
  }
  .wl-spot:hover::before { opacity: 1; }

  /* ---------- hover effects ---------- */
  .wl-lift { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .wl-lift:hover { transform: translateY(-5px); box-shadow: 0 18px 36px -20px rgba(31, 37, 71, 0.4); }
  .wl-lift:hover .wl-icon { transform: rotate(-10deg) scale(1.12); }
  .wl-icon { transition: transform 0.3s ease; }
  .wl-slide { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .wl-slide:hover { transform: translateX(6px); box-shadow: 0 12px 28px -18px rgba(31, 37, 71, 0.45); }

  /* ---------- calm mode ---------- */
  @media (prefers-reduced-motion: reduce) {
    .wl-coin, .wl-grad, .wl-blob, .wl-pulse, .wl-breathe, .wl-sheen::after { animation: none !important; }
    .wl-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .wl-tilt, .wl-lift, .wl-slide { transition: none; }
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
        <div ref={ref} className={`wl-reveal wl-${variant} ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>
            {children}
        </div>
    );
}

// A number that counts up from 0 when it appears
function CountUp({ value, duration = 1300 }) {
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

// A card that tilts toward the mouse and shows a light spot (mouse devices only)
function TiltCard({ children, className = '', max = 7 }) {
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
        <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`wl-tilt wl-spot ${className}`}>
            {children}
        </div>
    );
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

function SectionHeading({ icon: Icon, color, title, subtitle, right }) {
    return (
        <Reveal className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl" style={{ backgroundColor: color, color: INK }}>
                    <Icon size={16} />
                </span>
                <div>
                    <h2 className="text-lg font-extrabold text-gray-900">{title}</h2>
                    {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
                </div>
            </div>
            {right}
        </Reveal>
    );
}

// A spinning coin
function Coin({ size }) {
    return (
        <span
            aria-hidden="true"
            className="flex items-center justify-center rounded-full border-2 font-black shadow-md"
            style={{
                width: size,
                height: size,
                fontSize: size * 0.5,
                color: '#8a5a00',
                borderColor: '#f5c542',
                backgroundImage: 'radial-gradient(circle at 30% 30%, #fff3b0, #f5c542 70%, #e0a800)',
            }}
        >
            C
        </span>
    );
}

// The glossy credit card with the total balance
function CreditCard({ wallet, name }) {
    return (
        <TiltCard className="rounded-[2rem]" max={9}>
            <div
                className="wl-grad wl-sheen relative aspect-[1.586/1] w-full overflow-hidden rounded-[2rem] p-6 shadow-xl md:p-7"
                style={{ backgroundImage: `linear-gradient(135deg, ${PALETTE.lavender}, ${PALETTE.pink} 40%, ${PALETTE.sky} 75%, ${PALETTE.mint})`, color: INK }}
            >
                <span aria-hidden="true" className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/30" />
                <span aria-hidden="true" className="absolute -bottom-16 -left-8 h-48 w-48 rounded-full bg-white/25" />

                <div className="relative flex h-full flex-col justify-between">
                    <div className="flex items-start justify-between">
                        <p className="text-sm font-black tracking-tight">LEARN&amp;SHARE</p>
                        {/* The "chip" */}
                        <span aria-hidden="true" className="grid h-9 w-12 grid-cols-3 grid-rows-3 gap-px overflow-hidden rounded-lg bg-amber-300/80 p-1">
                            {Array.from({ length: 9 }, (_, i) => <span key={i} className="rounded-[2px] bg-amber-100/70" />)}
                        </span>
                    </div>

                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-70">Total credits</p>
                        <p className="mt-1 flex items-end gap-2 text-5xl font-black leading-none md:text-6xl">
                            <CountUp value={wallet?.balance ?? 0} /> <FaCoins className="mb-1.5 text-amber-500" size={26} />
                        </p>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Card holder</p>
                            <p className="truncate text-sm font-extrabold uppercase tracking-wide">{name || 'Student'}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Available</p>
                            <p className="text-lg font-black">{wallet?.available ?? 0}</p>
                        </div>
                    </div>
                </div>
            </div>
        </TiltCard>
    );
}

// The ring: available vs reserved
function DonutRing({ available, reserved }) {
    const [ref, inView] = useInView();
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const total = Math.max(available, 0) + Math.max(reserved, 0);
    const availLen = total > 0 ? (Math.max(available, 0) / total) * circumference : 0;
    const reservedLen = total > 0 ? (Math.max(reserved, 0) / total) * circumference : 0;
    const draw = (length) => `${inView ? length : 0} ${circumference}`;

    return (
        <div ref={ref} className="relative mx-auto h-48 w-48">
            <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" role="img" aria-label={`${available} credits available and ${reserved} reserved`}>
                <circle cx="90" cy="90" r={radius} fill="none" stroke="#eef0f4" strokeWidth="18" />
                <circle cx="90" cy="90" r={radius} fill="none" stroke={PALETTE.mint} strokeWidth="18" strokeDasharray={draw(availLen)} strokeDashoffset="0" style={{ transition: 'stroke-dasharray 1.4s cubic-bezier(0.22, 1, 0.36, 1)' }} />
                <circle cx="90" cy="90" r={radius} fill="none" stroke={PALETTE.pink} strokeWidth="18" strokeDasharray={draw(reservedLen)} strokeDashoffset={-availLen} style={{ transition: 'stroke-dasharray 1.4s cubic-bezier(0.22, 1, 0.36, 1) 0.25s' }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-4xl font-black text-gray-900"><CountUp value={Math.max(available, 0)} /></p>
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">available</p>
            </div>
        </div>
    );
}

// One number card
function StatCard({ icon: Icon, label, value, hint, color, delay }) {
    return (
        <Reveal delay={delay} variant="up" className="h-full">
            <div className="wl-lift h-full rounded-3xl p-5" style={{ backgroundImage: `linear-gradient(135deg, ${color}, ${color}aa)`, color: INK }}>
                <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wide opacity-70">{label}</p>
                    <span className="wl-icon flex h-9 w-9 items-center justify-center rounded-xl bg-white/60"><Icon size={14} /></span>
                </div>
                <p className="mt-3 text-4xl font-black leading-none"><CountUp value={value} /></p>
                <p className="mt-1.5 text-xs font-medium opacity-70">{hint}</p>
            </div>
        </Reveal>
    );
}

// 6-month bar chart: credits IN and OUT
function FlowChart({ months }) {
    const [ref, inView] = useInView();
    const list = Array.isArray(months) ? months : [];
    const max = Math.max(1, ...list.map((m) => Math.max(m?.earned ?? 0, m?.spent ?? 0)));
    const totalIn = list.reduce((t, m) => t + (m?.earned ?? 0), 0);
    const totalOut = list.reduce((t, m) => t + (m?.spent ?? 0), 0);

    const bar = (value, colors, delay) => (
        <div className="relative flex h-full w-5 flex-col justify-end md:w-7">
            {value > 0 && <span className="mb-1 text-center text-[10px] font-extrabold text-gray-600 opacity-0 transition group-hover:opacity-100">{value}</span>}
            <div
                className="w-full rounded-t-xl"
                style={{
                    height: inView ? `${Math.max((value / max) * 100, value > 0 ? 6 : 1)}%` : '0%',
                    backgroundImage: `linear-gradient(180deg, ${colors[0]}, ${colors[1]})`,
                    transition: `height 1s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
                    opacity: value > 0 ? 1 : 0.35,
                }}
            />
        </div>
    );

    return (
        <div ref={ref}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
                <div className="flex items-center gap-4 text-gray-600">
                    <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: PALETTE.mint }} /> Credits in</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: PALETTE.pink }} /> Credits out</span>
                </div>
                <span className="rounded-full px-3 py-1" style={{ backgroundColor: totalIn - totalOut >= 0 ? PALETTE.mint : PALETTE.pink, color: INK }}>
                    Net {signed(totalIn - totalOut)} in 6 months
                </span>
            </div>

            <div className="relative h-52">
                {/* faint guide lines */}
                {[0, 1, 2, 3].map((i) => <span key={i} aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-gray-100" style={{ top: `${i * 33.3}%` }} />)}
                <div className="relative flex h-full items-end justify-between gap-2 pb-6">
                    {list.map((m, i) => (
                        <div key={m?.key ?? i} className="group relative flex h-full flex-1 flex-col items-center justify-end" title={`${m?.label}: +${m?.earned ?? 0} in, −${m?.spent ?? 0} out`}>
                            <div className="flex h-full items-end gap-1 transition duration-300 group-hover:-translate-y-1 group-hover:scale-[1.04]">
                                {bar(m?.earned ?? 0, [PALETTE.mint, PALETTE.lavender], i * 90)}
                                {bar(m?.spent ?? 0, [PALETTE.pink, PALETTE.sky], i * 90 + 120)}
                            </div>
                            <span className="absolute -bottom-0 text-[11px] font-bold text-gray-400 transition group-hover:text-gray-900">{m?.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------
// E) WalletApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class WalletApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async getWallet() {
        const res = await this.http.get(`/wallet/${this.email}`);
        return res?.data ?? null;
    }

    // Uses the credit-request route you already have from the profile page
    async requestCredits(payload) {
        const res = await this.http.post('/credit-requests', { ...payload, email: decodeURIComponent(this.email) });
        return res?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// F) WalletView — the class component that draws the page
// ---------------------------------------------------------------------
class WalletView extends Component {
    constructor(props) {
        super(props);

        this.api = new WalletApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;

        this.state = {
            wallet: null,
            loading: true,
            loadError: '',

            filter: 'all',
            visibleTx: TX_STEP,

            reqAmount: '10',
            reqReason: '',
            requesting: false,
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        this.loadWallet(false);
        this.pollTimer = setInterval(() => this.loadWallet(true), POLL_MS);
        document.addEventListener('visibilitychange', this.onVisible);
    }

    // If the login finishes AFTER this page opened, start loading when the email arrives
    componentDidUpdate(prevProps) {
        if (this.props?.email && prevProps?.email !== this.props.email) {
            this.api = new WalletApi(this.props.axiosSecure, this.props.email);
            this.loadWallet(false);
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

    // Refresh when the student comes back to this browser tab
    onVisible = () => {
        if (!document.hidden) this.loadWallet(true);
    };

    // ---------- loading ----------
    // silent = true when the page refreshes by itself
    loadWallet = async (silent) => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }
        if (silent && typeof document !== 'undefined' && document.hidden) return;

        if (!silent) this.safeSetState({ loading: true, loadError: '' });
        try {
            const wallet = await this.api.getWallet();
            this.safeSetState({ wallet, loading: false, loadError: '' });
        } catch (error) {
            if (!silent) this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    // ---------- request credits ----------
    submitRequest = async () => {
        const amount = Number(this.state.reqAmount);
        if (!Number.isInteger(amount) || amount < 1 || amount > MAX_CREDIT_REQUEST) {
            showToast('warning', `Enter a whole number from 1 to ${MAX_CREDIT_REQUEST}`);
            return;
        }

        this.setState({ requesting: true });
        try {
            await this.api.requestCredits({ amount, reason: (this.state.reqReason ?? '').trim() });
            showToast('success', 'Credit request sent to the admin');
            this.safeSetState({ requesting: false, reqReason: '' });
            this.loadWallet(true);
        } catch (error) {
            this.safeSetState({ requesting: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero: credit card + ring ----
    renderHero() {
        const { wallet } = this.state;
        const reserved = wallet?.reserved ?? 0;

        return (
            <section className={`relative overflow-hidden ${CARD} p-6 md:p-8`}>
                {/* drifting colour blobs */}
                <span aria-hidden="true" className="wl-blob pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.sky }} />
                <span aria-hidden="true" className="wl-blob pointer-events-none absolute -bottom-20 right-1/4 h-56 w-56 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.pink, '--dur': '22s' }} />
                <span aria-hidden="true" className="wl-blob pointer-events-none absolute -right-14 -top-10 h-48 w-48 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.mint, '--dur': '26s' }} />

                {/* floating, spinning coins */}
                {COIN_SPOTS.map((spot, i) => (
                    <span key={i} className="wl-coin pointer-events-none absolute hidden md:block" style={{ ...spot.style, '--dur': spot.dur, '--delay': spot.delay }}>
                        <Coin size={spot.size} />
                    </span>
                ))}

                <div className="relative">
                    <Reveal>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gray-600 backdrop-blur">
                            <FaCoins className="text-amber-500" size={11} /> Credit vault
                        </p>
                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">My Wallet</h1>
                        <p className="mt-2 max-w-xl text-sm text-gray-600">{getInsight(wallet)}</p>
                    </Reveal>

                    <div className="mt-7 grid items-center gap-8 lg:grid-cols-5">
                        <Reveal variant="left" className="lg:col-span-3">
                            <CreditCard wallet={wallet} name={wallet?.name ?? this.props?.name} />
                        </Reveal>

                        <Reveal variant="right" delay={120} className="lg:col-span-2">
                            <div className="rounded-3xl border border-white/70 bg-white/80 p-5 backdrop-blur">
                                <DonutRing available={wallet?.available ?? 0} reserved={reserved} />
                                <ul className="mt-4 space-y-2 text-sm">
                                    <li className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-2 font-semibold text-gray-700"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: PALETTE.mint }} /> Available</span>
                                        <span className="font-extrabold text-gray-900">{wallet?.available ?? 0}</span>
                                    </li>
                                    <li className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-2 font-semibold text-gray-700">
                                            <span className={`h-3 w-3 rounded-full ${reserved > 0 ? 'wl-pulse' : ''}`} style={{ backgroundColor: PALETTE.pink }} /> Reserved
                                        </span>
                                        <span className="font-extrabold text-gray-900">{reserved}</span>
                                    </li>
                                    {(wallet?.pendingEarnings ?? 0) > 0 && (
                                        <li className="flex items-center justify-between rounded-xl px-3 py-2" style={{ backgroundColor: `${PALETTE.lavender}88` }}>
                                            <span className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: INK }}><FaHourglassHalf size={11} /> On the way to you</span>
                                            <span className="font-extrabold" style={{ color: INK }}>+{wallet.pendingEarnings}</span>
                                        </li>
                                    )}
                                </ul>
                                <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-gray-400">
                                    <FaLock size={9} className="mt-0.5 shrink-0" /> Reserved credits are held for your open session requests and paid when the teacher completes the session.
                                </p>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>
        );
    }

    // ---- 4 numbers ----
    renderStats() {
        const t = this.state.wallet?.totals ?? {};
        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon={FaLightbulb} label="Earned" value={t.earned ?? 0} hint={`${t.sessionsTaught ?? 0} sessions taught`} color={PALETTE.mint} delay={0} />
                <StatCard icon={FaBookOpen} label="Spent" value={t.spent ?? 0} hint={`${t.sessionsLearned ?? 0} sessions learned`} color={PALETTE.pink} delay={90} />
                <StatCard icon={FaGift} label="Received" value={t.received ?? 0} hint="credits from the admin" color={PALETTE.lavender} delay={180} />
                <StatCard icon={FaCoins} label="Welcome" value={t.welcome ?? 0} hint="credits you started with" color={PALETTE.sky} delay={270} />
            </div>
        );
    }

    // ---- Chart + how credits work ----
    renderFlowAndRules() {
        const { wallet } = this.state;
        const rules = wallet?.rules ?? { cost: 5, reward: 10 };

        return (
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <Reveal variant="left">
                        <section className={`${CARD} p-5 md:p-6`}>
                            <SectionHeading icon={FaChartBar} color={PALETTE.sky} title="Your last 6 months" subtitle="Credits coming in and going out" />
                            <FlowChart months={wallet?.months} />
                        </section>
                    </Reveal>
                </div>

                <Reveal variant="right" delay={100}>
                    <section className={`${CARD} h-full p-5 md:p-6`}>
                        <SectionHeading icon={FaInfoCircle} color={PALETTE.pink} title="How credits work" />
                        <ul className="space-y-3">
                            {[
                                { icon: FaGift, color: PALETTE.sky, title: 'Join and start', text: 'New students begin with welcome credits.' },
                                { icon: FaLightbulb, color: PALETTE.mint, title: `Teach: +${rules.reward}`, text: 'You earn credits when you complete a session as the teacher.' },
                                { icon: FaBookOpen, color: PALETTE.pink, title: `Learn: −${rules.cost}`, text: 'Paid after the session is completed. It is reserved when you ask.' },
                            ].map((row) => {
                                const Icon = row.icon;
                                return (
                                    <li key={row.title} className="wl-slide flex items-start gap-3 rounded-2xl border border-gray-100 p-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: row.color, color: INK }}><Icon size={14} /></span>
                                        <span>
                                            <span className="block text-sm font-bold text-gray-900">{row.title}</span>
                                            <span className="block text-xs text-gray-500">{row.text}</span>
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                </Reveal>
            </div>
        );
    }

    // ---- Coming up: sessions that will move credits ----
    renderUpcoming() {
        const upcoming = this.state.wallet?.upcoming ?? [];
        if (upcoming.length === 0) return null;

        return (
            <section>
                <SectionHeading icon={FaRegCalendarAlt} color={PALETTE.lavender} title="Coming up" subtitle="Sessions that will add or use credits"
                    right={<button type="button" onClick={() => this.props?.navigate?.('/dashboard/mySessions')} className="btn btn-xs btn-ghost">Open My Sessions <FaChevronRight size={9} /></button>} />
                <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
                    {upcoming.map((u, i) => {
                        const gain = (u?.amount ?? 0) > 0;
                        return (
                            <Reveal key={u?.id ?? i} delay={i * 80} variant="up" className="snap-start">
                                <article className="wl-lift relative w-64 shrink-0 overflow-hidden rounded-3xl border border-gray-100 bg-white p-4 shadow-sm">
                                    {/* ticket notches */}
                                    <span aria-hidden="true" className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#f6f7f9]" />
                                    <span aria-hidden="true" className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#f6f7f9]" />

                                    <div className="flex items-center justify-between">
                                        <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: u?.status === 'accepted' ? PALETTE.mint : PALETTE.sky, color: INK }}>
                                            {u?.status === 'accepted' ? 'Accepted' : 'Waiting'}
                                        </span>
                                        <span className="text-xl font-black" style={{ color: gain ? '#2f9e5b' : '#c0589d' }}>{signed(u?.amount ?? 0)}</span>
                                    </div>
                                    <p className="mt-3 truncate text-base font-extrabold text-gray-900">{u?.topic}</p>
                                    <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                                        <Avatar gender={u?.otherGender} name={u?.otherName} size={20} />
                                        {u?.role === 'teacher' ? 'You teach' : 'You learn from'} {u?.otherName}
                                    </p>
                                    <p className="mt-3 flex items-center gap-1.5 border-t border-dashed border-gray-200 pt-3 text-xs font-semibold text-gray-600">
                                        <FaRegClock size={11} /> {formatWhen(u?.date, u?.startTime)}
                                    </p>
                                </article>
                            </Reveal>
                        );
                    })}
                </div>
            </section>
        );
    }

    // ---- Timeline of every credit movement ----
    renderTimeline() {
        const { wallet, filter, visibleTx } = this.state;
        const all = wallet?.transactions ?? [];
        const active = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
        const list = all.filter(active.test);
        const shown = list.slice(0, visibleTx);

        // Group by month: [["November 2026", [tx, tx]], ...]
        const groups = [];
        shown.forEach((tx) => {
            const label = formatMonth(tx?.date);
            const last = groups[groups.length - 1];
            if (last && last[0] === label) last[1].push(tx);
            else groups.push([label, [tx]]);
        });

        let rowIndex = 0;
        return (
            <section>
                <SectionHeading icon={FaHistory} color={PALETTE.mint} title="Credit timeline" subtitle="Every credit that came in or went out" />

                <Reveal className="mb-5">
                    <div className="flex flex-wrap gap-2">
                        {FILTERS.map((f) => {
                            const selected = filter === f.key;
                            return (
                                <button key={f.key} type="button" onClick={() => this.setState({ filter: f.key, visibleTx: TX_STEP })} aria-pressed={selected} className="rounded-full border-2 px-4 py-1.5 text-xs font-bold transition duration-300 hover:-translate-y-0.5 hover:shadow-md" style={{ backgroundColor: selected ? PALETTE.lavender : 'white', borderColor: selected ? ACCENT : '#eef0f4', color: INK }}>
                                    {f.label} <span className="opacity-60">· {all.filter(f.test).length}</span>
                                </button>
                            );
                        })}
                    </div>
                </Reveal>

                {list.length === 0 ? (
                    <Reveal variant="scale">
                        <div className={`${CARD} px-6 py-12 text-center`}>
                            <span className="wl-coin mx-auto mb-3 inline-block"><Coin size={44} /></span>
                            <p className="text-sm font-semibold text-gray-700">No credit movements here yet</p>
                            <p className="mt-1 text-xs text-gray-400">Complete a session to see credits appear.</p>
                        </div>
                    </Reveal>
                ) : (
                    <div className="relative">
                        {/* the line that connects the dots */}
                        <span aria-hidden="true" className="absolute bottom-2 left-[19px] top-2 w-0.5 rounded-full" style={{ backgroundImage: `linear-gradient(180deg, ${PALETTE.lavender}, ${PALETTE.pink}, ${PALETTE.sky})` }} />
                        {groups.map(([label, items]) => (
                            <div key={label} className="mb-6 last:mb-0">
                                <Reveal variant="left">
                                    <p className="relative mb-3 ml-12 inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-gray-500">{label}</p>
                                </Reveal>
                                <ul className="space-y-3">
                                    {items.map((tx) => {
                                        const meta = TX_META?.[tx?.type] ?? TX_META.earned;
                                        const Icon = meta.icon;
                                        const gain = (tx?.amount ?? 0) > 0;
                                        const i = rowIndex++;
                                        return (
                                            <li key={tx?.id ?? i} className="relative pl-12">
                                                <span className="absolute left-0 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-[#f6f7f9]" style={{ backgroundColor: meta.color, color: INK }}>
                                                    <Icon size={14} />
                                                </span>
                                                <Reveal variant={i % 2 === 0 ? 'left' : 'right'} delay={(i % 4) * 60}>
                                                    <div className="wl-slide flex items-center justify-between gap-3 rounded-3xl border border-gray-100 bg-white p-4 shadow-sm">
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-bold text-gray-900">{tx?.title}</p>
                                                            <p className="truncate text-xs text-gray-500">{tx?.description}</p>
                                                            <p className="mt-1 text-[11px] text-gray-400">{formatDay(tx?.date)} · {timeAgo(tx?.date)}</p>
                                                        </div>
                                                        <div className="shrink-0 text-right">
                                                            <p className="text-xl font-black" style={{ color: gain ? '#2f9e5b' : '#c0589d' }}>{signed(tx?.amount ?? 0)}</p>
                                                            <p className="text-[11px] font-semibold text-gray-400">balance {tx?.balanceAfter}</p>
                                                        </div>
                                                    </div>
                                                </Reveal>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}

                {list.length > shown.length && (
                    <Reveal className="mt-6 text-center">
                        <button type="button" onClick={() => this.setState((p) => ({ visibleTx: p.visibleTx + TX_STEP }))} className="btn border-0 text-gray-800 hover:-translate-y-0.5" style={{ backgroundColor: PALETTE.sky }}>
                            Show {Math.min(TX_STEP, list.length - shown.length)} more
                        </button>
                    </Reveal>
                )}
            </section>
        );
    }

    // ---- Request credits ----
    renderRequests() {
        const { wallet, reqAmount, reqReason, requesting } = this.state;
        const requests = wallet?.requests ?? [];
        const hasPending = requests.some((r) => r?.status === 'pending');

        return (
            <section>
                <SectionHeading icon={FaPaperPlane} color={PALETTE.sky} title="Need more credits?" subtitle="Ask the admin. One request at a time." />
                <div className="grid gap-6 lg:grid-cols-2">
                    <Reveal variant="left">
                        <div className={`${CARD} h-full p-5 md:p-6`}>
                            <p className="mb-2 text-sm font-bold text-gray-900">How many credits?</p>
                            <div className="mb-3 flex flex-wrap gap-2">
                                {QUICK_AMOUNTS.map((amount) => {
                                    const selected = String(amount) === String(reqAmount);
                                    return (
                                        <button key={amount} type="button" disabled={hasPending} onClick={() => this.setState({ reqAmount: String(amount) })} className="rounded-full border-2 px-4 py-1.5 text-sm font-extrabold transition duration-300 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50" style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? PALETTE.lavender : 'white', color: INK }}>
                                            +{amount}
                                        </button>
                                    );
                                })}
                            </div>
                            <input type="number" min="1" max={MAX_CREDIT_REQUEST} value={reqAmount} onChange={(e) => this.setState({ reqAmount: e.target.value })} disabled={hasPending} placeholder="Amount" className={INPUT} />
                            <textarea rows={3} maxLength={200} value={reqReason} onChange={(e) => this.setState({ reqReason: e.target.value })} disabled={hasPending} placeholder="Reason (optional)" className={`${TEXTAREA} mt-3`} />
                            <button type="button" onClick={this.submitRequest} disabled={hasPending || requesting} className="btn btn-sm mt-4 w-full border-0 bg-blue-600 text-white transition hover:-translate-y-0.5 hover:bg-blue-700">
                                {requesting ? <span className="loading loading-spinner loading-xs" /> : <FaPaperPlane size={12} />} Request credits
                            </button>
                            {hasPending && <p className="mt-2 text-xs font-medium text-amber-600">You already have a pending request. Please wait for the admin.</p>}
                        </div>
                    </Reveal>

                    <Reveal variant="right" delay={100}>
                        <div className={`${CARD} h-full p-5 md:p-6`}>
                            <p className="mb-3 text-sm font-bold text-gray-900">My requests</p>
                            {requests.length === 0 ? (
                                <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">No credit requests yet.</p>
                            ) : (
                                <ul className="space-y-2.5">
                                    {requests.map((r, i) => {
                                        const meta = REQUEST_META?.[r?.status] ?? REQUEST_META.pending;
                                        const Icon = meta.icon;
                                        return (
                                            <li key={r?.id ?? i} className="wl-slide flex items-center justify-between gap-3 rounded-2xl border border-gray-100 px-4 py-3">
                                                <div className="min-w-0">
                                                    <p className="text-sm font-extrabold text-gray-900">+{r?.amount} credits</p>
                                                    <p className="truncate text-xs text-gray-400">{r?.reason || 'No reason given'} · {formatDay(r?.createdAt)}</p>
                                                </div>
                                                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: meta.color, color: INK }}>
                                                    <Icon size={10} /> {meta.label}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </Reveal>
                </div>
            </section>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        // 1) First load in progress
        if (loading) return <Loading message="Opening your wallet..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not open your wallet</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={() => this.loadWallet(false)} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">Try again</button>
                </div>
            );
        }

        // 3) Normal page
        return (
            <div className="mx-auto max-w-6xl space-y-8">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderStats()}
                {this.renderFlowAndRules()}
                {this.renderUpcoming()}
                {this.renderTimeline()}
                {this.renderRequests()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function Wallet() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};
    const navigate = useNavigate();

    return (
        <WalletView
            axiosSecure={axiosSecure}
            navigate={navigate}
            email={(user?.email ?? '').trim().toLowerCase()}
            name={user?.displayName ?? ''}
        />
    );
}