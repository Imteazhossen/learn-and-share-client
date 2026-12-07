// src/Pages/DashBoard/Admin/AdminOverview.jsx
// =====================================================================
//  LEARN&SHARE — ADMIN OVERVIEW PAGE  (class-based component)
// =====================================================================
//  The admin's home screen. It shows:
//    1. A greeting, a one-line summary and quick links
//    2. 4 key numbers: students, sessions, platform rating, credits
//    3. "Needs your attention" (credit requests, stuck sessions, low ratings...)
//    4. GRAPHS: growth per month, credits granted vs earned, sessions by status,
//       "when students meet" heatmap, supply and demand of skills
//    5. UPCOMING SESSIONS on the whole platform
//    6. RATINGS & REVIEWS of the platform
//    7. TOP teachers and learners, latest activity
//    8. MY SKILLS: what the admin teaches and wants to learn
//
//  Same look as UserOverview: time-of-day hero, pastel palette, hand drawn
//  SVG charts that draw themselves on scroll, count-up numbers, scroll reveal.
//  People who turned on "reduce motion" on their device get a calm page.
//
//  File map:
//    A) Imports + settings       E) OverviewApi (server calls only)
//    B) Helper functions         F) AdminOverviewView (the class component)
//    C) Page CSS (animations)    G) AdminOverview (export, hands hooks to the class)
//    D) Small pieces and charts
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
    FaUsers, FaCalendarCheck, FaStar, FaCoins, FaChevronRight, FaSun, FaMoon, FaCloudSun,
    FaExclamationTriangle, FaChartLine, FaLightbulb, FaBookOpen, FaQuoteLeft, FaUserPlus,
    FaCheckCircle, FaRegClock, FaVideo, FaMapMarkerAlt, FaTrophy, FaHistory, FaArrowRight,
    FaFire, FaBell,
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
const CHIP_COLORS = [PALETTE.lavender, PALETTE.pink, PALETTE.sky, PALETTE.mint];
const GOLD_SOFT = '#FFE08A';
const INK = '#1f2547';
const ACCENT = '#6c72e8';
const LINE_A = '#8f95f2';
const LINE_B = '#d58ad3';
const LINE_C = '#4fb2e8';
const GOLD = '#f5b301';

const AVATARS = { male: boyImg, female: girlImg };
const POLL_MS = 60000;

const DAY_INFO = {
    sat: 'Sat', sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri',
};

const DAY_PARTS = {
    morning: { greeting: 'Good morning', icon: FaSun, colors: [PALETTE.sky, PALETTE.mint, PALETTE.lavender] },
    afternoon: { greeting: 'Good afternoon', icon: FaCloudSun, colors: [PALETTE.lavender, PALETTE.sky, PALETTE.mint] },
    evening: { greeting: 'Good evening', icon: FaCloudSun, colors: [PALETTE.pink, PALETTE.lavender, PALETTE.sky] },
    night: { greeting: 'Hello, night owl', icon: FaMoon, colors: [PALETTE.lavender, PALETTE.sky, PALETTE.pink] },
};

const PIPELINE = [
    { key: 'pending', label: 'Pending', color: GOLD_SOFT },
    { key: 'accepted', label: 'Accepted', color: PALETTE.sky },
    { key: 'completed', label: 'Completed', color: PALETTE.mint },
    { key: 'rejected', label: 'Declined', color: PALETTE.pink },
    { key: 'cancelled', label: 'Cancelled', color: '#d1d5db' },
];

const LEVEL_STYLE = {
    high: { color: PALETTE.pink, label: 'Urgent' },
    medium: { color: GOLD_SOFT, label: 'Soon' },
    info: { color: PALETTE.sky, label: 'Info' },
};

const ACTIVITY_ICON = {
    student_joined: { icon: FaUserPlus, color: PALETTE.sky },
    session_completed: { icon: FaCheckCircle, color: PALETTE.mint },
    credit_decision: { icon: FaCoins, color: GOLD_SOFT },
    review: { icon: FaStar, color: PALETTE.pink },
};

const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';
const PRIMARY_BTN = 'btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700';

// ---------------------------------------------------------------------
// B) HELPERS
// ---------------------------------------------------------------------
const prefersReducedMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const getErrorMessage = (error) =>
    error?.response?.data?.message ?? error?.message ?? 'Something went wrong. Please try again.';

const pad = (n) => String(n).padStart(2, '0');

const getDayPart = () => {
    const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Dhaka' })) % 24;
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
};

const format12 = (time) => {
    const [hh, mm] = String(time ?? '').split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return '--';
    return `${hh % 12 === 0 ? 12 : hh % 12}:${pad(mm)} ${hh >= 12 ? 'PM' : 'AM'}`;
};

const formatRange = (start, minutes) => {
    const [hh, mm] = String(start ?? '').split(':').map(Number);
    if (Number.isNaN(hh)) return '--';
    const end = hh * 60 + mm + (minutes ?? 60);
    return `${format12(start)} – ${format12(`${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)}`)}`;
};

const formatDay = (date) => {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    if (!y || !m || !d) return '-';
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
};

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

const smoothPath = (points) =>
    points
        .map((p, i) => {
            if (i === 0) return `M${p.x},${p.y}`;
            const prev = points[i - 1];
            const mid = (prev.x + p.x) / 2;
            return `C${mid},${prev.y} ${mid},${p.y} ${p.x},${p.y}`;
        })
        .join(' ');

const getSummary = (data) => {
    const k = data?.kpis;
    if (!k) return '';
    const items = data?.attention?.length ?? 0;
    const base = `${k.students.total} students, ${k.sessions.today} ${k.sessions.today === 1 ? 'session' : 'sessions'} today.`;
    return items > 0 ? `${base} ${items} ${items === 1 ? 'thing needs' : 'things need'} your attention.` : `${base} Everything looks calm.`;
};

// ---------------------------------------------------------------------
// C) PAGE CSS
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes ao-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(28px, -22px) scale(1.1); } }
  @keyframes ao-orb { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-14px) rotate(8deg); } }
  @keyframes ao-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes ao-twinkle { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.18); opacity: 0.8; } }
  @keyframes ao-ping { 0% { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0.5); } 100% { box-shadow: 0 0 0 10px rgba(108, 114, 232, 0); } }
  .ao-blob { animation: ao-blob var(--dur, 18s) ease-in-out infinite; }
  .ao-orb { animation: ao-orb 7s ease-in-out infinite; }
  .ao-grad { background-size: 220% 220%; animation: ao-grad 14s ease infinite; }
  .ao-twinkle { animation: ao-twinkle 2.6s ease-in-out infinite; transform-origin: center; }
  .ao-ping { animation: ao-ping 1.8s ease-out infinite; }
  .ao-reveal { opacity: 0; transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms); }
  .ao-up { transform: translateY(32px) scale(0.98); }
  .ao-left { transform: translateX(-44px); }
  .ao-right { transform: translateX(44px); }
  .ao-reveal.is-in { opacity: 1; transform: none; }
  .ao-tilt { transition: transform 0.25s ease, box-shadow 0.3s ease; transform-style: preserve-3d; will-change: transform; }
  .ao-tilt:hover { box-shadow: 0 22px 44px -22px rgba(31, 37, 71, 0.38); }
  .ao-spot { position: relative; }
  .ao-spot::before { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1; background: radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.5), transparent 60%); opacity: 0; transition: opacity 0.3s ease; }
  .ao-spot:hover::before { opacity: 1; }
  .ao-slide { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .ao-slide:hover { transform: translateX(6px); box-shadow: 0 12px 26px -18px rgba(31, 37, 71, 0.45); }
  @media (prefers-reduced-motion: reduce) {
    .ao-blob, .ao-orb, .ao-grad, .ao-twinkle, .ao-ping { animation: none !important; }
    .ao-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .ao-tilt, .ao-slide { transition: none; }
  }
`;

// ---------------------------------------------------------------------
// D) SMALL PIECES AND CHARTS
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
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);
    return [ref, inView];
}

function Reveal({ children, delay = 0, variant = 'up', className = '' }) {
    const [ref, inView] = useInView();
    return <div ref={ref} className={`ao-reveal ao-${variant} ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>{children}</div>;
}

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
        const start = performance.now();
        const tick = (now) => {
            const p = Math.min((now - start) / duration, 1);
            setShown(target * (1 - Math.pow(1 - p, 3)));
            if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, value, duration]);
    return <span ref={ref}>{shown.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>;
}

function TiltCard({ children, className = '', max = 6 }) {
    const ref = useRef(null);
    const canTilt = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: fine)')?.matches) && !prefersReducedMotion();
    const onMove = (event) => {
        const node = ref.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        node.style.setProperty('--mx', `${x * 100}%`);
        node.style.setProperty('--my', `${y * 100}%`);
        if (canTilt()) node.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-3px)`;
    };
    const onLeave = () => { if (ref.current) ref.current.style.transform = ''; };
    return <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`ao-tilt ao-spot ${className}`}>{children}</div>;
}

function Avatar({ gender, name, size = 40, className = '' }) {
    const src = AVATARS?.[gender];
    const style = { width: size, height: size };
    return src ? (
        <img src={src} alt={name ?? 'Student'} style={style} className={`shrink-0 rounded-full object-cover ${className}`} />
    ) : (
        <span style={{ ...style, backgroundColor: PALETTE.lavender, color: INK, fontSize: size * 0.4 }} className={`flex shrink-0 items-center justify-center rounded-full font-bold ${className}`}>
            {name?.trim()?.charAt(0)?.toUpperCase() || 'A'}
        </span>
    );
}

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

function Legend({ items }) {
    return (
        <div className="mb-2 flex flex-wrap items-center gap-4 text-xs font-bold text-gray-600">
            {items.map((i) => <span key={i.label} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: i.color }} /> {i.label}</span>)}
        </div>
    );
}

function Stars({ value = 0, size = 16 }) {
    const pct = Math.max(0, Math.min(100, (value / 5) * 100));
    const row = (color, twinkle) => (
        <span className="flex w-max gap-0.5">{[1, 2, 3, 4, 5].map((i) => <FaStar key={i} size={size} style={{ color }} className={twinkle ? 'ao-twinkle' : ''} />)}</span>
    );
    return (
        <span className="relative inline-block" role="img" aria-label={`${value} out of 5 stars`}>
            {row('#e5e7eb', false)}
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>{row(GOLD, true)}</span>
        </span>
    );
}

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

// Three smooth lines per month: new students, requested sessions, completed sessions
function GrowthChart({ months }) {
    const [ref, inView] = useInView();
    const list = Array.isArray(months) ? months : [];
    const W = 560, H = 230, L = 30, R = 14, T = 18, B = 34;
    const series = [
        { key: 'newStudents', label: 'New students', stroke: LINE_A, fill: PALETTE.lavender },
        { key: 'requested', label: 'Sessions requested', stroke: LINE_B, fill: PALETTE.pink },
        { key: 'completed', label: 'Sessions completed', stroke: LINE_C, fill: PALETTE.sky },
    ];
    const maxValue = Math.max(2, ...list.flatMap((m) => series.map((s) => m?.[s.key] ?? 0)));
    const xs = (i) => L + (list.length > 1 ? (i / (list.length - 1)) * (W - L - R) : 0);
    const ys = (v) => T + (1 - v / maxValue) * (H - T - B);
    const empty = list.every((m) => series.every((s) => (m?.[s.key] ?? 0) === 0));

    const drawn = series.map((s) => {
        const points = list.map((m, i) => ({ x: xs(i), y: ys(m?.[s.key] ?? 0), value: m?.[s.key] ?? 0, label: m?.label }));
        const line = smoothPath(points);
        const last = points[points.length - 1];
        const first = points[0];
        return { ...s, points, line, area: points.length ? `${line} L${last.x},${H - B} L${first.x},${H - B} Z` : '' };
    });

    return (
        <div ref={ref}>
            <Legend items={series.map((s) => ({ label: s.label, color: s.stroke }))} />
            <div className="relative">
                <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="New students and sessions per month">
                    <defs>
                        {drawn.map((s) => (
                            <linearGradient key={s.key} id={`ao-area-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={s.fill} stopOpacity="0.9" />
                                <stop offset="100%" stopColor={s.fill} stopOpacity="0" />
                            </linearGradient>
                        ))}
                    </defs>
                    {[0, 1, 2, 3].map((i) => {
                        const y = ys((maxValue / 3) * i);
                        return (
                            <g key={i}>
                                <line x1={L} x2={W - R} y1={y} y2={y} stroke="#eef0f4" strokeDasharray="4 5" />
                                <text x={L - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#9ca3af">{Math.round((maxValue / 3) * i)}</text>
                            </g>
                        );
                    })}
                    {list.map((m, i) => <text key={m?.key ?? i} x={xs(i)} y={H - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#6b7280">{m?.label}</text>)}
                    {drawn.map((s) => (
                        <g key={s.key}>
                            <path d={s.area} fill={`url(#ao-area-${s.key})`} style={{ opacity: inView ? 0.4 : 0, transition: 'opacity 1.4s ease 0.5s' }} />
                            <path d={s.line} fill="none" stroke={s.stroke} strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={inView ? 0 : 1} style={{ transition: 'stroke-dashoffset 1.8s cubic-bezier(0.22, 1, 0.36, 1)' }} />
                            {s.points.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r={inView ? 4.5 : 0} fill="#fff" stroke={s.stroke} strokeWidth="2.5" style={{ transition: `r 0.4s ease ${0.9 + i * 0.12}s` }}>
                                    <title>{`${p.label}: ${p.value} ${s.label.toLowerCase()}`}</title>
                                </circle>
                            ))}
                        </g>
                    ))}
                </svg>
                {empty && <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm font-semibold text-gray-400">The trend appears as students join and sessions finish</p>}
            </div>
        </div>
    );
}

// Credits given by the admin vs credits earned by teaching, for each week
function CreditBars({ weeks }) {
    const [ref, inView] = useInView();
    const list = Array.isArray(weeks) ? weeks : [];
    const max = Math.max(5, ...list.flatMap((w) => [w?.granted ?? 0, w?.exchanged ?? 0]));
    const totalGranted = list.reduce((t, w) => t + (w?.granted ?? 0), 0);
    const totalExchanged = list.reduce((t, w) => t + (w?.exchanged ?? 0), 0);
    const height = 130;

    return (
        <div ref={ref}>
            <Legend items={[{ label: `Granted by admin ${totalGranted}`, color: PALETTE.lavender }, { label: `Earned by teaching ${totalExchanged}`, color: PALETTE.mint }]} />
            <div className="flex items-end justify-between gap-1.5" style={{ height: height + 22 }}>
                {list.map((w, i) => (
                    <div key={w?.start ?? i} className="group flex h-full flex-1 flex-col items-center justify-end" title={`${w?.label}: granted ${w?.granted ?? 0}, earned ${w?.exchanged ?? 0}`}>
                        <div className="flex w-full max-w-[34px] items-end justify-center gap-0.5" style={{ height }}>
                            {[{ v: w?.granted ?? 0, c: PALETTE.lavender }, { v: w?.exchanged ?? 0, c: PALETTE.mint }].map((bar, j) => (
                                <span key={j} className="w-1/2 rounded-t-lg transition group-hover:brightness-95" style={{ height: inView ? `${(bar.v / max) * 100}%` : '0%', minHeight: bar.v > 0 ? 4 : 0, backgroundImage: `linear-gradient(180deg, ${bar.c}, ${bar.c}aa)`, transition: `height 1s cubic-bezier(0.22, 1, 0.36, 1) ${i * 80 + j * 100}ms` }} />
                            ))}
                        </div>
                        <span className="mt-1 text-[10px] font-bold text-gray-400 transition group-hover:text-gray-900">{w?.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// Donut: sessions by status
function PipelineDonut({ pipeline }) {
    const [ref, inView] = useInView();
    const parts = PIPELINE.map((p) => ({ ...p, value: pipeline?.[p.key] ?? 0 }));
    const total = parts.reduce((t, p) => t + p.value, 0);
    const size = 150, stroke = 24, radius = (size - stroke) / 2, circ = 2 * Math.PI * radius;
    let offset = 0;

    return (
        <div ref={ref} className="flex flex-wrap items-center justify-center gap-6">
            <div className="relative" style={{ width: size, height: size }}>
                <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" role="img" aria-label="Sessions by status">
                    <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f3f4f6" strokeWidth={stroke} />
                    {total > 0 && parts.map((p) => {
                        const len = (p.value / total) * circ;
                        const el = (
                            <circle key={p.key} cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={p.color} strokeWidth={stroke} strokeDasharray={`${inView ? Math.max(len - 2, 0) : 0} ${circ}`} strokeDashoffset={-offset} style={{ transition: 'stroke-dasharray 1.4s cubic-bezier(0.22, 1, 0.36, 1)' }}>
                                <title>{`${p.label}: ${p.value}`}</title>
                            </circle>
                        );
                        offset += len;
                        return el;
                    })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-gray-900"><CountUp value={total} /></span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-gray-400">sessions</span>
                </div>
            </div>
            <ul className="space-y-1.5 text-xs font-bold text-gray-600">
                {parts.map((p) => (
                    <li key={p.key} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.color }} /> {p.label} <span className="ml-auto pl-4 text-gray-900">{p.value}</span></li>
                ))}
            </ul>
        </div>
    );
}

// Heatmap: which weekday and time of day students meet
function Heatmap({ heatmap }) {
    const days = heatmap?.days ?? [];
    const bands = heatmap?.bands ?? [];
    const cells = heatmap?.cells ?? [];
    const max = Math.max(1, ...cells.flat());
    const empty = cells.flat().every((c) => c === 0);

    return (
        <div>
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `52px repeat(${bands.length}, minmax(0, 1fr))` }}>
                <span />
                {bands.map((b) => <span key={b} className="text-center text-[10px] font-extrabold uppercase tracking-wide text-gray-400">{b}</span>)}
                {days.map((day, r) => (
                    <React.Fragment key={day}>
                        <span className="self-center text-xs font-bold text-gray-500">{DAY_INFO[day]}</span>
                        {bands.map((b, c) => {
                            const v = cells?.[r]?.[c] ?? 0;
                            return (
                                <span key={b} title={`${DAY_INFO[day]} ${b}: ${v}`} className="flex h-9 items-center justify-center rounded-xl text-[11px] font-extrabold transition hover:scale-105" style={{ backgroundColor: v ? ACCENT : '#f3f4f6', opacity: v ? 0.2 + (v / max) * 0.8 : 1, color: v / max > 0.5 ? '#fff' : INK }}>
                                    {v || ''}
                                </span>
                            );
                        })}
                    </React.Fragment>
                ))}
            </div>
            {empty && <p className="mt-3 text-center text-sm text-gray-400">Appears after the first accepted sessions</p>}
        </div>
    );
}

// Two bars per row: teachers (supply) and learners (demand)
function SupplyDemand({ rows, nameKey, teachKey, learnKey }) {
    const [ref, inView] = useInView();
    const max = Math.max(1, ...rows.flatMap((r) => [r?.[teachKey] ?? 0, r?.[learnKey] ?? 0]));
    return (
        <div ref={ref} className="space-y-3">
            <Legend items={[{ label: 'Can teach', color: PALETTE.lavender }, { label: 'Want to learn', color: PALETTE.pink }]} />
            {rows.length === 0 && <p className="text-sm text-gray-400">No skills added yet.</p>}
            {rows.map((r, i) => (
                <div key={r?.[nameKey]} className="text-xs font-bold text-gray-600">
                    <div className="mb-1 flex justify-between"><span className="truncate">{r?.[nameKey]}</span><span className="text-gray-400">{r?.[teachKey] ?? 0} / {r?.[learnKey] ?? 0}</span></div>
                    {[{ v: r?.[teachKey] ?? 0, c: PALETTE.lavender }, { v: r?.[learnKey] ?? 0, c: PALETTE.pink }].map((bar, j) => (
                        <div key={j} className="mb-1 h-2 overflow-hidden rounded-full bg-gray-100">
                            <div className="h-full rounded-full" style={{ width: inView ? `${(bar.v / max) * 100}%` : '0%', backgroundColor: bar.c, transition: `width 1s cubic-bezier(0.22, 1, 0.36, 1) ${i * 80 + j * 80}ms` }} />
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

function BarRow({ label, value, max, color, delay }) {
    const [ref, inView] = useInView();
    return (
        <div ref={ref} className="flex items-center gap-2 text-xs font-bold text-gray-600">
            <span className="flex w-7 items-center gap-0.5">{label}<FaStar size={9} style={{ color: GOLD }} /></span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                <span className="block h-full rounded-full" style={{ width: inView ? `${max > 0 ? (value / max) * 100 : 0}%` : '0%', backgroundImage: `linear-gradient(90deg, ${color}, ${GOLD}66)`, transition: `width 1s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms` }} />
            </span>
            <span className="w-6 text-right">{value}</span>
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
        return (await this.http.get(`/admin/overview/${this.email}`))?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// F) AdminOverviewView — the class component
// ---------------------------------------------------------------------
class AdminOverviewView extends Component {
    constructor(props) {
        super(props);
        this.api = new OverviewApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;
        this.state = { data: null, loading: true, loadError: '' };
    }

    componentDidMount() {
        this.isAlive = true;
        this.load(false);
        this.pollTimer = setInterval(() => this.load(true), POLL_MS);
        document.addEventListener('visibilitychange', this.onVisible);
    }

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

    go = (path) => this.props?.navigate?.(path);

    // =================================================================
    //  RENDER HELPERS
    // =================================================================
    renderHero() {
        const { data } = this.state;
        const part = DAY_PARTS[getDayPart()];
        const PartIcon = part.icon;
        const admin = data?.admin ?? {};
        const firstName = (admin?.name ?? this.props?.name ?? 'Admin').split(' ')[0];
        const urgent = (data?.attention ?? []).filter((a) => a.level === 'high').length;

        return (
            <section className="ao-grad relative overflow-hidden rounded-[2rem] border border-white p-6 shadow-sm md:p-8" style={{ backgroundImage: `linear-gradient(120deg, ${part.colors[0]}, ${part.colors[1]}, ${part.colors[2]})`, color: INK }}>
                <span aria-hidden="true" className="ao-blob pointer-events-none absolute -left-12 -top-14 h-52 w-52 rounded-full bg-white/40 blur-2xl" />
                <span aria-hidden="true" className="ao-blob pointer-events-none absolute -bottom-16 right-1/3 h-52 w-52 rounded-full bg-white/30 blur-2xl" style={{ '--dur': '24s' }} />
                <PartIcon aria-hidden="true" className="ao-orb pointer-events-none absolute right-8 top-6 hidden opacity-40 md:block" size={64} />

                <div className="relative grid items-center gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <Reveal>
                            <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold uppercase tracking-wider backdrop-blur"><PartIcon size={11} /> Admin overview</p>
                            <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">{part.greeting}, {firstName}</h1>
                            <p className="mt-2 max-w-xl text-base font-medium opacity-80">{getSummary(data)}</p>
                        </Reveal>
                        <Reveal delay={120}>
                            <div className="mt-6 flex flex-wrap gap-2">
                                <button type="button" onClick={() => this.go('/dashboard/creditRequests')} className="btn btn-sm border-0 bg-white text-gray-800 shadow transition hover:-translate-y-0.5"><FaCoins size={11} /> Credit requests</button>
                                <button type="button" onClick={() => this.go('/dashboard/manageUsers')} className="btn btn-sm border-0 bg-white/60 text-gray-800 transition hover:-translate-y-0.5 hover:bg-white"><FaUsers size={11} /> Manage users</button>
                                <button type="button" onClick={() => this.go('/dashboard/manageSessions')} className="btn btn-sm border-0 bg-white/60 text-gray-800 transition hover:-translate-y-0.5 hover:bg-white"><FaCalendarCheck size={11} /> Manage sessions</button>
                            </div>
                        </Reveal>
                    </div>
                    <Reveal variant="right" delay={160} className="mx-auto">
                        <div className="flex flex-col items-center gap-3 rounded-3xl bg-white/50 p-5 text-center backdrop-blur">
                            <Avatar gender={admin?.gender} name={admin?.name} size={72} className="ring-4 ring-white" />
                            <p className="text-sm font-black">{admin?.name ?? 'Admin'}</p>
                            {(data?.attention?.length ?? 0) > 0 ? (
                                <span className={`inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold ${urgent > 0 ? 'ao-ping' : ''}`}><FaBell size={11} /> {data.attention.length} to review</span>
                            ) : (
                                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold">All clear</span>
                            )}
                        </div>
                    </Reveal>
                </div>
            </section>
        );
    }

    renderKpis() {
        const k = this.state.data?.kpis;
        if (!k) return null;

        const cards = [
            { key: 'students', icon: FaUsers, label: 'Students', color: PALETTE.lavender, to: '/dashboard/manageUsers', value: <CountUp value={k.students.total} />, hint: `${k.students.active30} active in 30 days · ${k.students.suspended} suspended`, chip: k.students.newThisWeek > 0 ? `+${k.students.newThisWeek} this week` : null },
            { key: 'sessions', icon: FaCalendarCheck, label: 'Sessions', color: PALETTE.sky, to: '/dashboard/manageSessions', value: <CountUp value={k.sessions.total} />, hint: `${k.sessions.completed} completed · ${k.sessions.pending} pending`, chip: k.sessions.completedThisMonth > 0 ? `+${k.sessions.completedThisMonth} done this month` : null },
            { key: 'rating', icon: FaStar, label: 'Platform rating', color: GOLD_SOFT, to: null, value: k.rating.count > 0 ? <CountUp value={k.rating.average} decimals={1} /> : '–', hint: k.rating.count > 0 ? `From ${k.rating.count} ${k.rating.count === 1 ? 'review' : 'reviews'}` : 'No reviews yet', stars: k.rating.average },
            { key: 'credits', icon: FaCoins, label: 'Credits in wallets', color: PALETTE.mint, to: '/dashboard/creditRequests', value: <CountUp value={k.credits.circulating} />, hint: `${k.credits.grantedTotal} granted by admins`, chip: k.credits.pendingRequests > 0 ? `${k.credits.pendingRequests} requests · ${k.credits.pendingCredits} credits` : null },
        ];

        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map((c, i) => {
                    const Icon = c.icon;
                    return (
                        <Reveal key={c.key} delay={i * 90} className="h-full">
                            <TiltCard className="h-full rounded-3xl">
                                <button type="button" disabled={!c.to} onClick={() => c.to && this.go(c.to)} className="flex h-full w-full flex-col rounded-3xl p-5 text-left" style={{ backgroundImage: `linear-gradient(135deg, ${c.color}, ${c.color}99)`, color: INK, cursor: c.to ? 'pointer' : 'default' }}>
                                    <span className="flex items-center justify-between">
                                        <span className="text-xs font-extrabold uppercase tracking-wide opacity-70">{c.label}</span>
                                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/60"><Icon size={14} /></span>
                                    </span>
                                    <span className="mt-3 text-4xl font-black leading-none">{c.value}</span>
                                    {c.stars !== undefined && <span className="mt-2"><Stars value={c.stars} size={14} /></span>}
                                    <span className="mt-2 text-xs font-medium opacity-70">{c.hint}</span>
                                    {c.chip && <span className="mt-3 inline-flex w-fit items-center rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-extrabold">{c.chip}</span>}
                                </button>
                            </TiltCard>
                        </Reveal>
                    );
                })}
            </div>
        );
    }

    renderAttention() {
        const items = this.state.data?.attention ?? [];
        return (
            <Reveal variant="left">
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaExclamationTriangle} color={items.length ? PALETTE.pink : PALETTE.mint} title="Needs your attention" subtitle={items.length ? 'Things waiting for an admin decision' : 'Nothing is waiting'} />
                    {items.length === 0 ? (
                        <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">All caught up. Enjoy the calm!</p>
                    ) : (
                        <ul className="space-y-2.5">
                            {items.map((a) => {
                                const level = LEVEL_STYLE[a.level] ?? LEVEL_STYLE.info;
                                return (
                                    <li key={a.key}>
                                        <button type="button" onClick={() => this.go(a.path)} className="ao-slide group flex w-full items-center gap-3 rounded-2xl border border-gray-100 p-3 text-left">
                                            <span className="flex h-10 min-w-10 items-center justify-center rounded-xl px-2 text-lg font-black" style={{ backgroundColor: level.color, color: INK }}>{a.count}</span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-extrabold text-gray-900">{a.label}</span>
                                                <span className="block truncate text-xs text-gray-500">{a.hint}</span>
                                            </span>
                                            <span className="hidden rounded-full px-2 py-0.5 text-[10px] font-extrabold sm:block" style={{ backgroundColor: `${level.color}aa`, color: INK }}>{level.label}</span>
                                            <FaChevronRight size={11} className="text-gray-300 transition-transform duration-300 group-hover:translate-x-1" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </Reveal>
        );
    }

    renderUpcoming() {
        const list = this.state.data?.upcoming ?? [];
        return (
            <Reveal variant="left" delay={80}>
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaCalendarCheck} color={PALETTE.sky} title="Upcoming sessions" subtitle="Next accepted sessions on the platform"
                        right={<button type="button" onClick={() => this.go('/dashboard/manageSessions')} className="btn btn-xs btn-ghost">Manage <FaChevronRight size={9} /></button>} />
                    {list.length === 0 ? (
                        <p className="rounded-2xl bg-gray-50 px-4 py-9 text-center text-sm text-gray-400">No accepted sessions coming up.</p>
                    ) : (
                        <ul className="space-y-3">
                            {list.map((s, i) => (
                                <li key={s.id ?? i} className="ao-slide flex flex-wrap items-center gap-4 rounded-2xl border border-gray-100 p-3 md:p-4">
                                    <DateTile date={s.date} color={CHIP_COLORS[i % 4]} />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-extrabold text-gray-900">{s.topic}</p>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                                            <Avatar gender={s.teacherGender} name={s.teacherName} size={18} /> {s.teacherName}
                                            <FaArrowRight size={8} className="text-gray-300" />
                                            <Avatar gender={s.learnerGender} name={s.learnerName} size={18} /> {s.learnerName}
                                        </p>
                                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500"><FaRegClock size={10} /> {formatRange(s.startTime, s.durationMinutes)} · {s.mode}</p>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold" style={{ backgroundColor: s.hasMeeting ? `${PALETTE.mint}99` : '#fecaca', color: INK }}>
                                        {s.mode === 'Online' ? <FaVideo size={10} /> : <FaMapMarkerAlt size={10} />} {s.hasMeeting ? 'Meeting set' : 'No meeting info'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </Reveal>
        );
    }

    renderCharts() {
        const charts = this.state.data?.charts ?? {};
        return (
            <>
                <Reveal variant="left">
                    <section className={`${CARD} p-5 md:p-6`}>
                        <CardTitle icon={FaChartLine} color={PALETTE.lavender} title="Platform growth" subtitle="New students and sessions in the last 6 months" />
                        <GrowthChart months={charts?.months} />
                    </section>
                </Reveal>
                <Reveal variant="left" delay={100}>
                    <section className={`${CARD} p-5 md:p-6`}>
                        <CardTitle icon={FaCoins} color={PALETTE.mint} title="Credits flow" subtitle="Last 8 weeks: given by admins and earned by teaching" />
                        <CreditBars weeks={charts?.weeks} />
                    </section>
                </Reveal>
            </>
        );
    }

    renderPipelineAndHeat() {
        const charts = this.state.data?.charts ?? {};
        return (
            <>
                <Reveal variant="up">
                    <section className={`${CARD} h-full p-5 md:p-6`}>
                        <CardTitle icon={FaCalendarCheck} color={PALETTE.sky} title="Sessions by status" subtitle="Where every session stands" />
                        <PipelineDonut pipeline={charts?.pipeline} />
                    </section>
                </Reveal>
                <Reveal variant="up" delay={100}>
                    <section className={`${CARD} h-full p-5 md:p-6`}>
                        <CardTitle icon={FaFire} color={PALETTE.pink} title="When students meet" subtitle="Accepted and completed sessions by day and time" />
                        <Heatmap heatmap={charts?.heatmap} />
                    </section>
                </Reveal>
            </>
        );
    }

    renderMarket() {
        const charts = this.state.data?.charts ?? {};
        const gaps = charts?.skillGaps ?? [];
        return (
            <>
                <Reveal variant="up">
                    <section className={`${CARD} h-full p-5 md:p-6`}>
                        <CardTitle icon={FaLightbulb} color={PALETTE.lavender} title="Skill categories" subtitle="Supply and demand by category" />
                        <SupplyDemand rows={(charts?.categories ?? []).slice(0, 6)} nameKey="name" teachKey="teach" learnKey="learn" />
                    </section>
                </Reveal>
                <Reveal variant="up" delay={100}>
                    <section className={`${CARD} h-full p-5 md:p-6`}>
                        <CardTitle icon={FaBookOpen} color={PALETTE.mint} title="Most wanted skills" subtitle="Top skills by teachers and learners" />
                        <SupplyDemand rows={charts?.skillMarket ?? []} nameKey="name" teachKey="teachers" learnKey="learners" />
                    </section>
                </Reveal>
                <Reveal variant="up" delay={160}>
                    <section className={`${CARD} h-full p-5 md:p-6`}>
                        <CardTitle icon={FaExclamationTriangle} color={GOLD_SOFT} title="Skill gaps" subtitle="More learners than teachers" />
                        {gaps.length === 0 ? (
                            <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">No gaps right now. Great balance!</p>
                        ) : (
                            <ul className="space-y-2.5">
                                {gaps.map((g, i) => (
                                    <li key={g.name} className="ao-slide flex items-center gap-3 rounded-2xl border border-gray-100 p-3">
                                        <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: CHIP_COLORS[i % 4], color: INK }}>{g.name}</span>
                                        <span className="flex-1 text-xs text-gray-500">{g.learners} {g.learners === 1 ? 'learner' : 'learners'} · {g.teachers} {g.teachers === 1 ? 'teacher' : 'teachers'}</span>
                                        <span className="text-xs font-extrabold text-rose-500">need {g.learners - g.teachers} more</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </Reveal>
            </>
        );
    }

    renderReviews() {
        const rating = this.state.data?.rating ?? { average: 0, count: 0, distribution: {}, recent: [] };
        const max = Math.max(1, ...[1, 2, 3, 4, 5].map((n) => rating?.distribution?.[n] ?? 0));

        return (
            <Reveal variant="right">
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaStar} color={GOLD_SOFT} title="Ratings & reviews" subtitle="What students say about each other" />
                    {rating.count === 0 ? (
                        <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">No reviews yet.</p>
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
                                {(rating.recent ?? []).map((r, i) => (
                                    <li key={r?.id ?? i} className="ao-slide rounded-2xl p-3.5" style={{ backgroundColor: r.low ? '#fff1f2' : '#f9fafb' }}>
                                        <div className="flex items-center gap-2.5">
                                            <Avatar gender={r?.reviewerGender} name={r?.reviewerName} size={28} />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-extrabold text-gray-800">{r?.reviewerName} <span className="font-medium text-gray-400">rated</span> {r?.revieweeName}</p>
                                                <p className="truncate text-[11px] text-gray-400">{r?.topic} · {timeAgo(r?.createdAt)}</p>
                                            </div>
                                            <Stars value={r?.rating ?? 0} size={11} />
                                        </div>
                                        {r?.comment && <p className="mt-2 flex gap-2 text-xs text-gray-600"><FaQuoteLeft size={9} className="mt-0.5 shrink-0 text-gray-300" /> {r.comment}</p>}
                                        {r.low && <p className="mt-1.5 text-[11px] font-bold text-rose-500">Low rating, worth a look</p>}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </section>
            </Reveal>
        );
    }

    renderLeaders() {
        const { teachers = [], learners = [] } = this.state.data?.leaders ?? {};
        const rows = (list, key, unit, color) =>
            list.length === 0 ? (
                <p className="text-sm text-gray-300">Appears after the first completed sessions.</p>
            ) : (
                <ol className="space-y-2">
                    {list.map((p, i) => (
                        <li key={`${p.name}-${i}`} className="ao-slide flex items-center gap-3 rounded-2xl border border-gray-100 p-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black" style={{ backgroundColor: i === 0 ? GOLD_SOFT : color, color: INK }}>{i + 1}</span>
                            <Avatar gender={p.gender} name={p.name} size={32} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold text-gray-900">{p.name}</span>
                                {p.rating?.count > 0 && <span className="flex items-center gap-1 text-[11px] text-gray-400"><FaStar size={9} style={{ color: GOLD }} /> {p.rating.average} ({p.rating.count})</span>}
                            </span>
                            <span className="text-xs font-extrabold text-gray-600">{p[key]} {unit}</span>
                        </li>
                    ))}
                </ol>
            );

        return (
            <Reveal variant="right" delay={80}>
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaTrophy} color={PALETTE.pink} title="Top students" subtitle="Most completed sessions" />
                    <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-gray-400">Top teachers</p>
                    {rows(teachers, 'taught', 'taught', PALETTE.lavender)}
                    <p className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-wide text-gray-400">Top learners</p>
                    {rows(learners, 'learned', 'joined', PALETTE.pink)}
                </section>
            </Reveal>
        );
    }

    renderActivity() {
        const list = this.state.data?.activity ?? [];
        return (
            <Reveal variant="right" delay={120}>
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaHistory} color={PALETTE.sky} title="Latest activity" subtitle="What just happened on the platform" />
                    {list.length === 0 ? (
                        <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">No activity yet.</p>
                    ) : (
                        <ul className="space-y-2.5">
                            {list.map((a, i) => {
                                const meta = ACTIVITY_ICON[a.type] ?? ACTIVITY_ICON.review;
                                const Icon = meta.icon;
                                return (
                                    <li key={`${a.type}-${i}`} className="flex items-center gap-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: meta.color, color: INK }}><Icon size={13} /></span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-bold text-gray-900">{a.title}</span>
                                            <span className="block truncate text-xs text-gray-500">{a.text}</span>
                                        </span>
                                        <span className="shrink-0 text-[11px] text-gray-400">{timeAgo(a.at)}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </Reveal>
        );
    }

    renderMySkills() {
        const skills = this.state.data?.admin?.skills ?? { teach: [], learn: [] };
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
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaLightbulb} color={PALETTE.pink} title="My skills" subtitle="What I teach and what I want to learn"
                        right={<button type="button" onClick={() => this.go('/dashboard/myProfile')} className="btn btn-xs btn-ghost">Edit <FaChevronRight size={9} /></button>} />
                    <div className="grid gap-6 md:grid-cols-2">
                        {group('I can teach', FaLightbulb, skills.teach ?? [], [PALETTE.lavender, PALETTE.mint], 'Add a skill you can teach in your profile.')}
                        {group('I want to learn', FaBookOpen, skills.learn ?? [], [PALETTE.pink, PALETTE.sky], 'Add something you want to learn in your profile.')}
                    </div>
                </section>
            </Reveal>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        if (loading) return <Loading message="Preparing the admin overview..." />;

        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load the admin overview</p>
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

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        {this.renderAttention()}
                        {this.renderUpcoming()}
                        {this.renderCharts()}
                    </div>
                    <div className="space-y-6">
                        {this.renderReviews()}
                        {this.renderLeaders()}
                        {this.renderActivity()}
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">{this.renderPipelineAndHeat()}</div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{this.renderMarket()}</div>
                {this.renderMySkills()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component — it only calls hooks and passes props
// ---------------------------------------------------------------------
export default function AdminOverview() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};
    const navigate = useNavigate();

    return (
        <AdminOverviewView
            axiosSecure={axiosSecure}
            navigate={navigate}
            email={(user?.email ?? '').trim().toLowerCase()}
            name={user?.displayName ?? ''}
        />
    );
}