// src/Pages/ExploreSkills/ExploreSkills.jsx
// =====================================================================
//  LEARN&SHARE — EXPLORE SKILLS PAGE  (class-based component, PUBLIC)
// =====================================================================
//  What visitors and students can do here:
//    1. SEARCH skills (type "react", "guitar", "excel"...)
//    2. FILTER by category (Programming, Design, Languages, Music ...)
//    3. See each skill's supply and demand: how many students can TEACH
//       it and how many WANT TO LEARN it
//    4. Click a skill to FIND THE STUDENTS: "Can teach" or "Want to learn"
//    5. Logged-in students can start a session request from a student card
//  All data comes from the "users" collection (skillsToTeach, skillsToLearn,
//  profile + availability details).
//
//  DESIGN IDEAS (all your 4 pastel colours):
//    - HERO: drifting colour blobs, floating skill chips, shimmering title,
//      stat counters that count up, and a parallax effect while you scroll.
//    - TICKER: a never-ending strip of trending skills (pauses on hover).
//    - SKILL CARD ("tug-of-war"): a big watermark letter, a split bar that
//      shows teachers vs learners, an "In demand" badge, and a 3D tilt with
//      a light spot that follows your mouse.
//    - STUDENT CARD ("ticket"): colour header, bobbing avatar, teach (lavender)
//      and learn (pink) chips, a 7-dot week meter showing the days they teach,
//      and a ribbon when they teach something YOU want to learn.
//    - SCROLL: every section and card fades / slides in when it enters the
//      screen (IntersectionObserver), plus a reading-progress bar on top.
//    People who turned on "reduce motion" on their device get a calm page.
//
//  File map:
//    A) Imports + settings       E) ExploreApi (server calls only)
//    B) Helper functions         F) ExploreSkillsView (the class component)
//    C) Page CSS (animations)    G) ExploreSkills (export, hands hooks to the class)
//    D) Small pieces
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks and passes results to the class
//  as props (same idea as the My Profile page).
//
//  This page works WITHOUT logging in. It uses a plain axios instance
//  (not useAxiosSecure) and Firebase only to know who is logged in.
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { useNavigate, useSearchParams } from 'react-router';
import {
    FaSearch,
    FaTimes,
    FaCode,
    FaPalette,
    FaLanguage,
    FaMusic,
    FaBook,
    FaBriefcase,
    FaCamera,
    FaChartBar,
    FaComments,
    FaStar,
    FaThLarge,
    FaFire,
    FaArrowRight,
    FaLightbulb,
    FaBookOpen,
    FaUsers,
    FaMapMarkerAlt,
    FaPaperPlane,
    FaSignInAlt,
    FaGlobe,
} from 'react-icons/fa';

// Profile pictures
import boyImg from '../../assets/boy.jpg';
import girlImg from '../../assets/girl.jpg';

// ---------------------------------------------------------------------
// A) SETTINGS
// ---------------------------------------------------------------------

// Where your server runs. Change it (or set VITE_API_URL) when you deploy.
const API_BASE_URL = import.meta.env?.VITE_API_URL ?? 'https://learn-and-share-server.vercel.app/';
const http = axios.create({ baseURL: API_BASE_URL });

// Your highlight colours
const PALETTE = { lavender: '#C7CAFF', pink: '#F6C2F5', sky: '#B4DCFE', mint: '#B5F0C0' };
const CHIP_COLORS = [PALETTE.lavender, PALETTE.pink, PALETTE.sky, PALETTE.mint];
const INK = '#1f2547';      // dark text that is easy to read on pastel colours
const ACCENT = '#6c72e8';   // stronger lavender-blue for focus and progress

const AVATARS = { male: boyImg, female: girlImg };

// Categories (MUST match the backend list). Each gets an icon + a pastel colour.
const CATEGORY_LIST = [
    { name: 'Programming', icon: FaCode },
    { name: 'Design', icon: FaPalette },
    { name: 'Languages', icon: FaLanguage },
    { name: 'Music', icon: FaMusic },
    { name: 'Academics', icon: FaBook },
    { name: 'Business', icon: FaBriefcase },
    { name: 'Photography & Video', icon: FaCamera },
    { name: 'Data & Excel', icon: FaChartBar },
    { name: 'Communication', icon: FaComments },
    { name: 'Other', icon: FaStar },
];
const CATEGORY_META = Object.fromEntries(
    CATEGORY_LIST.map((c, i) => [c.name, { icon: c.icon, color: CHIP_COLORS[i % CHIP_COLORS.length], color2: CHIP_COLORS[(i + 2) % CHIP_COLORS.length] }])
);

// Week days (Saturday first) for the little week meter
const WEEK = [
    { key: 'sat', letter: 'S', name: 'Saturday' },
    { key: 'sun', letter: 'S', name: 'Sunday' },
    { key: 'mon', letter: 'M', name: 'Monday' },
    { key: 'tue', letter: 'T', name: 'Tuesday' },
    { key: 'wed', letter: 'W', name: 'Wednesday' },
    { key: 'thu', letter: 'T', name: 'Thursday' },
    { key: 'fri', letter: 'F', name: 'Friday' },
];

// Shown before real data arrives, and as search ideas
const POPULAR = ['React', 'Python', 'Graphic Design', 'Photography', 'Excel', 'English Speaking'];

// Where the floating hero chips sit (hidden on small screens)
const FLOAT_SPOTS = [
    { style: { top: '10%', left: '3%' }, rotate: '-6deg', dur: '6.5s', delay: '0s' },
    { style: { top: '16%', right: '4%' }, rotate: '5deg', dur: '7.5s', delay: '0.8s' },
    { style: { top: '52%', left: '1.5%' }, rotate: '4deg', dur: '8s', delay: '1.4s' },
    { style: { top: '60%', right: '2%' }, rotate: '-5deg', dur: '6s', delay: '0.3s' },
    { style: { bottom: '9%', left: '11%' }, rotate: '6deg', dur: '7s', delay: '1.1s' },
    { style: { bottom: '13%', right: '13%' }, rotate: '-4deg', dur: '8.5s', delay: '0.6s' },
];

const SORT_OPTIONS = [
    { value: 'popular', label: 'Most popular' },
    { value: 'teachers', label: 'Most teachers' },
    { value: 'learners', label: 'Most wanted' },
    { value: 'name', label: 'A to Z' },
];
const SKILL_SORTERS = {
    popular: (a, b) => b.teachers + b.learners - (a.teachers + a.learners),
    teachers: (a, b) => b.teachers - a.teachers,
    learners: (a, b) => b.learners - a.learners,
    name: (a, b) => String(a?.name).localeCompare(String(b?.name)),
};

const SKILLS_PER_STEP = 12;
const STUDENTS_PER_PAGE = 12;

// ---------------------------------------------------------------------
// B) HELPER FUNCTIONS (plain JavaScript)
// ---------------------------------------------------------------------

// Did the person ask their device for less motion?
const prefersReducedMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const getErrorMessage = (error) =>
    error?.response?.data?.message ?? error?.message ?? 'Something went wrong. Please try again.';

// NOTE: <ToastContainer /> must be added ONCE in your app (main.jsx or RootLayout).
const showToast = (type, message) => {
    const show = toast?.[type] ?? toast;
    show(message, { position: 'top-right', autoClose: 3200 });
};

// A small number from a name, so every student gets a steady colour
const hashName = (name) => [...String(name ?? '')].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

// ---------------------------------------------------------------------
// C) PAGE CSS — all the animations (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  /* ---------- continuous animations ---------- */
  @keyframes ex-float {
    0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); }
    50%      { transform: translateY(-14px) rotate(calc(var(--r, 0deg) * -1)); }
  }
  @keyframes ex-blob {
    0%, 100% { transform: translate(0, 0) scale(1);       border-radius: 60% 40% 55% 45% / 50% 55% 45% 50%; }
    33%      { transform: translate(30px, -20px) scale(1.08); border-radius: 45% 55% 40% 60% / 55% 45% 55% 45%; }
    66%      { transform: translate(-20px, 25px) scale(0.95); border-radius: 55% 45% 60% 40% / 45% 55% 45% 55%; }
  }
  @keyframes ex-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  @keyframes ex-shimmer { to { background-position: 200% center; } }
  @keyframes ex-ring {
    0%   { box-shadow: 0 0 0 0 rgba(246, 194, 245, 0.95); }
    100% { box-shadow: 0 0 0 12px rgba(246, 194, 245, 0); }
  }
  @keyframes ex-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  @keyframes ex-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes ex-skeleton { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  @keyframes ex-dot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.9); opacity: 0.35; } }

  .ex-float  { animation: ex-float var(--dur, 6s) ease-in-out var(--delay, 0s) infinite; }
  .ex-blob   { animation: ex-blob var(--dur, 18s) ease-in-out infinite; }
  .ex-marquee-track { display: flex; width: max-content; animation: ex-marquee 55s linear infinite; }
  .ex-marquee:hover .ex-marquee-track { animation-play-state: paused; }
  .ex-marquee {
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
            mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
  }
  .ex-text-shimmer {
    background-image: linear-gradient(90deg, #6c72e8, #d58ad3, #4aa3f0, #3fbf72, #6c72e8);
    background-size: 220% auto;
    -webkit-background-clip: text; background-clip: text;
    color: transparent;
    animation: ex-shimmer 6s linear infinite;
  }
  .ex-ring  { animation: ex-ring 1.8s ease-out infinite; }
  .ex-bob   { animation: ex-bob 3.2s ease-in-out infinite; }
  .ex-grad  { background-size: 220% 220%; animation: ex-grad 12s ease infinite; }
  .ex-dot   { animation: ex-dot 1.6s ease-in-out infinite; }
  .ex-skeleton {
    background-image: linear-gradient(90deg, #f1f2f6 25%, #e6e8f1 50%, #f1f2f6 75%);
    background-size: 200% 100%;
    animation: ex-skeleton 1.4s linear infinite;
  }

  /* ---------- parallax (moves a little while you scroll) ---------- */
  .ex-par { transform: translate3d(0, calc(var(--scroll, 0) * var(--speed, 0.1) * 1px), 0); will-change: transform; }

  /* ---------- scroll reveal ---------- */
  .ex-reveal {
    opacity: 0;
    transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms);
  }
  .ex-up    { transform: translateY(34px) scale(0.98); }
  .ex-left  { transform: translateX(-46px); }
  .ex-right { transform: translateX(46px); }
  .ex-scale { transform: scale(0.88); }
  .ex-reveal.is-in { opacity: 1; transform: none; }

  /* ---------- 3D tilt + light spot that follows the mouse ---------- */
  .ex-tilt { transition: transform 0.25s ease, box-shadow 0.3s ease; transform-style: preserve-3d; will-change: transform; }
  .ex-tilt:hover { box-shadow: 0 22px 44px -22px rgba(31, 37, 71, 0.35); }
  .ex-spot { position: relative; }
  .ex-spot::after {
    content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    background: radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.75), transparent 60%);
    opacity: 0; transition: opacity 0.3s ease;
  }
  .ex-spot:hover::after { opacity: 1; }

  /* ---------- calm mode ---------- */
  @media (prefers-reduced-motion: reduce) {
    .ex-float, .ex-blob, .ex-marquee-track, .ex-text-shimmer, .ex-ring, .ex-bob, .ex-grad, .ex-dot, .ex-skeleton { animation: none !important; }
    .ex-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .ex-par { transform: none !important; }
    .ex-tilt { transition: none; }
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

        // Old browsers or calm mode: just show it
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
        <div ref={ref} className={`ex-reveal ex-${variant} ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>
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
            setShown(Math.round(target * (1 - Math.pow(1 - progress, 3)))); // slows down at the end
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
            node.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-4px)`;
        }
    };
    const onLeave = () => {
        if (ref.current) ref.current.style.transform = '';
    };

    return (
        <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`ex-tilt ex-spot ${className}`}>
            {children}
        </div>
    );
}

function Avatar({ gender, name, size = 44, className = '' }) {
    const src = AVATARS?.[gender];
    const style = { width: size, height: size };
    return src ? (
        <img src={src} alt={name ?? 'Student'} style={style} className={`shrink-0 rounded-full object-cover ${className}`} />
    ) : (
        <span
            style={{ ...style, backgroundColor: PALETTE.lavender, color: INK, fontSize: size * 0.4 }}
            className={`flex shrink-0 items-center justify-center rounded-full font-bold ${className}`}
        >
            {name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
        </span>
    );
}

// Section title that slides in
function SectionHeading({ eyebrow, title, subtitle, right }) {
    return (
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: ACCENT }}>{eyebrow}</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 md:text-3xl">{title}</h2>
                {subtitle && <p className="mt-1 max-w-xl text-sm text-gray-500">{subtitle}</p>}
            </div>
            {right}
        </Reveal>
    );
}

// One skill in the never-ending ticker
function TickerPill({ skill }) {
    const meta = CATEGORY_META?.[skill?.category] ?? CATEGORY_META.Other;
    const Icon = meta.icon;
    return (
        <span className="mx-2 inline-flex shrink-0 items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-2 text-sm font-bold shadow-sm" style={{ color: INK }}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: meta.color }}>
                <Icon size={11} />
            </span>
            {skill?.name}
            <span className="text-xs font-semibold text-gray-400">{skill?.teachers} teach</span>
        </span>
    );
}

// The skill card: "tug-of-war" between teachers and learners
function SkillCard({ skill, index, selected, onSelect }) {
    const meta = CATEGORY_META?.[skill?.category] ?? CATEGORY_META.Other;
    const Icon = meta.icon;
    const teachers = skill?.teachers ?? 0;
    const learners = skill?.learners ?? 0;
    const total = teachers + learners;
    const teachPct = total === 0 ? 50 : Math.round((teachers / total) * 100);
    const hot = learners > teachers && learners >= 2;
    const samples = skill?.sampleTeachers ?? [];
    const extra = Math.max(teachers - samples.length, 0);

    const choose = () => onSelect?.(skill);

    return (
        <Reveal delay={(index % 4) * 80} variant={index % 2 === 0 ? 'up' : 'scale'} className="h-full">
            <TiltCard className="h-full rounded-3xl">
                <article
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    aria-label={`${skill?.name}: ${teachers} can teach, ${learners} want to learn`}
                    onClick={choose}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            choose();
                        }
                    }}
                    className="relative flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border bg-white p-5 shadow-sm outline-none focus-visible:ring-2"
                    style={{ borderColor: selected ? ACCENT : '#eef0f4', boxShadow: selected ? `0 0 0 3px ${ACCENT}33` : undefined }}
                >
                    {/* Colour strip + big watermark letter */}
                    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundImage: `linear-gradient(90deg, ${meta.color}, ${meta.color2})` }} />
                    <span aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-3 select-none text-[9rem] font-black leading-none opacity-[0.09]" style={{ color: ACCENT }}>
                        {String(skill?.name ?? '?').charAt(0).toUpperCase()}
                    </span>

                    <div className="relative flex items-start justify-between gap-2">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: meta.color, color: INK }}>
                            <Icon size={18} />
                        </span>
                        {hot && (
                            <span className="ex-ring inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold" style={{ backgroundColor: PALETTE.pink, color: INK }}>
                                <FaFire size={10} /> In demand
                            </span>
                        )}
                    </div>

                    <h3 className="relative mt-4 text-xl font-extrabold tracking-tight text-gray-900">{skill?.name}</h3>
                    <p className="relative text-xs font-semibold text-gray-400">{skill?.category}</p>

                    {/* The tug-of-war bar */}
                    <div className="relative mt-5">
                        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                            <span className="inline-flex items-center gap-1" style={{ color: INK }}><FaLightbulb size={10} /> {teachers} teach</span>
                            <span className="inline-flex items-center gap-1" style={{ color: INK }}>{learners} learn <FaBookOpen size={10} /></span>
                        </div>
                        <div className="relative flex h-3 w-full overflow-hidden rounded-full bg-gray-100">
                            <div className="h-full transition-all duration-700" style={{ width: `${teachPct}%`, backgroundImage: `linear-gradient(90deg, ${PALETTE.lavender}, ${PALETTE.mint})` }} />
                            <div className="h-full flex-1" style={{ backgroundImage: `linear-gradient(90deg, ${PALETTE.pink}, ${PALETTE.sky})` }} />
                            {total > 0 && (
                                <span aria-hidden="true" className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow" style={{ left: `${teachPct}%`, backgroundColor: ACCENT }} />
                            )}
                        </div>
                    </div>

                    {/* Teachers (overlapping avatars) + action */}
                    <div className="relative mt-auto flex items-center justify-between pt-5">
                        <div className="flex items-center">
                            {samples.map((p, i) => (
                                <Avatar key={`${p?.name}-${i}`} gender={p?.gender} name={p?.name} size={30} className="-ml-2 ring-2 ring-white first:ml-0" />
                            ))}
                            {extra > 0 && (
                                <span className="-ml-2 flex h-[30px] w-[30px] items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-white" style={{ backgroundColor: PALETTE.sky, color: INK }}>
                                    +{extra}
                                </span>
                            )}
                            {samples.length === 0 && <span className="text-xs text-gray-400">No teachers yet</span>}
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold" style={{ color: ACCENT }}>
                            Find students <FaArrowRight size={10} />
                        </span>
                    </div>
                </article>
            </TiltCard>
        </Reveal>
    );
}

// The student card: a "ticket" with colour header, chips and a week meter
function StudentCard({ student, index, selectedSkill, loggedIn, onRequest, onLogin }) {
    const seed = hashName(student?.name);
    const c1 = CHIP_COLORS[seed % 4];
    const c2 = CHIP_COLORS[(seed + 1) % 4];
    const subtitle = [student?.university, student?.department].filter(Boolean).join(' · ');
    const wanted = String(selectedSkill ?? '').toLowerCase();
    const matched = (student?.matchedSkills ?? [])[0];

    // Draws up to 4 chips, the one for the selected skill is highlighted
    const chips = (list, base) => {
        const shown = (list ?? []).slice(0, 4);
        return (
            <>
                {shown.map((skill, i) => {
                    const isSelected = wanted && String(skill).toLowerCase() === wanted;
                    return (
                        <span key={`${skill}-${i}`} className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: base, color: INK, outline: isSelected ? `2px solid ${ACCENT}` : 'none' }}>
                            {skill}
                        </span>
                    );
                })}
                {(list ?? []).length > shown.length && <span className="text-xs font-semibold text-gray-400">+{list.length - shown.length}</span>}
            </>
        );
    };

    return (
        <Reveal delay={(index % 3) * 90} variant={index % 3 === 0 ? 'left' : index % 3 === 2 ? 'right' : 'up'} className="h-full">
            <TiltCard className="h-full rounded-3xl" max={5}>
                <article className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
                    {/* Colour header with soft circles */}
                    <div className="relative h-20 overflow-hidden" style={{ backgroundImage: `linear-gradient(120deg, ${c1}, ${c2})` }}>
                        <span aria-hidden="true" className="absolute -right-4 -top-6 h-24 w-24 rounded-full bg-white/40" />
                        <span aria-hidden="true" className="absolute bottom-[-30px] left-1/3 h-20 w-20 rounded-full bg-white/30" />
                        {matched && (
                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold shadow" style={{ color: INK }}>
                                <FaStar size={10} className="text-amber-500" /> Teaches {matched}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-1 flex-col px-5 pb-5">
                        <div className="-mt-9 flex items-end justify-between">
                            <span className="ex-bob rounded-full ring-4 ring-white" style={{ animationDelay: `${(index % 5) * 0.4}s` }}>
                                <Avatar gender={student?.gender} name={student?.name} size={68} />
                            </span>
                            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-500">
                                <FaGlobe size={9} /> {student?.preferredMode}
                            </span>
                        </div>

                        <h3 className="mt-3 truncate text-lg font-extrabold text-gray-900">{student?.name}</h3>
                        <p className="truncate text-xs text-gray-500">{subtitle || student?.headline || 'Student'}</p>
                        {student?.location && (
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400"><FaMapMarkerAlt size={9} /> {student.location}</p>
                        )}
                        {subtitle && student?.headline && <p className="mt-2 line-clamp-2 text-sm text-gray-600">{student.headline}</p>}

                        <div className="mt-4 space-y-3">
                            <div>
                                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-400"><FaLightbulb size={9} /> Can teach</p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {(student?.skillsToTeach ?? []).length > 0 ? chips(student.skillsToTeach, PALETTE.lavender) : <span className="text-xs text-gray-300">Nothing listed yet</span>}
                                </div>
                            </div>
                            <div>
                                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-400"><FaBookOpen size={9} /> Wants to learn</p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {(student?.skillsToLearn ?? []).length > 0 ? chips(student.skillsToLearn, PALETTE.pink) : <span className="text-xs text-gray-300">Nothing listed yet</span>}
                                </div>
                            </div>
                        </div>

                        {/* Week meter: lit dots = days this student can teach */}
                        <div className="mt-4 flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wide text-gray-400">Free</span>
                            <div className="flex gap-1" role="img" aria-label={`Can teach on: ${(student?.teachDays ?? []).map((d) => WEEK.find((w) => w.key === d)?.name).filter(Boolean).join(', ') || 'no days set'}`}>
                                {WEEK.map((day) => {
                                    const lit = (student?.teachDays ?? []).includes(day.key);
                                    return (
                                        <span key={day.key} title={day.name} className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold" style={{ backgroundColor: lit ? ACCENT : '#f1f2f6', color: lit ? 'white' : '#b6bac6' }}>
                                            {day.letter}
                                        </span>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-auto pt-5">
                            {loggedIn && student?.email ? (
                                <button type="button" onClick={() => onRequest?.(student)} className="btn btn-sm w-full border-0 bg-blue-600 text-white hover:bg-blue-700">
                                    <FaPaperPlane size={11} /> Request a session
                                </button>
                            ) : (
                                <button type="button" onClick={() => onLogin?.()} className="btn btn-sm w-full border-0 text-gray-800" style={{ backgroundColor: PALETTE.sky }}>
                                    <FaSignInAlt size={11} /> Log in to request
                                </button>
                            )}
                        </div>
                    </div>
                </article>
            </TiltCard>
        </Reveal>
    );
}

// Grey shimmer cards while data loads
function SkeletonGrid({ count = 4, tall = false }) {
    return (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
            {Array.from({ length: count }, (_, i) => (
                <div key={i} className={`ex-skeleton rounded-3xl ${tall ? 'h-96' : 'h-60'}`} />
            ))}
        </div>
    );
}

// ---------------------------------------------------------------------
// E) ExploreApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class ExploreApi {
    async getOverview({ q, category }) {
        const res = await http.get('/explore/skills', { params: { ...(q ? { q } : {}), ...(category && category !== 'All' ? { category } : {}) } });
        return {
            stats: res?.data?.stats ?? { students: 0, skills: 0, teachers: 0, learners: 0 },
            categories: Array.isArray(res?.data?.categories) ? res.data.categories : [],
            total: Number(res?.data?.total ?? 0),
            skills: Array.isArray(res?.data?.skills) ? res.data.skills : [],
        };
    }

    async getStudents({ skill, type, q, category, page, viewer }) {
        const params = {
            page,
            limit: STUDENTS_PER_PAGE,
            ...(skill ? { skill, type } : {}),
            ...(!skill && q ? { q } : {}),
            ...(!skill && category && category !== 'All' ? { category } : {}),
            ...(viewer ? { viewer } : {}),
        };
        const res = await http.get('/explore/students', { params });
        return {
            students: Array.isArray(res?.data?.students) ? res.data.students : [],
            total: Number(res?.data?.total ?? 0),
            hasMore: Boolean(res?.data?.hasMore),
        };
    }
}

// ---------------------------------------------------------------------
// F) ExploreSkillsView — the class component that draws the page
// ---------------------------------------------------------------------
class ExploreSkillsView extends Component {
    constructor(props) {
        super(props);

        this.api = new ExploreApi();
        this.isAlive = false;
        this.searchTimer = null;     // waits a moment after typing before searching
        this.authTimer = null;       // safety net if Firebase never answers
        this.unsubAuth = null;       // stops listening to login changes
        this.ticking = false;        // scroll handler throttle
        this.overviewRequest = 0;    // counts requests so old answers are ignored
        this.studentsRequest = 0;
        this.rootRef = React.createRef();
        this.progressRef = React.createRef();
        this.studentsRef = React.createRef();
        this.skillsRef = React.createRef();

        const initialQ = props?.initialQ ?? '';
        this.state = {
            viewerEmail: '',          // the logged-in student's email ('' = visitor)
            authReady: false,

            overview: { stats: { students: 0, skills: 0, teachers: 0, learners: 0 }, categories: [], total: 0, skills: [] },
            overviewLoading: true,
            overviewError: '',

            input: initialQ,          // what is typed in the search box
            query: initialQ,          // the text we actually search with
            category: 'All',
            sortBy: 'popular',
            visibleSkills: SKILLS_PER_STEP,

            selectedSkill: props?.initialSkill ?? '',
            studentTab: 'teach',      // "teach" or "learn"
            students: [],
            studentsTotal: 0,
            studentsPage: 1,
            studentsHasMore: false,
            studentsLoading: true,
            studentsError: '',
            loadingMore: false,
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        window.addEventListener('scroll', this.onScroll, { passive: true });
        this.onScroll();

        this.loadOverview();

        // Wait to learn who is logged in (so we can show request buttons), then load students
        try {
            this.unsubAuth = onAuthStateChanged(getAuth(), (user) => {
                clearTimeout(this.authTimer);
                const viewerEmail = (user?.email ?? '').trim().toLowerCase();
                this.safeSetState({ viewerEmail, authReady: true }, () => this.loadStudents(true));
            });
        } catch (error) {
            this.safeSetState({ authReady: true }, () => this.loadStudents(true)); // Firebase not ready: act as a visitor
        }
        this.authTimer = setTimeout(() => {
            if (!this.state.authReady) this.safeSetState({ authReady: true }, () => this.loadStudents(true));
        }, 2500);
    }

    componentWillUnmount() {
        this.isAlive = false;
        window.removeEventListener('scroll', this.onScroll);
        clearTimeout(this.searchTimer);
        clearTimeout(this.authTimer);
        if (typeof this.unsubAuth === 'function') this.unsubAuth();
    }

    safeSetState = (update, callback) => {
        if (this.isAlive) this.setState(update, callback);
    };

    // ---------- scroll: progress bar + parallax ----------
    onScroll = () => {
        if (this.ticking) return;
        this.ticking = true;
        requestAnimationFrame(() => {
            this.ticking = false;
            const y = window.scrollY || 0;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (this.rootRef.current) this.rootRef.current.style.setProperty('--scroll', String(Math.min(y, 900)));
            if (this.progressRef.current) this.progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
        });
    };

    scrollTo = (ref) => {
        setTimeout(() => ref?.current?.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' }), 60);
    };

    // ---------- loading ----------
    loadOverview = async () => {
        const request = ++this.overviewRequest;
        this.safeSetState({ overviewLoading: true, overviewError: '' });
        try {
            const overview = await this.api.getOverview({ q: this.state.query.trim(), category: this.state.category });
            if (request !== this.overviewRequest) return; // a newer search started: ignore this answer
            this.safeSetState({ overview, overviewLoading: false });
        } catch (error) {
            if (request !== this.overviewRequest) return;
            this.safeSetState({ overviewLoading: false, overviewError: getErrorMessage(error) });
        }
    };

    // reset = true -> start again from page 1; false -> add the next page
    loadStudents = async (reset) => {
        const request = ++this.studentsRequest;
        const { selectedSkill, studentTab, query, category, viewerEmail, studentsPage } = this.state;
        const page = reset ? 1 : studentsPage + 1;

        this.safeSetState(reset ? { studentsLoading: true, studentsError: '' } : { loadingMore: true });
        try {
            const result = await this.api.getStudents({
                skill: selectedSkill,
                type: studentTab,
                q: query.trim(),
                category,
                page,
                viewer: viewerEmail,
            });
            if (request !== this.studentsRequest) return;
            this.safeSetState((prev) => ({
                students: reset ? result.students : [...(prev?.students ?? []), ...result.students],
                studentsTotal: result.total,
                studentsPage: page,
                studentsHasMore: result.hasMore,
                studentsLoading: false,
                loadingMore: false,
            }));
        } catch (error) {
            if (request !== this.studentsRequest) return;
            this.safeSetState({ studentsLoading: false, loadingMore: false, studentsError: getErrorMessage(error) });
            if (!reset) showToast('error', getErrorMessage(error));
        }
    };

    // Reloads skills AND students after search / category changes
    reloadAll = () => {
        this.loadOverview();
        this.loadStudents(true);
    };

    // ---------- search / filters ----------
    handleSearchInput = (event) => {
        const input = event?.target?.value ?? '';
        this.setState({ input });
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.commitSearch(input), 350); // wait until typing stops
    };

    commitSearch = (text) => {
        this.setState({ query: text, selectedSkill: '', visibleSkills: SKILLS_PER_STEP }, this.reloadAll);
    };

    // For the suggestion chips and the clear button
    searchNow = (text) => {
        clearTimeout(this.searchTimer);
        this.setState({ input: text });
        this.commitSearch(text);
    };

    chooseCategory = (category) => {
        if (category === this.state.category) return;
        this.setState({ category, selectedSkill: '', visibleSkills: SKILLS_PER_STEP }, this.reloadAll);
    };

    // ---------- skills -> students ----------
    selectSkill = (skill) => {
        // Open the tab that has people in it
        const tab = (skill?.teachers ?? 0) > 0 || (skill?.learners ?? 0) === 0 ? 'teach' : 'learn';
        this.setState({ selectedSkill: skill?.name ?? '', studentTab: tab }, () => {
            this.loadStudents(true);
            this.scrollTo(this.studentsRef);
        });
    };

    clearSkill = () => this.setState({ selectedSkill: '' }, () => this.loadStudents(true));

    switchTab = (tab) => {
        if (tab !== this.state.studentTab) this.setState({ studentTab: tab }, () => this.loadStudents(true));
    };

    // ---------- student buttons ----------
    requestSession = (student) => {
        if (student?.email) this.props?.navigate?.(`/dashboard/sessionRequest/${encodeURIComponent(student.email)}`);
    };

    goLogin = () => this.props?.navigate?.('/login');

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero ----
    renderHero() {
        const { overview, input, overviewLoading } = this.state;
        const stats = overview?.stats ?? {};
        const floating = (overview?.skills ?? []).slice(0, FLOAT_SPOTS.length).map((s) => s.name);
        const floatNames = floating.length > 0 ? floating : POPULAR;

        const statCards = [
            { label: 'Students', value: stats.students, color: PALETTE.lavender },
            { label: 'Skills', value: stats.skills, color: PALETTE.pink },
            { label: 'Can teach', value: stats.teachers, color: PALETTE.mint },
            { label: 'Want to learn', value: stats.learners, color: PALETTE.sky },
        ];

        return (
            <section className="relative overflow-hidden rounded-b-[2.5rem] px-4 pb-16 pt-14 md:px-8 md:pb-20 md:pt-20" style={{ backgroundColor: '#fbfbff' }}>
                {/* Drifting colour blobs (they also move a little while you scroll) */}
                <div aria-hidden="true" className="ex-par pointer-events-none absolute -left-24 -top-24" style={{ '--speed': 0.18 }}>
                    <div className="ex-blob h-80 w-80 opacity-70 blur-3xl" style={{ backgroundColor: PALETTE.lavender, '--dur': '20s' }} />
                </div>
                <div aria-hidden="true" className="ex-par pointer-events-none absolute -right-20 top-10" style={{ '--speed': 0.1 }}>
                    <div className="ex-blob h-72 w-72 opacity-70 blur-3xl" style={{ backgroundColor: PALETTE.pink, '--dur': '24s' }} />
                </div>
                <div aria-hidden="true" className="ex-par pointer-events-none absolute -bottom-24 left-1/3" style={{ '--speed': 0.05 }}>
                    <div className="ex-blob h-80 w-80 opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.sky, '--dur': '22s' }} />
                </div>
                <div aria-hidden="true" className="ex-par pointer-events-none absolute -bottom-16 right-10" style={{ '--speed': 0.14 }}>
                    <div className="ex-blob h-56 w-56 opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.mint, '--dur': '26s' }} />
                </div>

                {/* Floating skill chips (big screens only) */}
                {floatNames.map((name, i) => {
                    const spot = FLOAT_SPOTS[i];
                    return (
                        <span
                            key={`${name}-${i}`}
                            aria-hidden="true"
                            className="ex-float absolute hidden rounded-2xl px-4 py-2 text-sm font-extrabold shadow-md lg:block"
                            style={{ ...spot.style, backgroundColor: CHIP_COLORS[i % 4], color: INK, '--r': spot.rotate, '--dur': spot.dur, '--delay': spot.delay }}
                        >
                            {name}
                        </span>
                    );
                })}

                <div className="relative mx-auto max-w-4xl text-center">
                    <Reveal variant="scale">
                        <p className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gray-600 shadow-sm backdrop-blur">
                            <span className="ex-dot h-2 w-2 rounded-full" style={{ backgroundColor: ACCENT }} /> Explore skills
                        </p>
                    </Reveal>

                    <Reveal delay={100}>
                        <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-gray-900 md:text-6xl">
                            Find the skill you want.
                            <br />
                            Meet the student who <span className="ex-text-shimmer">has it.</span>
                        </h1>
                    </Reveal>

                    <Reveal delay={200}>
                        <p className="mx-auto mt-4 max-w-xl text-base text-gray-600">
                            Search real skills shared by students like you. Teach what you know, learn what you need, and swap with credits.
                        </p>
                    </Reveal>

                    {/* Search */}
                    <Reveal delay={300}>
                        <div className="mx-auto mt-8 max-w-2xl">
                            <label className="relative block">
                                <FaSearch className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    value={input}
                                    onChange={this.handleSearchInput}
                                    placeholder="Search a skill: React, Guitar, Excel, IELTS..."
                                    aria-label="Search skills"
                                    className="h-16 w-full rounded-full border-2 border-white bg-white pl-14 pr-14 text-base font-medium text-gray-900 shadow-xl outline-none transition focus:border-indigo-300"
                                />
                                {input && (
                                    <button type="button" onClick={() => this.searchNow('')} aria-label="Clear search" className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
                                        <FaTimes size={12} />
                                    </button>
                                )}
                            </label>
                            <div className="mt-4 flex flex-wrap justify-center gap-2">
                                <span className="py-1.5 text-xs font-semibold text-gray-500">Try:</span>
                                {POPULAR.map((name, i) => (
                                    <button key={name} type="button" onClick={() => this.searchNow(name)} className="rounded-full px-3.5 py-1.5 text-xs font-bold transition hover:-translate-y-0.5 hover:shadow-md" style={{ backgroundColor: CHIP_COLORS[i % 4], color: INK }}>
                                        {name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </Reveal>

                    {/* Counters */}
                    <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
                        {statCards.map((card, i) => (
                            <Reveal key={card.label} delay={400 + i * 90} variant="up">
                                <div className="rounded-3xl p-4 shadow-sm" style={{ backgroundColor: card.color, color: INK }}>
                                    <p className="text-3xl font-black leading-none">{overviewLoading ? '–' : <CountUp value={card.value} />}</p>
                                    <p className="mt-1 text-xs font-bold uppercase tracking-wide opacity-70">{card.label}</p>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    // ---- Endless ticker of trending skills ----
    renderTicker() {
        const { overview, overviewLoading } = this.state;
        const top = (overview?.skills ?? []).slice(0, 14);
        if (!overviewLoading && top.length === 0) return null;

        return (
            <section className="py-8" aria-label="Trending skills">
                {overviewLoading ? (
                    <div className="mx-auto h-12 max-w-5xl rounded-full ex-skeleton" />
                ) : (
                    <div className="ex-marquee overflow-hidden">
                        {/* The list is shown twice, so the loop never has a gap */}
                        <div className="ex-marquee-track" aria-hidden="true">
                            {[...top, ...top].map((skill, i) => <TickerPill key={`${skill?.name}-${i}`} skill={skill} />)}
                        </div>
                    </div>
                )}
            </section>
        );
    }

    // ---- Category chips ----
    renderCategories() {
        const { overview, category } = this.state;
        const chips = [{ name: 'All', count: overview?.total ?? 0 }, ...(overview?.categories ?? [])];

        return (
            <Reveal className="mb-8">
                <div className="flex gap-3 overflow-x-auto pb-2" role="tablist" aria-label="Skill categories">
                    {chips.map((chip) => {
                        const meta = CATEGORY_META?.[chip.name];
                        const Icon = meta?.icon ?? FaThLarge;
                        const selected = category === chip.name;
                        return (
                            <button
                                key={chip.name}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                onClick={() => this.chooseCategory(chip.name)}
                                className="group flex shrink-0 items-center gap-2 rounded-full border-2 px-4 py-2.5 text-sm font-bold transition duration-300 hover:-translate-y-0.5 hover:shadow-md"
                                style={{
                                    backgroundColor: selected ? meta?.color ?? PALETTE.lavender : 'white',
                                    borderColor: selected ? ACCENT : '#eef0f4',
                                    color: INK,
                                }}
                            >
                                <span className="flex h-7 w-7 items-center justify-center rounded-full transition group-hover:rotate-12" style={{ backgroundColor: selected ? 'rgba(255,255,255,0.7)' : meta?.color ?? PALETTE.lavender }}>
                                    <Icon size={12} />
                                </span>
                                {chip.name}
                                <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">{chip.count}</span>
                            </button>
                        );
                    })}
                </div>
            </Reveal>
        );
    }

    // ---- Skill grid ----
    renderSkills() {
        const { overview, overviewLoading, overviewError, sortBy, visibleSkills, selectedSkill, query, category } = this.state;
        const sorted = [...(overview?.skills ?? [])].sort(SKILL_SORTERS[sortBy] ?? SKILL_SORTERS.popular);
        const shown = sorted.slice(0, visibleSkills);
        const filtered = Boolean(query.trim()) || category !== 'All';

        return (
            <section ref={this.skillsRef} className="scroll-mt-6">
                <SectionHeading
                    eyebrow="The skill universe"
                    title={filtered ? `${overview?.skills?.length ?? 0} skills found` : 'What students are teaching and learning'}
                    subtitle="Each bar shows who can teach a skill against who wants to learn it. Click a card to meet the students."
                    right={
                        <label className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                            Sort by
                            <select value={sortBy} onChange={(e) => this.setState({ sortBy: e.target.value })} className="select select-bordered select-sm bg-white focus:outline-none">
                                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </label>
                    }
                />

                {overviewLoading && shown.length === 0 ? (
                    <SkeletonGrid count={8} />
                ) : overviewError ? (
                    <div className="rounded-3xl bg-red-50 px-6 py-10 text-center">
                        <p className="font-semibold text-red-600">We could not load the skills</p>
                        <p className="mt-1 text-sm text-red-500">{overviewError}</p>
                        <button type="button" onClick={this.loadOverview} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">Try again</button>
                    </div>
                ) : shown.length === 0 ? (
                    <Reveal variant="scale">
                        <div className="rounded-3xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center">
                            <span className="ex-float mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl" style={{ backgroundImage: `linear-gradient(135deg, ${PALETTE.pink}, ${PALETTE.sky})`, color: INK, '--r': '4deg' }}>
                                <FaSearch size={24} />
                            </span>
                            <h3 className="text-lg font-bold text-gray-900">No skills match yet</h3>
                            <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                                {filtered ? 'Try a shorter word, or switch to another category.' : 'Students have not added skills yet. Be the first!'}
                            </p>
                            {filtered && (
                                <button type="button" onClick={() => { this.setState({ category: 'All' }); this.searchNow(''); }} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">
                                    Clear search and filters
                                </button>
                            )}
                        </div>
                    </Reveal>
                ) : (
                    <>
                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                            {shown.map((skill, i) => (
                                <SkillCard key={String(skill?.name).toLowerCase()} skill={skill} index={i} selected={selectedSkill.toLowerCase() === String(skill?.name).toLowerCase()} onSelect={this.selectSkill} />
                            ))}
                        </div>
                        {sorted.length > shown.length && (
                            <Reveal className="mt-8 text-center">
                                <button type="button" onClick={() => this.setState((p) => ({ visibleSkills: p.visibleSkills + SKILLS_PER_STEP }))} className="btn border-0 text-gray-800 hover:-translate-y-0.5" style={{ backgroundColor: PALETTE.lavender }}>
                                    Show {Math.min(SKILLS_PER_STEP, sorted.length - shown.length)} more skills
                                </button>
                            </Reveal>
                        )}
                    </>
                )}
            </section>
        );
    }

    // ---- Students ----
    renderStudents() {
        const { students, studentsTotal, studentsLoading, studentsError, studentsHasMore, loadingMore, selectedSkill, studentTab, overview, viewerEmail, query, category } = this.state;
        const skillInfo = (overview?.skills ?? []).find((s) => String(s?.name).toLowerCase() === selectedSkill.toLowerCase());
        const loggedIn = Boolean(viewerEmail);

        const title = selectedSkill
            ? `Students for “${selectedSkill}”`
            : query.trim() || category !== 'All'
            ? 'Students related to your search'
            : 'Meet the community';
        const subtitle = selectedSkill
            ? studentTab === 'teach'
                ? `These students can teach ${selectedSkill}.`
                : `These students want to learn ${selectedSkill}. You could be their teacher.`
            : 'Students you can learn from and swap skills with.';

        return (
            <section ref={this.studentsRef} className="scroll-mt-6">
                <SectionHeading
                    eyebrow="Find students"
                    title={title}
                    subtitle={subtitle}
                    right={
                        selectedSkill ? (
                            <button type="button" onClick={this.clearSkill} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition hover:-translate-y-0.5" style={{ backgroundColor: PALETTE.pink, color: INK }}>
                                <FaTimes size={10} /> Show everyone
                            </button>
                        ) : null
                    }
                />

                {/* Teach / learn switch (only after a skill is chosen) */}
                {selectedSkill && (
                    <Reveal className="mb-6">
                        <div className="relative inline-grid grid-cols-2 rounded-2xl bg-gray-100 p-1" role="tablist" aria-label="Teachers or learners">
                            <span
                                aria-hidden="true"
                                className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl shadow-sm transition-transform duration-300 ease-out"
                                style={{
                                    transform: studentTab === 'teach' ? 'translateX(0)' : 'translateX(100%)',
                                    backgroundImage: studentTab === 'teach' ? `linear-gradient(120deg, ${PALETTE.lavender}, ${PALETTE.mint})` : `linear-gradient(120deg, ${PALETTE.pink}, ${PALETTE.sky})`,
                                }}
                            />
                            {[
                                { key: 'teach', label: 'Can teach', icon: FaLightbulb, count: skillInfo?.teachers },
                                { key: 'learn', label: 'Want to learn', icon: FaBookOpen, count: skillInfo?.learners },
                            ].map((tab) => {
                                const Icon = tab.icon;
                                const selected = studentTab === tab.key;
                                return (
                                    <button key={tab.key} type="button" role="tab" aria-selected={selected} onClick={() => this.switchTab(tab.key)} className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-colors ${selected ? '' : 'text-gray-500 hover:text-gray-800'}`} style={selected ? { color: INK } : undefined}>
                                        <Icon size={13} /> {tab.label}
                                        {tab.count != null && <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">{tab.count}</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </Reveal>
                )}

                {studentsLoading ? (
                    <SkeletonGrid count={4} tall />
                ) : studentsError ? (
                    <div className="rounded-3xl bg-red-50 px-6 py-10 text-center">
                        <p className="font-semibold text-red-600">We could not load the students</p>
                        <p className="mt-1 text-sm text-red-500">{studentsError}</p>
                        <button type="button" onClick={() => this.loadStudents(true)} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">Try again</button>
                    </div>
                ) : students.length === 0 ? (
                    <Reveal variant="scale">
                        <div className="rounded-3xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center">
                            <span className="ex-float mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl" style={{ backgroundImage: `linear-gradient(135deg, ${PALETTE.lavender}, ${PALETTE.mint})`, color: INK, '--r': '-4deg' }}>
                                <FaUsers size={24} />
                            </span>
                            <h3 className="text-lg font-bold text-gray-900">No students here yet</h3>
                            <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                                {selectedSkill ? (studentTab === 'teach' ? `Nobody teaches ${selectedSkill} yet. You could be the first teacher!` : `Nobody has asked to learn ${selectedSkill} yet.`) : 'No students match this search.'}
                            </p>
                        </div>
                    </Reveal>
                ) : (
                    <>
                        <p className="mb-4 text-xs font-semibold text-gray-400">{studentsTotal} {studentsTotal === 1 ? 'student' : 'students'}</p>
                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                            {students.map((student, i) => (
                                <StudentCard key={student?.id ?? i} student={student} index={i} selectedSkill={selectedSkill} loggedIn={loggedIn} onRequest={this.requestSession} onLogin={this.goLogin} />
                            ))}
                        </div>
                        {studentsHasMore && (
                            <Reveal className="mt-8 text-center">
                                <button type="button" onClick={() => this.loadStudents(false)} disabled={loadingMore} className="btn border-0 text-gray-800 hover:-translate-y-0.5" style={{ backgroundColor: PALETTE.sky }}>
                                    {loadingMore && <span className="loading loading-spinner loading-xs" />} Show more students
                                </button>
                            </Reveal>
                        )}
                    </>
                )}
            </section>
        );
    }

    // ---- Closing call to action ----
    renderCta() {
        const loggedIn = Boolean(this.state.viewerEmail);
        return (
            <Reveal variant="scale">
                <section className="ex-grad relative overflow-hidden rounded-[2rem] px-6 py-14 text-center md:py-20" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.lavender}, ${PALETTE.pink}, ${PALETTE.sky}, ${PALETTE.mint})` }}>
                    <span aria-hidden="true" className="ex-float absolute left-[8%] top-[18%] hidden h-14 w-14 rounded-2xl bg-white/50 md:block" style={{ '--r': '12deg', '--dur': '7s' }} />
                    <span aria-hidden="true" className="ex-float absolute bottom-[16%] right-[9%] hidden h-20 w-20 rounded-full bg-white/40 md:block" style={{ '--r': '0deg', '--dur': '9s', '--delay': '1s' }} />
                    <div className="relative mx-auto max-w-2xl">
                        <h2 className="text-3xl font-black tracking-tight md:text-4xl" style={{ color: INK }}>Do not see your skill?</h2>
                        <p className="mx-auto mt-3 max-w-lg text-base font-medium" style={{ color: INK, opacity: 0.75 }}>
                            Add what you can teach and what you want to learn. Teach a session and earn 10 credits.
                        </p>
                        <button
                            type="button"
                            onClick={() => this.props?.navigate?.(loggedIn ? '/dashboard/myProfile' : '/register')}
                            className="btn mt-7 h-12 border-0 bg-white px-8 text-base font-extrabold shadow-lg transition hover:-translate-y-1"
                            style={{ color: INK }}
                        >
                            {loggedIn ? 'Add skills to my profile' : 'Join Learn&Share'} <FaArrowRight size={12} />
                        </button>
                    </div>
                </section>
            </Reveal>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        return (
            <div ref={this.rootRef} className="overflow-x-clip bg-[#fbfbff]">
                <style>{PAGE_CSS}</style>

                {/* Reading progress bar at the very top */}
                <div
                    ref={this.progressRef}
                    aria-hidden="true"
                    className="fixed left-0 top-0 z-[60] h-1 w-full origin-left"
                    style={{ transform: 'scaleX(0)', backgroundImage: `linear-gradient(90deg, ${PALETTE.lavender}, ${PALETTE.pink}, ${PALETTE.sky}, ${PALETTE.mint})` }}
                />

                {this.renderHero()}
                {this.renderTicker()}

                <div className="mx-auto max-w-7xl space-y-20 px-4 pb-20 pt-6 md:px-8">
                    <div>
                        {this.renderCategories()}
                        {this.renderSkills()}
                    </div>
                    {this.renderStudents()}
                    {this.renderCta()}
                </div>
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function ExploreSkills() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams(); // lets links like /exploreSkills?skill=React work

    return (
        <ExploreSkillsView
            navigate={navigate}
            initialSkill={searchParams?.get('skill') ?? ''}
            initialQ={searchParams?.get('q') ?? ''}
        />
    );
}