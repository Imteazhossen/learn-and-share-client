import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";

const skills = [
  { label: "Photography", icon: "📷" },
  { label: "Study", icon: "📚" },
  { label: "Guitar", icon: "🎵" },
  { label: "Public Speaking", icon: "🎤" },
  { label: "Python", icon: "🐍" },
  { label: "Calculus", icon: "fx" },
  { label: "Video Editing", icon: "🎬" },
  { label: "IELTS Prep", icon: "eng" },
  { label: "Excel", icon: "📊" },
  { label: "Painting", icon: "🎨" },
];

const features = [
  {
    title: "Skill Profiles",
    text: "List the skills you can teach and the ones you want to learn. Your profile is your campus talent card.",
    art: "profile",
    bg: "bg-[#b6dcff]",
    cls: "md:row-span-2",
  },
  {
    title: "Session Requests",
    text: "Request a session in a few taps, choose a time that fits both your schedules, and meet on campus or online. Everything stays in one place.",
    art: "calendar",
    bg: "bg-[#f5bff2]",
    cls: "md:col-span-2",
    wide: true,
  },
  {
    title: "Skill Credit Wallet",
    text: "Earn credits by teaching and spend them to learn from other students. One hour of teaching, one hour of learning. Simple, fair, free.",
    bg: "bg-[#fdf0e1]",
    cls: "",
  },
  {
    title: "Ratings & Feedback",
    text: "Build trust through reviews after every completed session.",
    art: "rating",
    bg: "bg-[#c6ff6b]",
    cls: "md:row-span-2",
  },
  {
    title: "Find & Match",
    text: "Search by skill and discover student teachers nearby. The right person is one search away.",
    bg: "bg-[#fdea6b]",
    cls: "",
  },
  {
    title: "Notifications",
    text: "Stay updated on requests, confirmations and changes.",
    bg: "bg-[#c8c6ff]",
    cls: "",
  },
];

const steps = [
  {
    title: "Create your profile",
    text: "Sign up, then add skills you can teach and skills you want to learn.",
    items: [
      { icon: "idea", t: "What you know", d: "Add the skills you can teach, with a level and a short bio." },
      { icon: "sprout", t: "What you want to learn", d: "Pick the skills you're curious about so we can match you faster." },
    ],
  },
  {
    title: "Find your match",
    text: "Search a skill, browse student teachers and check their ratings.",
    items: [
      { icon: "search", t: "Search by skill", d: "Type a skill and see student teachers who offer it." },
      { icon: "check", t: "Check before you book", d: "Read ratings and reviews from past sessions." },
    ],
  },
  {
    title: "Book a session",
    text: "Send a request, pick a time and get a confirmation right away.",
    items: [
      { icon: "clock", t: "Pick a time that works", d: "Choose from the teacher's open slots, on campus or online." },
      { icon: "check", t: "Get confirmed fast", d: "You'll know as soon as your request is accepted." },
    ],
  },
  {
    title: "Swap & review",
    text: "Credits move between wallets and you both leave feedback.",
    items: [
      { icon: "star", t: "Credits move automatically", d: "Teachers earn credits and learners spend them." },
      { icon: "chat", t: "Leave honest feedback", d: "Rate your session to help the next student choose well." },
    ],
  },
];

const faqs = [
  {
    q: "Is Learn&Share really free?",
    a: "Yes. You never pay money. Sessions are paid for with Skill Credits that you earn by teaching.",
  },
  {
    q: "How do credits work?",
    a: "You earn one credit for every hour you teach and spend one credit for every hour you learn. Credits live in your Skill Credit Wallet.",
  },
  {
    q: "What if I don't have a skill to teach?",
    a: "Everyone knows something: a language, a study method, a hobby. Start with a small skill and your profile will grow with you.",
  },
  {
    q: "Who can join?",
    a: "Any student on your campus. Sign up with your campus email and you're in.",
  },
];

const reviewsTop = [
  { text: "Private tutors were out of my budget. Here I found a senior who explained data structures better than my lecture slides.", name: "Tanvir Hasan", role: "CSE · Year 3", photo: "tanvir", bg: "bg-[#f5bff2]", color: "#0a4df0" },
  { text: "Booking is so simple. I picked a time, got a confirmation right away, and the session started right on schedule.", name: "Rafi Ahmed", role: "Architecture · Year 2", photo: "rafi", bg: "bg-[#fdf0e1]", color: "#7c3aed" },
  { text: "The ratings helped me feel comfortable meeting someone new. Every teacher I met was friendly and well prepared.", name: "Sadia Islam", role: "English · Year 3", photo: "sadia", bg: "bg-[#fde3a0]", color: "#0891b2" },
  { text: "I never thought my guitar hobby counted as a skill. Within a week, three students asked me to teach them!", name: "Nusrat Sultana", role: "BBA · Year 2", photo: "nusrat", bg: "bg-white border border-[#eee6d3]", color: "#db2777" },
];

const reviewsBottom = [
  { text: "I never thought my guitar hobby counted as a skill. Within a week, three students asked me to teach them!", name: "Nusrat Sultana", role: "CSE · Year 1", photo: "nusrat", bg: "bg-[#fde3a0]", color: "#db2777" },
  { text: "Booking is so simple. I picked a time, got a confirmation right away, and the session started right on schedule.", name: "Rafi Ahmed", role: "English · Year 3", photo: "rafi", bg: "bg-[#b8f0c8]", color: "#16a34a" },
  { text: "I taught Figma on Tuesday and used my credits to learn React on Thursday. No money, no stress, just classmates helping each other.", name: "Anika Rahman", role: "Pharmacy · Year 3", photo: "anika", bg: "bg-white border border-[#eee6d3]", color: "#ea580c" },
  { text: "The ratings helped me feel comfortable meeting someone new. Every teacher I met was friendly and well prepared.", name: "Sadia Islam", role: "EEE · Year 4", photo: "sadia", bg: "bg-[#b6dcff]", color: "#0a4df0" },
];


// ===== Art.jsx =====
/** Shows an image from /public if it exists, otherwise the fallback component. */
function Art({ src, alt = "", fallback, className = "" }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

// ===== Crowd.jsx =====
/**
 * Placeholder illustration (bobbing cartoon students).
 * Replace this component with your exported Figma illustration:
 *   <img src="/hero.png" className="w-full" />
 */
const people = [
  { shirt: "#fde047", skin: "#f1c27d", hair: "#1c1c1c", item: "📖" },
  { shirt: "#a5b4fc", skin: "#8d5524", hair: "#111", item: "💻" },
  { shirt: "#f9a8d4", skin: "#e0ac69", hair: "#3b2a1a", item: "🎸" },
  { shirt: "#93c5fd", skin: "#c68642", hair: "#1c1c1c", item: "📚" },
  { shirt: "#fde047", skin: "#f1c27d", hair: "#5b3a29", item: "✏️" },
  { shirt: "#f9a8d4", skin: "#8d5524", hair: "#111", item: "🎨" },
  { shirt: "#c4b5fd", skin: "#e0ac69", hair: "#1c1c1c", item: "🎤" },
  { shirt: "#93c5fd", skin: "#c68642", hair: "#3b2a1a", item: "📓" },
];

function Crowd() {
  return (
    <div className="flex items-end justify-center gap-1 overflow-hidden px-2 sm:gap-3">
      {people.map((p, i) => (
        <motion.div
          key={i}
          className="relative flex flex-col items-center"
          animate={{ y: [0, -14, 0], rotate: [0, i % 2 ? 2 : -2, 0] }}
          transition={{ duration: 2.4 + (i % 3) * 0.4, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
          whileHover={{ y: -30, scale: 1.1 }}
          style={{ marginBottom: i % 2 ? 0 : 14 }}
        >
          <motion.span
            className="absolute -top-6 text-xl sm:text-2xl"
            animate={{ y: [0, -6, 0], rotate: [-8, 8, -8] }}
            transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.2 }}
          >
            {p.item}
          </motion.span>
          <svg viewBox="0 0 80 120" className="w-10 sm:w-16 md:w-24">
            <rect x="12" y="55" width="56" height="70" rx="24" fill={p.shirt} stroke="#0a0620" strokeWidth="3" />
            <circle cx="40" cy="32" r="22" fill={p.skin} stroke="#0a0620" strokeWidth="3" />
            <path d="M18 30 Q22 6 42 8 Q62 8 62 30 Q50 18 18 30Z" fill={p.hair} stroke="#0a0620" strokeWidth="2" />
            <circle cx="32" cy="34" r="2.5" fill="#0a0620" />
            <circle cx="48" cy="34" r="2.5" fill="#0a0620" />
            <path d="M33 43 Q40 49 47 43" stroke="#0a0620" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}

// ===== CTA.jsx =====
const chips = [
  { t: "Peer-to-peer learning", c: "bg-[#f5bff2]", arrow: "#e879f9", pos: "left-[8%] top-[18%]", side: "r" },
  { t: "Earn credits by teaching", c: "bg-[#c6ff6b]", arrow: "#84cc16", pos: "left-[16%] top-[50%]", side: "r" },
  { t: "Made for students", c: "bg-[#fdb7a3]", arrow: "#fb923c", pos: "left-[10%] bottom-[8%]", side: "r" },
  { t: "Teach one, learn one", c: "bg-[#b6dcff]", arrow: "#38bdf8", pos: "right-[8%] top-[18%]", side: "l" },
  { t: "Learn from classmates", c: "bg-[#fdea6b]", arrow: "#eab308", pos: "right-[14%] top-[50%]", side: "l" },
  { t: "No fees, ever", c: "bg-[#c8c6ff]", arrow: "#818cf8", pos: "right-[10%] bottom-[8%]", side: "l" },
];

function Cursor({ color, className }) {
  return (
    <svg viewBox="0 0 24 24" className={`absolute h-5 w-5 ${className}`} fill={color}>
      <path d="M4 3l16 7-7 2-2 7z" />
    </svg>
  );
}

function CTA() {
  return (
    <section
      id="cta"
      className="grid-bg relative flex min-h-[26rem] items-center justify-center overflow-hidden bg-white px-5 py-24"
    >
      {chips.map((c, i) => (
        <motion.div
          key={c.t}
          className={`absolute hidden md:block ${c.pos}`}
          animate={{ x: [0, 16, -10, 0], y: [0, -14, 10, 0], rotate: [0, 3, -3, 0] }}
          transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
          whileHover={{ scale: 1.2 }}
        >
          <Cursor
            color={c.arrow}
            className={c.side === "r" ? "-right-5 -top-4 rotate-[8deg]" : "-left-5 -top-4 -scale-x-100 rotate-[8deg]"}
          />
          <span className={`block whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-medium ${c.c}`}>
            {c.t}
          </span>
        </motion.div>
      ))}

      <div className="relative z-10 text-center">
        <motion.h2
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 120, damping: 12 }}
          className="font-display text-5xl leading-[1.05] md:text-6xl"
        >
          Your skills are worth<br />something.
        </motion.h2>
        <p className="mx-auto mt-4 max-w-sm text-sm text-neutral/75">
          Join Learn&Share, share one thing you know, and start learning from the people around you.
        </p>
        <motion.button
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          whileHover={{ scale: 1.12, rotate: -2 }}
          whileTap={{ scale: 0.94 }}
          className="btn btn-primary btn-sm mt-6 rounded-full px-5"
        >
          Join the community ↗
        </motion.button>
      </div>
    </section>
  );
}

// ===== FAQ.jsx =====
function ToggleIcon({ open }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 12h8" />
      <motion.path
        d="M12 8v8"
        animate={{ opacity: open ? 0 : 1, rotate: open ? 90 : 0 }}
        transition={{ duration: 0.25 }}
      />
    </svg>
  );
}

function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mx-auto grid max-w-6xl gap-8 px-5 py-20 md:grid-cols-2">
      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="block h-px w-7 bg-primary" />
          <p className="text-[11px] font-medium text-primary">FAQ</p>
        </div>
        <h2 className="font-display text-4xl leading-[1.05] md:text-5xl">
          Everything you<br />need to know
        </h2>
      </div>

      <div className="space-y-3">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <motion.div
              key={f.q}
              initial={{ opacity: 0, x: 60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ x: -4 }}
              className="overflow-hidden rounded-xl border border-[#f3e6c8] bg-cream"
            >
              <button
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-sm"
                aria-expanded={isOpen}
              >
                {f.q}
                <ToggleIcon open={isOpen} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <p className="mx-4 border-t border-[#efe0bd] py-4 text-xs text-neutral/70">
                      {f.a}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

// ===== FeatureArt.jsx =====
const S = {
  stroke: "#0a0620",
  strokeWidth: 5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
};

function Profile() {
  return (
    <svg viewBox="0 0 200 160" className="w-44 sm:w-52">
      <g {...S} fill="#fff">
        <rect x="14" y="40" width="78" height="100" rx="8" transform="rotate(-8 53 90)" />
        <rect x="108" y="38" width="78" height="100" rx="8" transform="rotate(8 147 88)" />
        <rect x="34" y="28" width="116" height="104" rx="10" />
        <circle cx="68" cy="56" r="14" />
        <path d="M46 92c4-16 34-16 38 0" fill="none" />
        <path d="M100 48h36M100 64h36M100 80h36" fill="none" />
        <rect x="44" y="102" width="24" height="18" rx="4" />
        <rect x="76" y="102" width="24" height="18" rx="4" />
        <rect x="108" y="102" width="24" height="18" rx="4" />
        <circle cx="148" cy="130" r="16" fill="#fdea6b" />
      </g>
      <path d="M148 121l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#0a0620" />
      <motion.g
        {...S}
        fill="none"
        animate={{ opacity: [0.2, 1, 0.2] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      >
        <path d="M22 22l8 10M40 12l4 12M8 38l11 4" />
      </motion.g>
    </svg>
  );
}

function Calendar() {
  const dots = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) dots.push([28 + i * 18, 72 + j * 16]);

  return (
    <svg viewBox="0 0 200 150" className="w-40 shrink-0 sm:w-48">
      <g {...S} fill="#fff">
        <rect x="12" y="30" width="112" height="96" rx="8" />
        <path d="M12 54h112" fill="none" />
        <path d="M34 20v20M62 20v20M90 20v20" fill="none" />
        <circle cx="132" cy="92" r="40" />
        <path d="M132 58v6M132 120v6M98 92h6M160 92h6" fill="none" />
      </g>
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#0a0620" />
      ))}
      <path d="M40 112l8 8 14-16" {...S} fill="none" />
      <g stroke="#0a0620" strokeWidth="5" strokeLinecap="round">
        <line x1="132" y1="92" x2="132" y2="70">
          <animateTransform attributeName="transform" type="rotate" from="0 132 92" to="360 132 92" dur="6s" repeatCount="indefinite" />
        </line>
        <line x1="132" y1="92" x2="148" y2="92">
          <animateTransform attributeName="transform" type="rotate" from="0 132 92" to="360 132 92" dur="40s" repeatCount="indefinite" />
        </line>
      </g>
    </svg>
  );
}

function Rating() {
  return (
    <svg viewBox="0 0 220 150" className="w-48 sm:w-56">
      <g {...S} fill="#fff">
        <rect x="20" y="30" width="170" height="70" rx="14" />
        <path d="M60 100l-6 24 28-24" />
      </g>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${52 + i * 28} 65)`}>
          <motion.path
            d="M0 -11L3.2 -3.7 11 -3.2 5 2.2 6.8 9.8 0 5.6 -6.8 9.8 -5 2.2 -11 -3.2 -3.2 -3.7Z"
            fill="#0a0620"
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.15 }}
          />
        </g>
      ))}
      <g transform="translate(176 108)">
        <rect x="-22" y="-22" width="44" height="44" rx="12" fill="#0a0620" stroke="#fff" strokeWidth="4" />
        <text textAnchor="middle" dominantBaseline="central" fontSize="22">
          👍
        </text>
      </g>
    </svg>
  );
}

export const arts = { profile: Profile, calendar: Calendar, rating: Rating };

// ===== Features.jsx =====
function Card({ f, i }) {
  const Doodle = f.art ? arts[f.art] : null;
  return (
    <motion.article
      initial={{ opacity: 0, scale: 0.85, y: 40 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ delay: (i % 3) * 0.1, type: "spring", stiffness: 120, damping: 14 }}
      whileHover={{ y: -8, rotate: i % 2 ? 1.2 : -1.2, scale: 1.02 }}
      className={`card min-h-[11rem] overflow-hidden rounded-xl p-6 ${f.bg} ${f.cls} ${
        f.wide ? "md:flex-row md:items-center md:gap-6" : ""
      }`}
    >
      {Doodle && (
        <motion.div
          className={f.wide ? "shrink-0" : ""}
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3 + (i % 3), repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ scale: 1.1, rotate: -3 }}
        >
          <Art
            src={`/feat-${f.art}.png`}
            className="w-44 sm:w-52"
            fallback={<Doodle />}
          />
        </motion.div>
      )}
      <div className={f.wide ? "" : "mt-auto pt-4"}>
        <h3 className="font-display text-2xl">{f.title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-neutral/75">{f.text}</p>
      </div>
    </motion.article>
  );
}

function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-5 py-20">
      <SectionHead
        label="What Learn&Share offers"
        title={"Everything you need\nto swap skills"}
        text="One simple cycle: share a skill, connect with a peer, learn together."
      />
      <div className="grid gap-3 md:auto-rows-[12rem] md:grid-cols-3">
        {features.map((f, i) => (
          <Card key={f.title} f={f} i={i} />
        ))}
      </div>
    </section>
  );
}

// ===== Hero.jsx =====
const container = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const word = {
  hidden: { y: 60, opacity: 0, rotate: 3 },
  show: { y: 0, opacity: 1, rotate: 0, transition: { type: "spring", stiffness: 140, damping: 16 } },
};

const heroAvatars = [
  { src: "/avatars/hero-1.png", fb: "🧑🏽" },
  { src: "/avatars/hero-2.png", fb: "👩🏻" },
  { src: "/avatars/hero-3.png", fb: "👨🏾" },
];

function Line({ children }) {
  return (
    <motion.span variants={container} className="block overflow-hidden">
      {children.split(" ").map((w, i) => (
        <motion.span key={i} variants={word} className="mr-3 inline-block">
          {w}
        </motion.span>
      ))}
    </motion.span>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-screen flex-col items-center overflow-hidden bg-ink pt-16 bg-[#0a0620] text-white">
      {/* curtain background */}
      <div className="curtain" aria-hidden />
      <div className="curtain-glow" aria-hidden />

      <div className="relative z-10 flex flex-col items-center px-5 text-center">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex items-center gap-2 text-[11px] text-white/80"
        >
          <div className="avatar-group -space-x-2">
            {heroAvatars.map((p, i) => (
              <motion.div
                key={i}
                className="avatar"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.25 }}
              >
                <div className="h-6 w-6 bg-white/90 text-sm">
                  <Art
                    src={p.src}
                    alt=""
                    className="h-full w-full object-cover"
                    fallback={<span>{p.fb}</span>}
                  />
                </div>
              </motion.div>
            ))}
          </div>
          A Skill Sharing Platform
        </motion.div>

        <motion.h1
          variants={container}
          initial="hidden"
          animate="show"
          className="font-display text-6xl leading-[0.95] sm:text-7xl md:text-8xl"
        >
          <Line>Share Skills.</Line>
          <Line>Learn Together.</Line>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 max-w-lg text-sm text-white/80 md:text-base"
        >
          Learn&Share connects students on your campus. Share a skill, earn credits, and spend
          them learning from classmates. No fees. No expensive tutors. Just helping people.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-7 flex flex-wrap justify-center gap-3"
        >
          <motion.a
            href="#cta"
            whileHover={{ scale: 1.07, rotate: -1 }}
            whileTap={{ scale: 0.95 }}
            className="btn btn-primary btn-sm rounded-full px-5"
          >
            Start swapping ↗
          </motion.a>
          <motion.a
            href="#how-it-works"
            whileHover={{ scale: 1.07, rotate: 1 }}
            whileTap={{ scale: 0.95 }}
            className="btn btn-outline btn-sm rounded-full border-white/40 px-5 text-white hover:border-white hover:bg-white hover:text-ink"
          >
            See how it works
          </motion.a>
        </motion.div>
      </div>

      <motion.div
        initial={{ y: 200, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5, type: "spring", stiffness: 60, damping: 14 }}
        className="relative z-10 mt-auto w-full"
      >
        <motion.div
          style={{ originY: 1 }}
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          <Art src="/hero.png" className="w-full" fallback={<Crowd />} />
        </motion.div>
      </motion.div>
    </section>
  );
}

// ===== HowItWorks.jsx =====
function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-cream py-20">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead
          label="How it works"
          title={"Four steps from curious\nto confident"}
          text="No payments, no paperwork. Just a friendly credit loop."
        />
        <div className="space-y-8 md:space-y-6">
          {steps.map((s, i) => {
            const flip = i % 2 === 1;
            return (
              <div key={s.title} className="grid items-stretch gap-6 md:grid-cols-2 md:gap-10">
                <motion.div
                  className={flip ? "md:order-2" : ""}
                  initial={{ opacity: 0, x: flip ? 120 : -120 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ type: "spring", stiffness: 70, damping: 15 }}
                  whileHover={{ scale: 1.03, rotate: flip ? 1 : -1 }}
                >
                  <Mockup />
                </motion.div>

                <motion.div
                  className={`flex flex-col justify-between gap-8 ${flip ? "md:order-1" : ""}`}
                  initial={{ opacity: 0, x: flip ? -80 : 80 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ type: "spring", stiffness: 70, damping: 15, delay: 0.1 }}
                >
                  <div>
                    <h3 className="font-display text-3xl">
                      {String(i + 1).padStart(2, "0")}. {s.title}
                    </h3>
                    <p className="mt-3 max-w-sm text-sm text-neutral/75">{s.text}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {s.items.map((it, k) => (
                      <motion.div
                        key={it.t}
                        whileHover={{ y: -6 }}
                        className="rounded-lg p-2 transition-colors hover:bg-white"
                      >
                        <motion.span
                          className="inline-block text-primary"
                          animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                          transition={{ duration: 2.6, repeat: Infinity, delay: k * 0.6 + i * 0.2 }}
                        >
                          <Icon name={it.icon} className="h-5 w-5" />
                        </motion.span>
                        <p className="mt-2 text-xs font-semibold">{it.t}</p>
                        <p className="mt-1 text-[11px] text-neutral/60">{it.d}</p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ===== Icon.jsx =====
const paths = {
  idea: (
    <>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.9 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </>
  ),
  sprout: (
    <>
      <path d="M7 20h10" />
      <path d="M10 20c5.5-2.5.8-6.4 3-10" />
      <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
      <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  star: <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1z" />,
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
};

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

// ===== Mockup.jsx =====
const rows = [
  ["Python", "Public speaking", "Excel"],
  ["Video editing", "Graphic design", "Design"],
  ["IELTS prep", "Art", "Web development"],
];
const allPills = rows.flat();

const students = [
  { x: 28, y: 128, shirt: "#86efac", skin: "#f1c27d", hair: "#111", book: true },
  { x: 62, y: 112, shirt: "#a5b4fc", skin: "#8d5524", hair: "#111" },
  { x: 100, y: 124, shirt: "#fde047", skin: "#e0ac69", hair: "#3b2a1a", book: true },
  { x: 138, y: 110, shirt: "#f9a8d4", skin: "#c68642", hair: "#111" },
  { x: 172, y: 126, shirt: "#93c5fd", skin: "#f1c27d", hair: "#5b3a29", book: true },
];

function Student({ x, y, shirt, skin, hair, book, i }) {
  return (
    <motion.g
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 2 + (i % 3) * 0.4, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }}
    >
      <g transform={`translate(${x} ${y})`}>
        <path d="M-19 110 Q-19 22 0 22 Q19 22 19 110Z" fill={shirt} stroke="#fff" strokeWidth="2" />
        {book && (
          <rect x="-11" y="34" width="22" height="15" rx="2" fill="#fff" stroke="#0a0620" strokeWidth="1.5" />
        )}
        <circle r="14" fill={skin} stroke="#fff" strokeWidth="2" />
        <path d="M-14 -1 Q-14 -18 0 -18 Q14 -18 14 -1 Q6 -10 -14 -1Z" fill={hair} stroke="#fff" strokeWidth="1.2" />
        <circle cx="-5" cy="2" r="1.5" fill="#0a0620" />
        <circle cx="5" cy="2" r="1.5" fill="#0a0620" />
        <path d="M-4 8 Q0 11 4 8" stroke="#0a0620" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
    </motion.g>
  );
}

/** Fallback illustration (used only if /public/step.png is missing) */
function Campus() {
  return (
    <svg viewBox="0 0 200 220" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
      <rect width="200" height="220" fill="#0a0620" />
      <g stroke="#fff" strokeWidth="1.5" fill="#0a0620" strokeLinejoin="round">
        <polygon points="28,66 100,30 172,66" />
        <rect x="34" y="66" width="132" height="12" />
        <rect x="38" y="78" width="124" height="70" />
        <rect x="26" y="148" width="148" height="8" />
        <rect x="18" y="156" width="164" height="8" />
        <rect x="88" y="52" width="24" height="10" />
      </g>
      <g stroke="#fff" strokeWidth="1.5">
        {[52, 76, 100, 124, 148].map((cx) => (
          <line key={cx} x1={cx} y1="80" x2={cx} y2="146" />
        ))}
      </g>
      <g fill="#fff" opacity="0.9">
        {[64, 88, 112, 136].map((wx) => (
          <rect key={wx} x={wx - 4} y="96" width="8" height="12" />
        ))}
      </g>
      {students.map((s, i) => (
        <Student key={i} {...s} i={i} />
      ))}
    </svg>
  );
}

function Form() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % allPills.length), 1300);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex h-full flex-col bg-[#f7f9ff] p-2 text-[7px] leading-tight sm:p-3 sm:text-[8px] md:text-[9px]">
      <p className="text-center font-display text-[10px] tracking-wide text-primary sm:text-xs">
        LEARN<span className="text-ink">&</span>SHARE
      </p>

      <div className="mx-auto mt-1 h-[3px] w-4/5 overflow-hidden rounded bg-slate-200">
        <motion.div
          className="h-full bg-primary"
          animate={{ width: ["20%", "75%", "20%"] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <p className="mt-2 text-center font-semibold">What can you teach?</p>
      <p className="mt-0.5 text-center text-[6px] text-slate-500 sm:text-[7px]">
        Pick the skills you can share with other students.
      </p>

      <p className="mt-2 text-[6px] text-slate-500 sm:text-[7px]">Search for a skill</p>
      <div className="mt-0.5 rounded border border-slate-200 bg-white px-1.5 py-1 text-slate-400">
        Type a skill...
      </div>

      <div className="mt-2 space-y-1">
        {rows.map((row, r) => (
          <div key={r} className="flex flex-wrap gap-1">
            {row.map((p, c) => {
              const idx = r * 3 + c;
              const on = active === idx;
              return (
                <motion.span
                  key={p}
                  animate={{ scale: on ? 1.1 : 1 }}
                  className={`rounded-full border px-1.5 py-0.5 ${
                    on ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {p}
                </motion.span>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-auto flex gap-1.5 pt-2">
        <span className="flex-1 rounded border border-slate-300 bg-white py-1 text-center">Back</span>
        <span className="flex-1 rounded bg-primary py-1 text-center text-white">Next</span>
      </div>
    </div>
  );
}

/** Blue panel + laptop. Left side uses /public/step.png (your illustration). */
function Mockup() {
  return (
    <div className="flex items-center justify-center rounded-xl bg-[#b4c6ff] p-4 md:p-7">
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="w-full max-w-lg"
      >
        <div className="grid aspect-[16/10] grid-cols-[1.15fr_1fr] overflow-hidden rounded-t-lg border-[5px] border-ink bg-ink">
          <div className="h-full w-full overflow-hidden bg-ink">
            <Art
              src="/step.png"
              alt="Students on campus"
              className="h-full w-full object-cover object-top"
              fallback={<Campus />}
            />
          </div>
          <Form />
        </div>
        <div className="mx-auto h-2 w-[94%] rounded-b-xl bg-ink" />
      </motion.div>
    </div>
  );
}

// ===== Reviews.jsx =====
function Avatar({ r }) {
  return (
    <Art
      src={`/avatars/${r.photo}.png`}
      alt={r.name}
      className="h-9 w-9 rounded-full object-cover"
      fallback={
        <div className="avatar placeholder">
          <div className="h-9 w-9 rounded-full text-sm text-white" style={{ background: r.color }}>
            {r.name[0]}
          </div>
        </div>
      }
    />
  );
}

function ReviewCard({ r }) {
  return (
    <motion.div
      whileHover={{ y: -8, rotate: -1.5, scale: 1.04 }}
      className={`card mx-2 flex min-h-[9.5rem] w-80 shrink-0 flex-col justify-between rounded-xl p-5 ${r.bg}`}
    >
      <p className="text-xs leading-relaxed">“{r.text}”</p>
      <div className="mt-5 flex items-center gap-3">
        <Avatar r={r} />
        <div>
          <p className="text-xs font-semibold">{r.name}</p>
          <p className="text-[10px] text-neutral/60">{r.role}</p>
        </div>
      </div>
    </motion.div>
  );
}

function ReviewRow({ dir, items }) {
  const list = [...items, ...items, ...items, ...items];
  return (
    <div className="marquee overflow-hidden py-2">
      <div className={`marquee-track ${dir === "left" ? "marquee-left" : "marquee-right"}`}>
        {list.map((r, i) => (
          <ReviewCard key={i} r={r} />
        ))}
      </div>
    </div>
  );
}

function Reviews() {
  return (
    <section id="reviews" className="bg-cream py-20">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead
          label="Reviews"
          title={"What students\nare saying"}
          text="Don't just take our word for it. See how students on campus are swapping skills, one session at a time."
        />
      </div>
      <ReviewRow dir="left" items={reviewsTop} />
      <ReviewRow dir="right" items={reviewsBottom} />
    </section>
  );
}

// ===== SectionHead.jsx =====
function SectionHead({ label, title, text }) {
  return (
    <div className="mb-10 grid gap-6 md:grid-cols-2 md:items-end">
      <div>
        <div className="mb-3 flex items-center gap-2">
          <motion.span
            initial={{ width: 0 }}
            whileInView={{ width: 28 }}
            viewport={{ once: true }}
            className="block h-px bg-primary"
          />
          <p className="text-[11px] font-medium text-primary">{label}</p>
        </div>
        <h2 className="font-display text-4xl leading-[1.05] md:text-5xl">
          {title.split("\n").map((l, i) => (
            <motion.span
              key={i}
              className="block"
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.5 }}
            >
              {l}
            </motion.span>
          ))}
        </h2>
      </div>
      <p className="max-w-sm text-sm text-neutral/70 md:justify-self-end">{text}</p>
    </div>
  );
}

// ===== SkillMarquee.jsx =====
function SkillIcon({ icon }) {
  if (icon === "fx")
    return <span className="font-serif text-2xl font-semibold italic text-sky-500">ƒx</span>;
  if (icon === "eng")
    return (
      <span className="rounded-full bg-sky-300 px-2 py-1 text-[10px] font-bold text-white">
        ENG
      </span>
    );
  return <span className="text-2xl">{icon}</span>;
}

function Pill({ s, i }) {
  return (
    <div className="mx-2 flex items-center gap-2">
      <span className="badge badge-lg whitespace-nowrap rounded-full border border-[#f3d9b0] bg-[#fdebd0] px-4 py-4 text-xs font-medium transition-transform hover:-translate-y-1 hover:scale-110 hover:bg-[#fde047]">
        {s.label}
      </span>
      <motion.span
        className="inline-block"
        animate={{ rotate: [-10, 10, -10], y: [0, -3, 0] }}
        transition={{ duration: 2 + (i % 4) * 0.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <SkillIcon icon={s.icon} />
      </motion.span>
    </div>
  );
}

function Row({ dir, items }) {
  const list = [...items, ...items, ...items, ...items];
  return (
    <div className="marquee overflow-hidden py-2">
      <div className={`marquee-track ${dir === "left" ? "marquee-left" : "marquee-right"}`}>
        {list.map((s, i) => (
          <Pill key={i} s={s} i={i} />
        ))}
      </div>
    </div>
  );
}

function SkillMarquee() {
  const rev = [...skills].reverse();
  return (
    <section className="bg-white py-4">
      <Row dir="left" items={skills} />
      <Row dir="right" items={rev} />
    </section>
  );
}

// ===== SpinBadge.jsx =====
function SpinBadge() {
  return (
    <motion.a
      href="#cta"
      aria-label="Join Learn&Share"
      className="fixed bottom-5 right-5 z-40 h-16 w-16"
      whileHover={{ scale: 1.2 }}
      whileTap={{ scale: 0.9 }}
    >
      <motion.svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
      >
        <defs>
          <path id="circ" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <circle cx="50" cy="50" r="48" fill="#0a0620" />
        <text fontSize="11" fill="#fff" letterSpacing="2">
          <textPath href="#circ">LEARN • SHARE • GROW • LEARN • SHARE •</textPath>
        </text>
      </motion.svg>
      <span className="absolute inset-0 m-auto flex h-8 w-8 items-center justify-center rounded-full bg-primary font-display text-lg text-white">
        &
      </span>
    </motion.a>
  );
}

export default function Landing() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <main>
      <motion.div style={{ scaleX }} className="fixed left-0 top-0 z-50 h-1 w-full origin-left bg-primary" />
      <Hero />
      <SkillMarquee />
      <Features />
      <HowItWorks />
      <FAQ />
      <Reviews />
      <CTA />
      <SpinBadge />
    </main>
  );
}
