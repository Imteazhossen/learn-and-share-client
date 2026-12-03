// src/Pages/Dashboard/User/MyAvailability.jsx
// =====================================================================
//  LEARN&SHARE — MY AVAILABILITY PAGE  (class-based component)
// =====================================================================
//  What the student can do here (saved in the "users" collection):
//    1. Set the days and times they can GIVE tuition   (teach)
//    2. Set the days and times they can TAKE tuition   (learn)
//    3. Choose a preferred session length, mode (online / in-person)
//       and leave a short note
//
//  DESIGN IDEA — "WEEKLY RHYTHM":
//    The page shows your whole week as a ruler with TWO LANES per day:
//      top lane    = giving tuition  (lavender)
//      bottom lane = taking tuition  (pink)
//    As you change times below, the bars move right away, so you can
//    "see" the shape of your week. Overlaps between giving and taking
//    are flagged with a small warning.
//    Same Give (lavender + mint) / Take (pink + sky) colour language as
//    the rest of the app.
//
//  File map:
//    A) Imports + settings        D) Tiny reusable pieces
//    B) Helper functions          E) AvailabilityApi (server calls only)
//    C) Page CSS                  F) MyAvailabilityView (the class component)
//                                 G) MyAvailability (export, hands hooks to the class)
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks and passes results to the class
//  as props (same idea as the My Profile page).
//
//  Times are shown in Bangladesh Time (GMT+6) and saved as 24-hour text
//  like "18:30".
// =====================================================================

import React, { Component } from 'react';
import { toast } from 'react-toastify';
import { getAuth } from 'firebase/auth';
import {
    FaPlus,
    FaTrashAlt,
    FaTimes,
    FaCopy,
    FaUndo,
    FaSave,
    FaMagic,
    FaLightbulb,
    FaBookOpen,
    FaGlobe,
    FaMapMarkerAlt,
    FaExchangeAlt,
    FaRegClock,
    FaRegCalendarAlt,
    FaExclamationTriangle,
} from 'react-icons/fa';

// Hooks you already have (change the paths if your folders are different)
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useUserRole from '../../../Hooks/useUserRole';
// The loading animation made earlier
import Loading from '../../SharedComponents/Loading/Loading';

// ---------------------------------------------------------------------
// A) SETTINGS
// ---------------------------------------------------------------------

// Your highlight colours
const PALETTE = { lavender: '#C7CAFF', pink: '#F6C2F5', sky: '#B4DCFE', mint: '#B5F0C0' };
const INK = '#1f2547';        // dark text that is easy to read on pastel colours
const ACCENT = '#6c72e8';     // stronger lavender-blue for focus and switches
const BORDER_TEACH = '#8f95f2';
const BORDER_LEARN = '#d58ad3';

// The Bangladesh week starts on Saturday
const DAYS = [
    { key: 'sat', label: 'Saturday', short: 'Sat' },
    { key: 'sun', label: 'Sunday', short: 'Sun' },
    { key: 'mon', label: 'Monday', short: 'Mon' },
    { key: 'tue', label: 'Tuesday', short: 'Tue' },
    { key: 'wed', label: 'Wednesday', short: 'Wed' },
    { key: 'thu', label: 'Thursday', short: 'Thu' },
    { key: 'fri', label: 'Friday', short: 'Fri' },
];
// JavaScript's Date.getDay() gives 0 = Sunday ... 6 = Saturday
const JS_DAY_TO_KEY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// The two sides of the page. Everything that differs lives here.
const SIDES = {
    teach: {
        label: 'Giving tuition',
        short: 'Give',
        icon: FaLightbulb,
        color: PALETTE.lavender,
        color2: PALETTE.mint,
        barBorder: BORDER_TEACH,
        hint: 'Times when you can teach other students.',
    },
    learn: {
        label: 'Taking tuition',
        short: 'Take',
        icon: FaBookOpen,
        color: PALETTE.pink,
        color2: PALETTE.sky,
        barBorder: BORDER_LEARN,
        hint: 'Times when you can learn from other students.',
    },
};

// MUST match the backend lists
const SESSION_LENGTHS = [30, 45, 60, 90, 120];
const MODES = [
    { value: 'Online', icon: FaGlobe },
    { value: 'In-person', icon: FaMapMarkerAlt },
    { value: 'Both', icon: FaExchangeAlt },
];
const MAX_SLOTS_PER_DAY = 4;
const MIN_MINUTES = 30;
const EARLIEST = 5 * 60;        // 5:00 AM
const LATEST = 23 * 60 + 59;    // 11:59 PM
const MAX_NOTE = 200;

// The weekly ruler goes from 5 AM to midnight
const RULER_START = 5 * 60;
const RULER_SPAN = 24 * 60 - RULER_START;
const RULER_TICKS = [
    { minutes: 6 * 60, label: '6 AM' },
    { minutes: 9 * 60, label: '9 AM' },
    { minutes: 12 * 60, label: '12 PM' },
    { minutes: 15 * 60, label: '3 PM' },
    { minutes: 18 * 60, label: '6 PM' },
    { minutes: 21 * 60, label: '9 PM' },
];

// One-tap schedules
const PRESETS = [
    { id: 'weekday-evenings', label: 'Weekday evenings', hint: '6–9 PM', days: ['sun', 'mon', 'tue', 'wed', 'thu'], start: '18:00', end: '21:00' },
    { id: 'weekend-mornings', label: 'Weekend mornings', hint: '10 AM–1 PM', days: ['fri', 'sat'], start: '10:00', end: '13:00' },
    { id: 'afternoons', label: 'Afternoons', hint: '3–5 PM', days: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu'], start: '15:00', end: '17:00' },
    { id: 'late-nights', label: 'Late nights', hint: '9–11 PM', days: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'], start: '21:00', end: '23:00' },
];

// Shared Tailwind / DaisyUI classes
const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const SELECT = 'select select-bordered select-sm bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';

// ---------------------------------------------------------------------
// B) HELPER FUNCTIONS (plain JavaScript, no React inside)
// ---------------------------------------------------------------------

const pad = (n) => String(n).padStart(2, '0');

// "18:30" -> 1110 (minutes since midnight). NaN if the text is not a time.
const timeToMin = (time) => {
    const match = /^(\d{2}):(\d{2})$/.exec(time ?? '');
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};

// 1110 -> "18:30"
const minToTime = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// "18:30" -> "6:30 PM"
const format12 = (time) => {
    const minutes = timeToMin(time);
    if (Number.isNaN(minutes)) return '--';
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 === 0 ? 12 : hour % 12}:${pad(minutes % 60)} ${hour >= 12 ? 'PM' : 'AM'}`;
};

// 90 -> "1.5", 120 -> "2"
const formatHours = (minutes) => {
    const hours = (minutes ?? 0) / 60;
    return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
};

// Every 30 minutes from 5:00 AM to 11:30 PM, plus 11:59 PM as the latest end
const TIME_OPTIONS = (() => {
    const list = [];
    for (let m = EARLIEST; m <= 23 * 60 + 30; m += 30) list.push(minToTime(m));
    list.push(minToTime(LATEST));
    return list;
})();

// Start times: anything that still leaves room for a 30 minute window
const startOptionsFor = (current) => {
    const list = TIME_OPTIONS.filter((t) => timeToMin(t) <= LATEST - MIN_MINUTES);
    return list.includes(current) || !current ? list : [current, ...list];
};
// End times: at least 30 minutes after the start
const endOptionsFor = (start, current) => {
    const list = TIME_OPTIONS.filter((t) => timeToMin(t) >= timeToMin(start) + MIN_MINUTES);
    return list.includes(current) || !current ? list : [current, ...list];
};

const emptyDays = () => Object.fromEntries(DAYS.map((d) => [d.key, []]));
const emptyAvailability = () => ({ teach: emptyDays(), learn: emptyDays(), sessionLength: 60, mode: 'Online', note: '' });

const slotMinutes = (slot) => {
    const diff = timeToMin(slot?.end) - timeToMin(slot?.start);
    return Number.isNaN(diff) ? 0 : Math.max(diff, 0);
};
const daySlots = (side, day) => side?.[day] ?? [];
const dayMinutes = (side, day) => daySlots(side, day).reduce((sum, slot) => sum + slotMinutes(slot), 0);
const sideMinutes = (side) => DAYS.reduce((sum, d) => sum + dayMinutes(side, d.key), 0);
const activeDays = (side) => DAYS.filter((d) => daySlots(side, d.key).length > 0).length;

// Do two windows share any time?
const slotsOverlap = (a, b) => timeToMin(a?.start) < timeToMin(b?.end) && timeToMin(b?.start) < timeToMin(a?.end);

// Does the same day have a GIVE window and a TAKE window at the same time?
const dayHasCrossOverlap = (availability, dayKey) =>
    daySlots(availability?.teach, dayKey).some((t) => daySlots(availability?.learn, dayKey).some((l) => slotsOverlap(t, l)));
const countCrossOverlapDays = (availability) => DAYS.filter((d) => dayHasCrossOverlap(availability, d.key)).length;

// Finds a free 1–2 hour window for the "Add time" button. null = no room.
const findFreeSlot = (slots) => {
    const taken = (slots ?? []).map((s) => [timeToMin(s?.start), timeToMin(s?.end)]);
    const isFree = (a, b) => taken.every(([ts, te]) => b <= ts || a >= te);
    const starts = [18 * 60, 16 * 60, 10 * 60, 8 * 60, 20 * 60, 14 * 60, 12 * 60, 6 * 60, 21 * 60];
    for (const length of [120, 60]) {
        for (const a of starts) {
            if (a + length <= LATEST && isFree(a, a + length)) return { start: minToTime(a), end: minToTime(a + length) };
        }
    }
    return null;
};

// Removes the temporary local ids and sorts each day by start time (what the server wants)
const stripSide = (side) =>
    Object.fromEntries(
        DAYS.map((d) => [
            d.key,
            [...daySlots(side, d.key)]
                .sort((a, b) => timeToMin(a?.start) - timeToMin(b?.start))
                .map((s) => ({ start: s?.start, end: s?.end })),
        ])
    );
const toPayload = (availability) => ({
    teach: stripSide(availability?.teach),
    learn: stripSide(availability?.learn),
    sessionLength: availability?.sessionLength,
    mode: availability?.mode,
    note: (availability?.note ?? '').trim(),
});
// A text version of the data, used to know if something changed
const serialize = (availability) => JSON.stringify(toPayload(availability));

// Checks the whole form. Returns { "teach.sat": "message", note: "message" } ({} = all good)
const validateAvailability = (availability) => {
    const errors = {};

    ['teach', 'learn'].forEach((sideKey) => {
        DAYS.forEach((d) => {
            const slots = daySlots(availability?.[sideKey], d.key);
            const key = `${sideKey}.${d.key}`;

            if (slots.length > MAX_SLOTS_PER_DAY) {
                errors[key] = `At most ${MAX_SLOTS_PER_DAY} time windows per day.`;
                return;
            }
            const bad = slots.find((s) => {
                const start = timeToMin(s?.start);
                const end = timeToMin(s?.end);
                return Number.isNaN(start) || Number.isNaN(end) || start < EARLIEST || end > LATEST || end - start < MIN_MINUTES;
            });
            if (bad) {
                errors[key] = `Each window needs to be at least ${MIN_MINUTES} minutes, between 5:00 AM and 11:59 PM.`;
                return;
            }
            const sorted = [...slots].sort((a, b) => timeToMin(a?.start) - timeToMin(b?.start));
            for (let i = 1; i < sorted.length; i += 1) {
                if (timeToMin(sorted[i]?.start) < timeToMin(sorted[i - 1]?.end)) {
                    errors[key] = 'Some time windows overlap. Please fix them.';
                    break;
                }
            }
        });
    });

    if ((availability?.note ?? '').trim().length > MAX_NOTE) errors.note = `Note can be at most ${MAX_NOTE} characters.`;
    return errors;
};

// Finds the logged-in student's email (hook first, then Firebase). Lowercase, "" if none.
const getLoggedInEmail = (roleInfo) => {
    const fromHook = roleInfo?.email ?? roleInfo?.user?.email ?? roleInfo?.dbUser?.email;
    if (fromHook) return String(fromHook).trim().toLowerCase();
    try {
        return (getAuth()?.currentUser?.email ?? '').trim().toLowerCase();
    } catch (error) {
        return '';
    }
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ?? error?.message ?? 'Something went wrong. Please try again.';

// NOTE: <ToastContainer /> must be added ONCE in your app (main.jsx or RootLayout).
const showToast = (type, message) => {
    const show = toast?.[type] ?? toast;
    show(message, { position: 'top-right', autoClose: 2600 });
};

// A friendly sentence about the week
const getInsight = (teachMin, learnMin, overlapDays) => {
    if (teachMin === 0 && learnMin === 0) return 'Pick a quick schedule below, or switch on the days you are free.';
    if (teachMin === 0) return 'Add times you can teach so other students can book you and you earn credits.';
    if (learnMin === 0) return 'Add times you can learn so teachers know when to offer you a session.';
    if (overlapDays > 0) return 'Some giving and taking times overlap. Move one of them so you are not double booked.';
    return 'Great! Students can see when to book you, and teachers can see when you can learn.';
};

// ---------------------------------------------------------------------
// C) PAGE CSS (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes ma-fade-up {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: none; }
  }
  .ma-row { animation: ma-fade-up 0.4s ease backwards; }
  /* bars in the weekly rhythm grow and move smoothly */
  .ma-bar { transition: left 0.35s ease, width 0.35s ease; }

  @media (prefers-reduced-motion: reduce) {
    .ma-row { animation: none; }
    .ma-bar { transition: none; }
  }
`;

// ---------------------------------------------------------------------
// D) TINY REUSABLE PIECES (each one has exactly ONE visual job)
// ---------------------------------------------------------------------

// One number card in the hero
function StatPill({ label, value, hint, color }) {
    return (
        <div className="rounded-2xl p-4" style={{ backgroundColor: color, color: INK }}>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
            <p className="mt-1 text-3xl font-extrabold leading-none">{value}</p>
            <p className="mt-1 text-xs opacity-70">{hint}</p>
        </div>
    );
}

// On / off switch (no extra library)
function Switch({ checked, onChange, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange?.(!checked)}
            className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
            style={{ backgroundColor: checked ? ACCENT : '#d9dce3' }}
        >
            <span
                className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all"
                style={{ left: checked ? 22 : 2 }}
            />
        </button>
    );
}

// A time bar on the weekly ruler
function RhythmBar({ slot, lane, color, border }) {
    const start = timeToMin(slot?.start);
    const end = timeToMin(slot?.end);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;

    const left = Math.min(Math.max(((start - RULER_START) / RULER_SPAN) * 100, 0), 100);
    const width = Math.max(((end - start) / RULER_SPAN) * 100, 1.5);

    return (
        <span
            className="ma-bar absolute h-3.5 rounded-full"
            title={`${format12(slot?.start)} – ${format12(slot?.end)}`}
            style={{
                left: `${left}%`,
                width: `${Math.min(width, 100 - left)}%`,
                top: lane === 'teach' ? 4 : 20,
                backgroundColor: color,
                border: `1.5px solid ${border}`,
            }}
        />
    );
}

// ---------------------------------------------------------------------
// E) AvailabilityApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class AvailabilityApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async getAvailability() {
        const res = await this.http.get(`/availability/${this.email}`);
        return res?.data ?? null;
    }

    async saveAvailability(payload) {
        const res = await this.http.put(`/availability/${this.email}`, payload);
        return res?.data ?? null;
    }

    async resetAvailability() {
        const res = await this.http.delete(`/availability/${this.email}`);
        return res?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// F) MyAvailabilityView — the class component that draws the page
// ---------------------------------------------------------------------
class MyAvailabilityView extends Component {
    constructor(props) {
        super(props);

        this.api = new AvailabilityApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.idCounter = 1; // gives every time window a temporary id (React needs keys)

        this.state = {
            availability: emptyAvailability(), // what the student is editing right now
            savedSnapshot: serialize(emptyAvailability()), // text copy of what is saved on the server
            loading: true,
            loadError: '',
            saving: false,
            activeSide: 'teach',   // "teach" or "learn"
            errors: {},            // validation messages
            confirm: null,         // { title, text, confirmLabel, danger, action } for the "are you sure?" box
            confirming: false,
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        this.loadPage();
    }

    componentWillUnmount() {
        this.isAlive = false;
    }

    safeSetState = (update) => {
        if (this.isAlive) this.setState(update);
    };

    // ---------- converting data ----------
    makeId = () => {
        this.idCounter += 1;
        return `slot-${this.idCounter}`;
    };

    // Server data -> editable data (adds temporary ids, fills missing days)
    toLocal = (data) => {
        const side = (input) =>
            Object.fromEntries(
                DAYS.map((d) => [
                    d.key,
                    (Array.isArray(input?.[d.key]) ? input[d.key] : []).map((s) => ({
                        id: this.makeId(),
                        start: s?.start ?? '18:00',
                        end: s?.end ?? '19:00',
                    })),
                ])
            );
        return {
            teach: side(data?.teach),
            learn: side(data?.learn),
            sessionLength: SESSION_LENGTHS.includes(Number(data?.sessionLength)) ? Number(data.sessionLength) : 60,
            mode: MODES.some((m) => m.value === data?.mode) ? data.mode : 'Online',
            note: data?.note ?? '',
        };
    };

    // ---------- loading ----------
    loadPage = async () => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }

        this.safeSetState({ loading: true, loadError: '' });
        try {
            const data = await this.api.getAvailability();
            const availability = this.toLocal(data);
            this.safeSetState({ availability, savedSnapshot: serialize(availability), loading: false });
        } catch (error) {
            this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    // True when the student changed something that is not saved yet
    isDirty = () => serialize(this.state.availability) !== this.state.savedSnapshot;

    // ---------- editing ----------
    setSide = (side) => this.setState({ activeSide: side });

    // Runs "change" on one side's days and clears old error messages
    updateSide = (side, change) => {
        this.setState((prev) => ({
            availability: { ...prev.availability, [side]: change(prev?.availability?.[side] ?? emptyDays()) },
            errors: {},
        }));
    };

    setPref = (field, value) => {
        this.setState((prev) => ({ availability: { ...prev.availability, [field]: value }, errors: {} }));
    };

    // Switch a day on (adds a default window) or off (removes its windows)
    toggleDay = (side, day, on) => {
        this.updateSide(side, (days) => {
            if (!on) return { ...days, [day]: [] };
            const free = findFreeSlot(days?.[day]);
            return free ? { ...days, [day]: [{ id: this.makeId(), ...free }] } : days;
        });
    };

    addSlot = (side, day) => {
        const free = findFreeSlot(daySlots(this.state.availability?.[side], day));
        if (daySlots(this.state.availability?.[side], day).length >= MAX_SLOTS_PER_DAY) {
            showToast('warning', `You can add at most ${MAX_SLOTS_PER_DAY} time windows per day`);
            return;
        }
        if (!free) {
            showToast('warning', 'There is no free time left on this day');
            return;
        }
        this.updateSide(side, (days) => ({ ...days, [day]: [...daySlots(days, day), { id: this.makeId(), ...free }] }));
    };

    updateSlot = (side, day, id, field, value) => {
        this.updateSide(side, (days) => ({
            ...days,
            [day]: daySlots(days, day).map((slot) => {
                if (slot?.id !== id) return slot;
                const next = { ...slot, [field]: value };
                // If the start moved past the end, push the end to 1 hour later
                if (field === 'start' && timeToMin(next.end) < timeToMin(value) + MIN_MINUTES) {
                    next.end = minToTime(Math.min(timeToMin(value) + 60, LATEST));
                }
                return next;
            }),
        }));
    };

    removeSlot = (side, day, id) => {
        this.updateSide(side, (days) => ({ ...days, [day]: daySlots(days, day).filter((slot) => slot?.id !== id) }));
    };

    // Adds a preset (for example "Weekday evenings") to the active side, skipping clashes
    applyPreset = (preset) => {
        const side = this.state.activeSide;
        const days = this.state.availability?.[side] ?? emptyDays();
        const next = { ...days };
        let added = 0;

        // Work out the new week FIRST (so we know how many days were added)...
        preset.days.forEach((day) => {
            const current = daySlots(days, day);
            const candidate = { start: preset.start, end: preset.end };
            const clash = current.some((slot) => slotsOverlap(slot, candidate));
            if (!clash && current.length < MAX_SLOTS_PER_DAY) {
                next[day] = [...current, { id: this.makeId(), ...candidate }];
                added += 1;
            }
        });

        // ...then save it and tell the student what happened
        if (added > 0) this.updateSide(side, () => next);
        showToast(added > 0 ? 'success' : 'warning', added > 0 ? `${preset.label} added` : 'Those times are already taken');
    };

    // ---------- "are you sure?" box ----------
    askConfirm = (config) => this.setState({ confirm: config });

    closeConfirm = () => {
        if (!this.state.confirming) this.setState({ confirm: null });
    };

    runConfirm = async () => {
        const action = this.state.confirm?.action;
        if (!action) return;
        this.setState({ confirming: true });
        try {
            await action();
        } finally {
            this.safeSetState({ confirm: null, confirming: false });
        }
    };

    // Copy one day's windows to every other day (replaces them)
    askCopyDay = (side, day) => {
        const dayLabel = DAYS.find((d) => d.key === day)?.label ?? day;
        this.askConfirm({
            title: `Copy ${dayLabel} to all days?`,
            text: `Every other day of "${SIDES[side].label}" will get the same times as ${dayLabel}. Their current times will be replaced.`,
            confirmLabel: 'Yes, copy',
            action: () =>
                this.updateSide(side, (days) => {
                    const source = daySlots(days, day);
                    return Object.fromEntries(
                        DAYS.map((d) => [d.key, d.key === day ? source : source.map((s) => ({ ...s, id: this.makeId() }))])
                    );
                }),
        });
    };

    // Clear one side
    askClearSide = (side) => {
        this.askConfirm({
            title: `Clear "${SIDES[side].label}"?`,
            text: 'All days and times on this side will be removed. You can still discard the change before saving.',
            confirmLabel: 'Yes, clear',
            danger: true,
            action: () => this.updateSide(side, () => emptyDays()),
        });
    };

    // Copy the other side's whole week into this one
    askCopyFromOther = (side) => {
        const other = side === 'teach' ? 'learn' : 'teach';
        this.askConfirm({
            title: `Copy from "${SIDES[other].label}"?`,
            text: `Your "${SIDES[side].label}" times will be replaced by the times of "${SIDES[other].label}".`,
            confirmLabel: 'Yes, copy',
            action: () =>
                this.updateSide(side, () =>
                    Object.fromEntries(
                        DAYS.map((d) => [d.key, daySlots(this.state.availability?.[other], d.key).map((s) => ({ ...s, id: this.makeId() }))])
                    )
                ),
        });
    };

    // Throw away unsaved changes
    askDiscard = () => {
        this.askConfirm({
            title: 'Discard your changes?',
            text: 'Your availability goes back to the last saved version.',
            confirmLabel: 'Yes, discard',
            danger: true,
            action: () => this.loadPage(),
        });
    };

    // Delete everything on the server
    askResetAll = () => {
        this.askConfirm({
            title: 'Delete all availability?',
            text: 'Both your giving and taking times, your preferences and your note will be deleted.',
            confirmLabel: 'Yes, delete all',
            danger: true,
            action: async () => {
                try {
                    const data = await this.api.resetAvailability();
                    const availability = this.toLocal(data);
                    this.safeSetState({ availability, savedSnapshot: serialize(availability), errors: {} });
                    showToast('success', 'Availability deleted');
                } catch (error) {
                    showToast('error', getErrorMessage(error));
                }
            },
        });
    };

    // ---------- save ----------
    handleSave = async () => {
        const errors = validateAvailability(this.state.availability);
        if (Object.keys(errors).length > 0) {
            // Jump to the side that has the first problem so the student sees it
            const firstKey = Object.keys(errors).find((k) => k.includes('.')) ?? '';
            const sideWithError = firstKey.split('.')[0];
            this.setState({ errors, ...(SIDES[sideWithError] ? { activeSide: sideWithError } : {}) });
            showToast('error', 'Please fix the highlighted times first');
            return;
        }

        this.setState({ saving: true });
        try {
            const data = await this.api.saveAvailability(toPayload(this.state.availability));
            const availability = this.toLocal(data);
            this.safeSetState({ availability, savedSnapshot: serialize(availability), saving: false, errors: {} });
            showToast('success', 'Availability saved');
        } catch (error) {
            this.safeSetState({ saving: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero: title + numbers ----
    renderHero() {
        const { availability } = this.state;
        const teachMin = sideMinutes(availability?.teach);
        const learnMin = sideMinutes(availability?.learn);
        const overlapDays = countCrossOverlapDays(availability);

        return (
            <section className={`relative overflow-hidden ${CARD} p-6 md:p-8`}>
                <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-12 h-44 w-44 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.sky }} />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-1/4 h-44 w-44 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.pink }} />
                <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.mint }} />

                <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
                    <div>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-600 backdrop-blur">
                            <FaRegClock size={11} /> Weekly schedule
                        </p>
                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">My Availability</h1>
                        <p className="mt-2 max-w-md text-sm text-gray-600">
                            Tell other students when you can give tuition and when you can take tuition. All times are in Bangladesh Time (GMT+6).
                        </p>
                        <p className="mt-4 max-w-md rounded-2xl bg-white/80 px-4 py-3 text-sm font-medium text-gray-700 backdrop-blur">
                            {getInsight(teachMin, learnMin, overlapDays)}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <StatPill label="Giving" value={`${formatHours(teachMin)}h`} hint="per week" color={PALETTE.lavender} />
                        <StatPill label="Taking" value={`${formatHours(learnMin)}h`} hint="per week" color={PALETTE.pink} />
                        <StatPill label="Teaching days" value={activeDays(availability?.teach)} hint="out of 7" color={PALETTE.mint} />
                        <StatPill label="Learning days" value={activeDays(availability?.learn)} hint="out of 7" color={PALETTE.sky} />
                    </div>
                </div>
            </section>
        );
    }

    // ---- Weekly rhythm: the whole week on one ruler, two lanes per day ----
    renderRhythm() {
        const { availability } = this.state;
        const todayKey = JS_DAY_TO_KEY[new Date().getDay()];
        const overlapDays = countCrossOverlapDays(availability);
        const pct = (minutes) => ((minutes - RULER_START) / RULER_SPAN) * 100;

        return (
            <section className={`${CARD} p-5 md:p-6`}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="flex items-center gap-2 text-base font-bold text-gray-900">
                            <FaRegCalendarAlt style={{ color: ACCENT }} /> Your weekly rhythm
                        </h3>
                        <p className="text-xs text-gray-500">Top bar = giving tuition · bottom bar = taking tuition</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-3 w-5 rounded-full" style={{ backgroundColor: PALETTE.lavender, border: `1.5px solid ${BORDER_TEACH}` }} /> Give
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-3 w-5 rounded-full" style={{ backgroundColor: PALETTE.pink, border: `1.5px solid ${BORDER_LEARN}` }} /> Take
                        </span>
                    </div>
                </div>

                {/* Hour labels */}
                <div className="flex">
                    <div className="w-14 shrink-0" />
                    <div className="relative mb-1 h-4 flex-1">
                        {RULER_TICKS.map((tick) => (
                            <span key={tick.minutes} className="absolute -translate-x-1/2 text-[10px] font-medium text-gray-400" style={{ left: `${pct(tick.minutes)}%` }}>
                                {tick.label}
                            </span>
                        ))}
                    </div>
                </div>

                {/* One row per day */}
                <ul className="space-y-1.5">
                    {DAYS.map((day) => {
                        const isToday = day.key === todayKey;
                        const clash = dayHasCrossOverlap(availability, day.key);
                        return (
                            <li key={day.key} className="flex items-center">
                                <div className="flex w-14 shrink-0 items-center gap-1 pr-2">
                                    <span className="text-xs font-bold" style={{ color: isToday ? ACCENT : '#4b5563' }}>{day.short}</span>
                                    {clash && (
                                        <FaExclamationTriangle size={10} className="text-amber-500" title="Giving and taking overlap on this day" aria-label="Giving and taking overlap on this day" />
                                    )}
                                </div>
                                <div className="relative h-9 flex-1 overflow-hidden rounded-xl" style={{ backgroundColor: isToday ? '#f3f4ff' : '#f8f9fb' }}>
                                    {/* faint hour lines */}
                                    {RULER_TICKS.map((tick) => (
                                        <span key={tick.minutes} className="absolute inset-y-0 w-px bg-gray-200/70" style={{ left: `${pct(tick.minutes)}%` }} />
                                    ))}
                                    {daySlots(availability?.teach, day.key).map((slot) => (
                                        <RhythmBar key={slot.id} slot={slot} lane="teach" color={PALETTE.lavender} border={BORDER_TEACH} />
                                    ))}
                                    {daySlots(availability?.learn, day.key).map((slot) => (
                                        <RhythmBar key={slot.id} slot={slot} lane="learn" color={PALETTE.pink} border={BORDER_LEARN} />
                                    ))}
                                </div>
                            </li>
                        );
                    })}
                </ul>

                {overlapDays > 0 && (
                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
                        <FaExclamationTriangle size={12} className="mt-0.5 shrink-0" />
                        You give and take tuition at the same time on {overlapDays} {overlapDays === 1 ? 'day' : 'days'}. You can still save, but you may get double booked.
                    </p>
                )}
            </section>
        );
    }

    // ---- Sliding switch: Giving | Taking ----
    renderSideSwitch() {
        const { activeSide, availability } = this.state;

        return (
            <div className="relative grid grid-cols-2 rounded-2xl bg-gray-100 p-1" role="tablist" aria-label="Choose giving or taking tuition">
                <span
                    aria-hidden="true"
                    className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl shadow-sm transition-transform duration-300 ease-out"
                    style={{
                        transform: activeSide === 'teach' ? 'translateX(0)' : 'translateX(100%)',
                        backgroundImage: `linear-gradient(120deg, ${SIDES[activeSide].color}, ${SIDES[activeSide].color2})`,
                    }}
                />
                {['teach', 'learn'].map((side) => {
                    const meta = SIDES[side];
                    const Icon = meta.icon;
                    const selected = activeSide === side;
                    return (
                        <button
                            key={side}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => this.setSide(side)}
                            className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition-colors ${selected ? '' : 'text-gray-500 hover:text-gray-800'}`}
                            style={selected ? { color: INK } : undefined}
                        >
                            <Icon size={14} /> {meta.label}
                            <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">{formatHours(sideMinutes(availability?.[side]))}h</span>
                        </button>
                    );
                })}
            </div>
        );
    }

    // ---- Quick schedules + copy / clear ----
    renderQuickTools() {
        const { activeSide } = this.state;
        const meta = SIDES[activeSide];

        return (
            <section className={`${CARD} p-5`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-bold text-gray-900">
                        <FaMagic style={{ color: ACCENT }} /> Quick schedules
                        <span className="text-xs font-normal text-gray-400">· {meta.hint}</span>
                    </p>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => this.askCopyFromOther(activeSide)} className="btn btn-xs btn-ghost">
                            <FaCopy size={10} /> Copy from {SIDES[activeSide === 'teach' ? 'learn' : 'teach'].short.toLowerCase()}
                        </button>
                        <button type="button" onClick={() => this.askClearSide(activeSide)} className="btn btn-xs btn-ghost text-red-600">
                            <FaTrashAlt size={10} /> Clear
                        </button>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => this.applyPreset(preset)}
                            className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-sm"
                            style={{ backgroundColor: meta.color, color: INK }}
                        >
                            + {preset.label} <span className="opacity-60">· {preset.hint}</span>
                        </button>
                    ))}
                </div>
            </section>
        );
    }

    // ---- One side's 7 day editor ----
    renderDayEditor() {
        const { activeSide, availability, errors } = this.state;
        const side = availability?.[activeSide];
        const meta = SIDES[activeSide];

        return (
            <section className={`${CARD} p-3 md:p-5`}>
                <ul className="divide-y divide-gray-100">
                    {DAYS.map((day, index) => {
                        const slots = daySlots(side, day.key);
                        const on = slots.length > 0;
                        const error = errors?.[`${activeSide}.${day.key}`];

                        return (
                            <li key={`${activeSide}-${day.key}`} className="ma-row py-4" style={{ animationDelay: `${index * 40}ms` }}>
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                                    {/* Day name + switch */}
                                    <div className="flex w-full items-center gap-3 sm:w-44 sm:shrink-0">
                                        <Switch checked={on} onChange={(value) => this.toggleDay(activeSide, day.key, value)} label={`${day.label} available`} />
                                        <div>
                                            <p className="text-sm font-bold text-gray-900">{day.label}</p>
                                            <p className="text-xs text-gray-400">{on ? `${formatHours(dayMinutes(side, day.key))}h total` : 'Not available'}</p>
                                        </div>
                                    </div>

                                    {/* Time windows */}
                                    <div className="min-w-0 flex-1 space-y-2">
                                        {slots.map((slot) => (
                                            <div key={slot.id} className="flex flex-wrap items-center gap-2 rounded-2xl p-2" style={{ backgroundColor: `${meta.color}55` }}>
                                                <select
                                                    value={slot.start}
                                                    onChange={(e) => this.updateSlot(activeSide, day.key, slot.id, 'start', e.target.value)}
                                                    aria-label={`${day.label} start time`}
                                                    className={SELECT}
                                                >
                                                    {startOptionsFor(slot.start).map((t) => <option key={t} value={t}>{format12(t)}</option>)}
                                                </select>
                                                <span className="text-xs font-semibold text-gray-500">to</span>
                                                <select
                                                    value={slot.end}
                                                    onChange={(e) => this.updateSlot(activeSide, day.key, slot.id, 'end', e.target.value)}
                                                    aria-label={`${day.label} end time`}
                                                    className={SELECT}
                                                >
                                                    {endOptionsFor(slot.start, slot.end).map((t) => <option key={t} value={t}>{format12(t)}</option>)}
                                                </select>
                                                <span className="hidden text-xs text-gray-500 sm:inline">{formatHours(slotMinutes(slot))}h</span>
                                                <button
                                                    type="button"
                                                    onClick={() => this.removeSlot(activeSide, day.key, slot.id)}
                                                    aria-label={`Remove this ${day.label} time`}
                                                    className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-white hover:text-red-600"
                                                >
                                                    <FaTimes size={12} />
                                                </button>
                                            </div>
                                        ))}

                                        {on && (
                                            <div className="flex flex-wrap gap-2">
                                                <button type="button" onClick={() => this.addSlot(activeSide, day.key)} disabled={slots.length >= MAX_SLOTS_PER_DAY} className="btn btn-xs btn-ghost">
                                                    <FaPlus size={10} /> Add time
                                                </button>
                                                <button type="button" onClick={() => this.askCopyDay(activeSide, day.key)} className="btn btn-xs btn-ghost">
                                                    <FaCopy size={10} /> Copy to all days
                                                </button>
                                            </div>
                                        )}

                                        {error && <p className="text-xs text-red-500">{error}</p>}
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </section>
        );
    }

    // ---- Preferences: session length, mode, note ----
    renderPreferences() {
        const { availability, errors } = this.state;
        const note = availability?.note ?? '';

        return (
            <section className={`${CARD} space-y-6 p-5 md:p-6`}>
                <div>
                    <h3 className="text-base font-bold text-gray-900">Session preferences</h3>
                    <p className="text-xs text-gray-500">These apply to both giving and taking tuition.</p>
                </div>

                <div>
                    <p className="mb-2 text-sm font-semibold text-gray-700">Preferred session length</p>
                    <div className="flex flex-wrap gap-2">
                        {SESSION_LENGTHS.map((minutes) => {
                            const selected = availability?.sessionLength === minutes;
                            return (
                                <button
                                    key={minutes}
                                    type="button"
                                    onClick={() => this.setPref('sessionLength', minutes)}
                                    aria-pressed={selected}
                                    className="rounded-xl border-2 px-4 py-2 text-sm font-bold transition"
                                    style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? PALETTE.lavender : 'white', color: INK }}
                                >
                                    {minutes} min
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <p className="mb-2 text-sm font-semibold text-gray-700">How do you prefer to meet?</p>
                    <div className="grid grid-cols-3 gap-2 sm:max-w-md">
                        {MODES.map((mode) => {
                            const Icon = mode.icon;
                            const selected = availability?.mode === mode.value;
                            return (
                                <button
                                    key={mode.value}
                                    type="button"
                                    onClick={() => this.setPref('mode', mode.value)}
                                    aria-pressed={selected}
                                    className="flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-bold transition"
                                    style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? PALETTE.mint : 'white', color: INK }}
                                >
                                    <Icon size={14} /> {mode.value}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <label className="block">
                    <span className="mb-1 flex justify-between text-sm font-semibold text-gray-700">
                        Note for other students <span className="text-xs font-normal text-gray-400">{note.length}/{MAX_NOTE}</span>
                    </span>
                    <textarea
                        rows={3}
                        value={note}
                        onChange={(e) => this.setPref('note', e.target.value)}
                        placeholder="e.g. I am free after 6 PM on weekdays. Exams in the second week of the month."
                        className={TEXTAREA}
                    />
                    {errors?.note && <span className="text-xs text-red-500">{errors.note}</span>}
                </label>

                <div className="border-t border-gray-100 pt-4">
                    <button type="button" onClick={this.askResetAll} className="btn btn-sm btn-outline border-red-200 text-red-600 hover:border-red-600 hover:bg-red-600 hover:text-white">
                        <FaTrashAlt size={12} /> Delete all availability
                    </button>
                </div>
            </section>
        );
    }

    // ---- Floating save bar (only when something changed) ----
    renderSaveBar() {
        if (!this.isDirty()) return null;
        const { saving } = this.state;

        return (
            <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
                <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-xl">
                    <p className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                        <span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ backgroundColor: ACCENT }} /> Unsaved changes
                    </p>
                    <div className="flex gap-2">
                        <button type="button" onClick={this.askDiscard} disabled={saving} className="btn btn-sm btn-ghost">
                            <FaUndo size={11} /> Discard
                        </button>
                        <button type="button" onClick={this.handleSave} disabled={saving} className="btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700">
                            {saving ? <span className="loading loading-spinner loading-xs" /> : <FaSave size={12} />} Save availability
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ---- One "Are you sure?" box used for every risky action ----
    renderConfirmModal() {
        const { confirm, confirming } = this.state;
        if (!confirm) return null;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true">
                <div className="modal-box bg-white">
                    <h3 className="text-lg font-bold text-gray-900">{confirm.title}</h3>
                    <p className="py-3 text-sm text-gray-600">{confirm.text}</p>
                    <div className="modal-action">
                        <button type="button" onClick={this.closeConfirm} disabled={confirming} className="btn btn-sm btn-ghost">Cancel</button>
                        <button
                            type="button"
                            onClick={this.runConfirm}
                            disabled={confirming}
                            className={`btn btn-sm border-0 text-white ${confirm.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            {confirming && <span className="loading loading-spinner loading-xs" />} {confirm.confirmLabel}
                        </button>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={this.closeConfirm} />
            </div>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        // 1) First load in progress
        if (loading) return <Loading message="Loading your availability..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load your availability</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={this.loadPage} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">
                        Try again
                    </button>
                </div>
            );
        }

        // 3) Normal page (extra space at the bottom so the save bar never covers content)
        return (
            <div className={`mx-auto max-w-5xl space-y-6 ${this.isDirty() ? 'pb-24' : ''}`}>
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderRhythm()}
                {this.renderSideSwitch()}
                {this.renderQuickTools()}
                {this.renderDayEditor()}
                {this.renderPreferences()}
                {this.renderSaveBar()}
                {this.renderConfirmModal()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function MyAvailability() {
    const axiosSecure = useAxiosSecure();
    const roleInfo = useUserRole() ?? {};

    // Wait until we know who is logged in
    if (roleInfo?.roleLoading) return <Loading message="Loading your availability..." />;

    return <MyAvailabilityView axiosSecure={axiosSecure} email={getLoggedInEmail(roleInfo)} />;
}