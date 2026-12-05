// src/Pages/Dashboard/User/SessionRequest.jsx
// =====================================================================
//  LEARN&SHARE — SESSION REQUEST & DETAILS PAGE  (class-based component)
// =====================================================================
//  What the student can do here:
//    1. CHOOSE a student to learn from (only registered users from the
//       "users" collection, best skill matches first)
//    2. PLAN the session: topic, learning objectives, preferred date,
//       time, length and online / in-person, then send the request
//    3. TRACK every request: status, schedule and meeting information
//       (link / place / note) once the teacher accepts
//
//  DESIGN IDEA — "REQUEST JOURNEY":
//    Every request travels through three stops:
//        Requested  ->  Confirmed  ->  Completed
//    A small journey tracker shows exactly where each request is.
//    A declined or cancelled request ends its journey in pink.
//    Colours: pending = sky, accepted = mint, completed = lavender,
//    declined / cancelled = pink (your palette).
//
//  File map:
//    A) Imports + settings        D) Tiny reusable pieces
//    B) Helper functions          E) SessionRequestApi (server calls only)
//    C) Page CSS                  F) SessionRequestView (the class component)
//                                 G) SessionRequest (export, hands hooks to the class)
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks and passes results to the class
//  as props (same idea as the My Profile page).
//
//  Times are Bangladesh Time (GMT+6). The page refreshes your requests
//  every 30 seconds, so you see "accepted" without reloading.
// =====================================================================

import React, { Component } from 'react';
import { toast } from 'react-toastify';
import { getAuth } from 'firebase/auth';
import { useNavigate, useParams } from 'react-router';
import {
    FaSearch,
    FaTimes,
    FaCheck,
    FaPaperPlane,
    FaCoins,
    FaVideo,
    FaMapMarkerAlt,
    FaGlobe,
    FaRegClock,
    FaStar,
    FaExternalLinkAlt,
    FaUserFriends,
    FaRegCalendarAlt,
    FaChevronRight,
} from 'react-icons/fa';

// Hooks you already have (change the paths if your folders are different)
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useUserRole from '../../../Hooks/useUserRole';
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
const ACCENT = '#6c72e8';   // stronger lavender-blue for focus and progress

const AVATARS = { male: boyImg, female: girlImg };

// What each status looks like
const STATUS_META = {
    pending: { label: 'Pending', color: PALETTE.sky },
    accepted: { label: 'Accepted', color: PALETTE.mint },
    completed: { label: 'Completed', color: PALETTE.lavender },
    rejected: { label: 'Declined', color: PALETTE.pink },
    cancelled: { label: 'Cancelled', color: PALETTE.pink },
};

// Filter chips above "My requests"
const FILTERS = [
    { key: 'all', label: 'All', test: () => true },
    { key: 'pending', label: 'Pending', test: (s) => s?.status === 'pending' },
    { key: 'accepted', label: 'Accepted', test: (s) => s?.status === 'accepted' },
    { key: 'completed', label: 'Completed', test: (s) => s?.status === 'completed' },
    { key: 'closed', label: 'Declined / cancelled', test: (s) => ['rejected', 'cancelled'].includes(s?.status) },
];

// MUST match the backend lists
const DURATIONS = [30, 45, 60, 90, 120];
const MODES = [
    { value: 'Online', icon: FaGlobe },
    { value: 'In-person', icon: FaMapMarkerAlt },
];
const CREDIT_COST = 5;
const MAX_DAYS_AHEAD = 60;
const POLL_MS = 30000; // refresh requests every 30 seconds

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_NAMES = { sat: 'Saturday', sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday' };
const WEEK_ORDER = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

const EMPTY_FORM = { topic: '', objectives: '', date: '', startTime: '18:00', durationMinutes: 60, mode: 'Online' };

// Shared Tailwind / DaisyUI classes
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const SELECT = 'select select-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';
const PRIMARY_BTN = 'btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700';

// ---------------------------------------------------------------------
// B) HELPER FUNCTIONS (plain JavaScript)
// ---------------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
const timeToMin = (time) => {
    const match = /^(\d{2}):(\d{2})$/.exec(time ?? '');
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};
const minToTime = (minutes) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

// "18:30" -> "6:30 PM"
const format12 = (time) => {
    const minutes = timeToMin(time);
    if (Number.isNaN(minutes)) return '--';
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 === 0 ? 12 : hour % 12}:${pad(minutes % 60)} ${hour >= 12 ? 'PM' : 'AM'}`;
};

// "18:00" + 60 -> "6:00 PM – 7:00 PM"
const formatRange = (start, durationMinutes) =>
    `${format12(start)} – ${format12(minToTime(timeToMin(start) + (durationMinutes ?? 60)))}`;

// "2026-12-10" -> "Thu, 10 Dec 2026"
const formatDateLong = (date) => {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    if (!y || !m || !d) return '-';
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
        timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    });
};

// Today (Bangladesh) plus N days, as "YYYY-MM-DD"
const bdDate = (plusDays = 0) =>
    new Date(Date.now() + 6 * 3600 * 1000 + plusDays * 86400000).toISOString().slice(0, 10);

// "2026-12-10" -> "thu"
const dayKeyOf = (date) => {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    return y ? DAY_KEYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] : '';
};

// "2026-12-10" + "18:30" -> real Date (Bangladesh Time)
const toStartDate = (date, time) => new Date(`${date}T${time}:00+06:00`);

// Start times for the select: every 30 minutes, 5:00 AM to 10:30 PM
const START_OPTIONS = (() => {
    const list = [];
    for (let m = 5 * 60; m <= 22 * 60 + 30; m += 30) list.push(minToTime(m));
    return list;
})();

// When was something last updated, in words ("5 min ago")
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

// Checks the request form. Returns an object of messages ({} = all good).
const validateForm = (form) => {
    const errors = {};
    const topic = (form?.topic ?? '').trim();
    const objectives = (form?.objectives ?? '').trim();

    if (topic.length < 2 || topic.length > 60) errors.topic = 'Topic must be 2 to 60 characters.';
    if (objectives.length < 10) errors.objectives = 'Please describe what you want to learn (at least 10 characters).';
    if (objectives.length > 500) errors.objectives = 'Learning objectives can be at most 500 characters.';

    if (!form?.date) {
        errors.date = 'Please choose a date.';
    } else {
        const start = toStartDate(form.date, form.startTime);
        if (Number.isNaN(start.getTime())) errors.date = 'That date does not exist.';
        else if (start.getTime() < Date.now() + 30 * 60000) errors.date = 'Choose a time at least 30 minutes from now.';
        else if (start.getTime() > Date.now() + MAX_DAYS_AHEAD * 86400000) errors.date = `You can plan at most ${MAX_DAYS_AHEAD} days ahead.`;
    }
    if (timeToMin(form?.startTime) + (form?.durationMinutes ?? 60) > 24 * 60) {
        errors.startTime = 'The session must end before midnight.';
    }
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
    show(message, { position: 'top-right', autoClose: 3200 });
};

// Where is this request on its journey? Gives 2 or 3 steps with a state each.
const getJourney = (status) => {
    const requested = { label: 'Requested', state: 'done' };
    switch (status) {
        case 'accepted':
            return [requested, { label: 'Confirmed', state: 'done' }, { label: 'Completed', state: 'current' }];
        case 'completed':
            return [requested, { label: 'Confirmed', state: 'done' }, { label: 'Completed', state: 'done' }];
        case 'rejected':
            return [requested, { label: 'Declined', state: 'failed' }];
        case 'cancelled':
            return [requested, { label: 'Cancelled', state: 'failed' }];
        default: // pending
            return [requested, { label: 'Confirmed', state: 'current' }, { label: 'Completed', state: 'todo' }];
    }
};

// ---------------------------------------------------------------------
// C) PAGE CSS (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes sr-fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: none; }
  }
  .sr-card { animation: sr-fade-up 0.45s ease backwards; }

  @media (prefers-reduced-motion: reduce) {
    .sr-card { animation: none; }
  }
`;

// ---------------------------------------------------------------------
// D) TINY REUSABLE PIECES (each one has exactly ONE visual job)
// ---------------------------------------------------------------------

function Avatar({ gender, name, size = 44 }) {
    const src = AVATARS?.[gender];
    const style = { width: size, height: size };
    return src ? (
        <img src={src} alt={name ?? 'Student'} style={style} className="shrink-0 rounded-full object-cover" />
    ) : (
        <span
            style={{ ...style, backgroundColor: PALETTE.lavender, color: INK, fontSize: size * 0.4 }}
            className="flex shrink-0 items-center justify-center rounded-full font-bold"
        >
            {name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
        </span>
    );
}

function StatusChip({ status }) {
    const meta = STATUS_META?.[status] ?? STATUS_META.pending;
    return (
        <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: meta.color, color: INK }}>
            {meta.label}
        </span>
    );
}

// The 3-stop journey: Requested -> Confirmed -> Completed
function JourneyTracker({ status }) {
    const steps = getJourney(status);
    return (
        <ol className="flex items-start" aria-label={`Request status: ${STATUS_META?.[status]?.label ?? status}`}>
            {steps.map((step, i) => {
                const style =
                    step.state === 'done'
                        ? { backgroundColor: ACCENT, color: 'white' }
                        : step.state === 'current'
                        ? { backgroundColor: STATUS_META?.[status]?.color ?? PALETTE.sky, color: INK, boxShadow: `0 0 0 4px ${ACCENT}22` }
                        : step.state === 'failed'
                        ? { backgroundColor: PALETTE.pink, color: INK }
                        : { backgroundColor: '#eceef3', color: '#9ca3af' };
                return (
                    <React.Fragment key={step.label}>
                        <li className="flex w-16 flex-col items-center gap-1">
                            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${step.state === 'current' ? 'animate-pulse' : ''}`} style={style}>
                                {step.state === 'done' ? <FaCheck size={11} /> : step.state === 'failed' ? <FaTimes size={11} /> : i + 1}
                            </span>
                            <span className="text-center text-[11px] font-semibold text-gray-600">{step.label}</span>
                        </li>
                        {i < steps.length - 1 && (
                            <span
                                className="mt-3.5 h-0.5 flex-1 rounded-full"
                                style={{ backgroundColor: step.state === 'done' ? ACCENT : '#e5e7eb' }}
                            />
                        )}
                    </React.Fragment>
                );
            })}
        </ol>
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

// One student in the "choose" grid
function StudentCard({ student, selected, index, onSelect }) {
    const days = WEEK_ORDER.filter((d) => (student?.teachAvailability?.[d] ?? []).length > 0);
    const matched = (student?.matchedSkills ?? []).map((s) => String(s).toLowerCase());
    const subtitle = [student?.university, student?.department].filter(Boolean).join(' · ');

    return (
        <li
            className={`sr-card ${CARD} flex flex-col gap-3 p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-md`}
            style={{ animationDelay: `${Math.min(index ?? 0, 8) * 50}ms`, outline: selected ? `2px solid ${ACCENT}` : 'none' }}
        >
            <div className="flex items-center gap-3">
                <Avatar gender={student?.gender} name={student?.name} size={48} />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-gray-900">{student?.name}</p>
                    <p className="truncate text-xs text-gray-500">{subtitle || student?.headline || 'Student'}</p>
                </div>
                {matched.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold" style={{ backgroundColor: PALETTE.mint, color: INK }} title="Teaches something you want to learn">
                        <FaStar size={9} /> Match
                    </span>
                )}
            </div>

            {/* Skills they can teach (matches are highlighted) */}
            <div className="flex flex-wrap gap-1.5">
                {(student?.skillsToTeach ?? []).slice(0, 5).map((skill, i) => {
                    const isMatch = matched.includes(String(skill).toLowerCase());
                    return (
                        <span key={`${skill}-${i}`} className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: isMatch ? PALETTE.mint : '#f3f4f6', color: INK }}>
                            {skill}
                        </span>
                    );
                })}
                {(student?.skillsToTeach ?? []).length === 0 && <span className="text-xs text-gray-400">No teaching skills listed yet</span>}
            </div>

            {/* Days they are free to teach */}
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <FaRegClock size={11} />
                {days.length > 0 ? (
                    <span>Free: {days.map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')}</span>
                ) : (
                    <span>No times set yet</span>
                )}
            </div>

            <button
                type="button"
                onClick={() => onSelect?.(student)}
                className="btn btn-sm w-full border-0 text-gray-800"
                style={{ backgroundColor: selected ? PALETTE.lavender : PALETTE.sky }}
            >
                {selected ? <><FaCheck size={11} /> Selected</> : <>Choose {student?.name?.split(' ')?.[0] ?? 'student'} <FaChevronRight size={10} /></>}
            </button>
        </li>
    );
}

// ---------------------------------------------------------------------
// E) SessionRequestApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class SessionRequestApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async listStudents(q) {
        const res = await this.http.get(`/session-students/${this.email}`, { params: q ? { q } : {} });
        return Array.isArray(res?.data) ? res.data : [];
    }

    async getStudent(studentEmail) {
        const res = await this.http.get(`/session-students/${this.email}/${encodeURIComponent(studentEmail ?? '')}`);
        return res?.data ?? null;
    }

    async createRequest(payload) {
        const res = await this.http.post(`/sessions/${this.email}`, payload);
        return res?.data ?? null;
    }

    async listMine() {
        const res = await this.http.get(`/sessions/${this.email}`);
        return {
            sessions: Array.isArray(res?.data?.sessions) ? res.data.sessions : [],
            credits: res?.data?.credits ?? { balance: 0, reserved: 0, available: 0 },
        };
    }

    async cancel(sessionId, reason) {
        const res = await this.http.patch(`/sessions/${this.email}/${encodeURIComponent(sessionId)}/cancel`, { reason });
        return res?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// F) SessionRequestView — the class component that draws the page
// ---------------------------------------------------------------------
class SessionRequestView extends Component {
    constructor(props) {
        super(props);

        this.api = new SessionRequestApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.searchTimer = null;   // waits a moment after typing before searching
        this.pollTimer = null;     // refreshes requests every 30 seconds
        this.knownStatuses = null; // id -> status (to spot changes)
        this.formRef = React.createRef();
        this.trackerRef = React.createRef();

        this.state = {
            students: [],
            studentsLoading: true,
            studentsError: '',
            query: '',

            selected: null,            // the student chosen to learn from
            form: { ...EMPTY_FORM },
            errors: {},
            submitting: false,

            sessions: [],              // my requests (I am the learner)
            credits: { balance: 0, reserved: 0, available: 0 },
            sessionsLoading: true,
            filter: 'all',

            detailId: null,            // id of the request shown in the details box
            cancelOpen: false,
            cancelReason: '',
            cancelling: false,
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        this.loadStudents('');
        this.loadSessions(false);
        if (this.props?.teacherEmail) this.preselect(this.props.teacherEmail);
        this.pollTimer = setInterval(() => this.loadSessions(true), POLL_MS);
    }

    componentWillUnmount() {
        this.isAlive = false;
        clearTimeout(this.searchTimer);
        clearInterval(this.pollTimer);
    }

    safeSetState = (update) => {
        if (this.isAlive) this.setState(update);
    };

    // ---------- loading ----------
    loadStudents = async (q) => {
        if (!this.props?.email) {
            this.safeSetState({ studentsLoading: false, studentsError: 'Could not find your login email. Please log in again.' });
            return;
        }
        this.safeSetState({ studentsLoading: true, studentsError: '' });
        try {
            const students = await this.api.listStudents(q);
            this.safeSetState({ students, studentsLoading: false });
        } catch (error) {
            this.safeSetState({ studentsLoading: false, studentsError: getErrorMessage(error) });
        }
    };

    // silent = true when the page refreshes by itself
    loadSessions = async (silent) => {
        if (!this.props?.email) return;
        if (silent && typeof document !== 'undefined' && document.hidden) return; // tab not visible: skip

        try {
            const { sessions, credits } = await this.api.listMine();
            const mine = sessions.filter((s) => s?.myRole === 'learner');

            // Tell the student when a request changed status
            if (silent && this.knownStatuses) {
                mine.forEach((s) => {
                    const before = this.knownStatuses[s.id];
                    if (before && before !== s.status) {
                        const text = {
                            accepted: `${s.teacherName} accepted your "${s.topic}" request!`,
                            rejected: `${s.teacherName} declined your "${s.topic}" request.`,
                            cancelled: `Your "${s.topic}" session was cancelled.`,
                            completed: `Your "${s.topic}" session is complete.`,
                        }[s.status];
                        if (text) showToast(s.status === 'accepted' || s.status === 'completed' ? 'success' : 'info', text);
                    }
                });
            }
            this.knownStatuses = Object.fromEntries(mine.map((s) => [s.id, s.status]));

            this.safeSetState({ sessions: mine, credits, sessionsLoading: false });
        } catch (error) {
            if (!silent) this.safeSetState({ sessionsLoading: false });
        }
    };

    // Opens the page already focused on one student (from a link)
    preselect = async (studentEmail) => {
        try {
            const student = await this.api.getStudent(studentEmail);
            if (student) this.selectStudent(student, false);
        } catch (error) {
            showToast('warning', getErrorMessage(error));
        }
    };

    // ---------- choosing a student ----------
    handleSearch = (event) => {
        const query = event?.target?.value ?? '';
        this.setState({ query });
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.loadStudents(query.trim()), 350); // wait until typing stops
    };

    selectStudent = (student, scroll = true) => {
        const matched = student?.matchedSkills?.[0] ?? '';
        const mode = student?.preferredMode === 'In-person' ? 'In-person' : 'Online';
        this.safeSetState((prev) => ({
            selected: student,
            form: { ...EMPTY_FORM, topic: matched || prev?.form?.topic || '', mode },
            errors: {},
        }));
        if (scroll) setTimeout(() => this.formRef?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 80);
    };

    clearSelection = () => this.setState({ selected: null, form: { ...EMPTY_FORM }, errors: {} });

    // ---------- the request form ----------
    setField = (field, value) => {
        this.setState((prev) => ({
            form: { ...prev.form, [field]: value },
            errors: { ...prev.errors, [field]: undefined },
        }));
    };

    submitRequest = async () => {
        const { selected, form } = this.state;
        if (!selected?.email) {
            showToast('warning', 'Please choose a student first');
            return;
        }

        const errors = validateForm(form);
        if (Object.keys(errors).length > 0) {
            this.setState({ errors });
            showToast('error', 'Please fix the highlighted fields');
            return;
        }

        this.setState({ submitting: true });
        try {
            const created = await this.api.createRequest({
                teacherEmail: selected.email,
                topic: form.topic.trim(),
                objectives: form.objectives.trim(),
                date: form.date,
                startTime: form.startTime,
                durationMinutes: form.durationMinutes,
                mode: form.mode,
            });
            showToast('success', `Request sent to ${selected?.name}`);
            this.safeSetState({ submitting: false, selected: null, form: { ...EMPTY_FORM }, errors: {}, filter: 'all' });
            await this.loadSessions(false);
            if (created?.id) this.setState({ detailId: created.id });
            setTimeout(() => this.trackerRef?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 120);
        } catch (error) {
            this.safeSetState({ submitting: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // ---------- details box ----------
    openDetails = (id) => this.setState({ detailId: id, cancelOpen: false, cancelReason: '' });
    closeDetails = () => {
        if (!this.state.cancelling) this.setState({ detailId: null, cancelOpen: false, cancelReason: '' });
    };

    cancelSession = async () => {
        const { detailId, cancelReason } = this.state;
        if (!detailId) return;

        this.setState({ cancelling: true });
        try {
            await this.api.cancel(detailId, cancelReason.trim());
            showToast('success', 'Request cancelled');
            this.safeSetState({ cancelling: false, cancelOpen: false, cancelReason: '' });
            await this.loadSessions(false);
        } catch (error) {
            this.safeSetState({ cancelling: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero: title + steps + credits ----
    renderHero() {
        const { credits, selected, sessions } = this.state;
        const hasRequests = sessions.length > 0;
        const steps = [
            { n: 1, label: 'Choose a student', done: Boolean(selected) || hasRequests, active: !selected },
            { n: 2, label: 'Plan the session', done: hasRequests, active: Boolean(selected) },
            { n: 3, label: 'Track the status', done: false, active: hasRequests && !selected },
        ];

        return (
            <section className={`relative overflow-hidden ${CARD} p-6 md:p-8`}>
                <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.pink }} />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/4 h-48 w-48 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.sky }} />
                <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.lavender }} />

                <div className="relative grid gap-6 lg:grid-cols-5 lg:items-center">
                    <div className="lg:col-span-3">
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-600 backdrop-blur">
                            <FaPaperPlane size={11} /> Learn from a student
                        </p>
                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">Request a Session</h1>
                        <p className="mt-2 max-w-lg text-sm text-gray-600">
                            Pick a student, tell them what you want to learn and when, then follow the request until you get the meeting details.
                        </p>

                        {/* The 3 steps */}
                        <ol className="mt-5 flex flex-wrap gap-2">
                            {steps.map((step) => (
                                <li
                                    key={step.n}
                                    className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold"
                                    style={{ backgroundColor: step.active ? PALETTE.lavender : 'rgba(255,255,255,0.8)', color: INK }}
                                >
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white" style={{ backgroundColor: step.done ? ACCENT : '#9ca3af' }}>
                                        {step.done ? <FaCheck size={8} /> : step.n}
                                    </span>
                                    {step.label}
                                </li>
                            ))}
                        </ol>
                    </div>

                    {/* Credits */}
                    <div className="rounded-3xl border border-white/70 bg-white/80 p-5 backdrop-blur lg:col-span-2">
                        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            <FaCoins className="text-amber-500" /> Your credits
                        </p>
                        <div className="mt-2 flex items-end gap-3">
                            <p className="text-4xl font-extrabold leading-none text-gray-900">{credits?.available ?? 0}</p>
                            <p className="pb-1 text-xs text-gray-500">available to spend</p>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                            Balance {credits?.balance ?? 0} · {credits?.reserved ?? 0} reserved for open requests.
                            A session costs {CREDIT_COST} credits and is paid when the teacher completes it.
                        </p>
                        {(credits?.available ?? 0) < CREDIT_COST && (
                            <button type="button" onClick={() => this.props?.navigate?.('/dashboard/myProfile')} className="mt-3 text-xs font-bold underline" style={{ color: ACCENT }}>
                                Request more credits from your profile
                            </button>
                        )}
                    </div>
                </div>
            </section>
        );
    }

    // ---- Step 1: search + student grid ----
    renderStudents() {
        const { students, studentsLoading, studentsError, query, selected } = this.state;

        return (
            <section className={`${CARD} p-5 md:p-6`}>
                <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: PALETTE.sky, color: INK }}>
                        <FaUserFriends size={15} />
                    </span>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">1. Choose a student</h3>
                        <p className="text-xs text-gray-500">Registered students. People who teach what you want to learn come first.</p>
                    </div>
                </div>

                <label className="relative mb-4 block">
                    <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                        value={query}
                        onChange={this.handleSearch}
                        placeholder="Search by name, skill, university or department..."
                        aria-label="Search students"
                        className={`${INPUT} pl-10`}
                    />
                </label>

                {studentsLoading ? (
                    <ul className="grid gap-4 sm:grid-cols-2" aria-busy="true">
                        {[1, 2, 3, 4].map((n) => <li key={n} className="h-44 animate-pulse rounded-3xl bg-gray-100" />)}
                    </ul>
                ) : studentsError ? (
                    <div className="rounded-2xl bg-red-50 px-4 py-5 text-center text-sm text-red-600">
                        {studentsError}
                        <button type="button" onClick={() => this.loadStudents(query.trim())} className="btn btn-xs btn-ghost ml-2">Try again</button>
                    </div>
                ) : students.length === 0 ? (
                    <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">
                        {query ? 'No students match your search.' : 'No other students have registered yet.'}
                    </p>
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2">
                        {students.map((student, i) => (
                            <StudentCard
                                key={student?.email ?? i}
                                student={student}
                                index={i}
                                selected={selected?.email === student?.email}
                                onSelect={this.selectStudent}
                            />
                        ))}
                    </ul>
                )}
            </section>
        );
    }

    // ---- Step 2: the request form ----
    renderForm() {
        const { selected, form, errors, submitting, credits } = this.state;

        // Empty state before a student is chosen
        if (!selected) {
            return (
                <section ref={this.formRef} className={`${CARD} flex flex-col items-center justify-center px-6 py-14 text-center`}>
                    <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl" style={{ backgroundImage: `linear-gradient(135deg, ${PALETTE.pink}, ${PALETTE.sky})`, color: INK }}>
                        <FaRegCalendarAlt size={26} />
                    </span>
                    <h3 className="text-base font-bold text-gray-900">2. Plan the session</h3>
                    <p className="mt-1 max-w-xs text-sm text-gray-500">Choose a student on the left, then fill in the topic, your goals and when you want to meet.</p>
                </section>
            );
        }

        const dayKey = dayKeyOf(form?.date);
        const windows = form?.date ? selected?.teachAvailability?.[dayKey] ?? [] : [];
        const enough = (credits?.available ?? 0) >= CREDIT_COST;

        return (
            <section ref={this.formRef} className={`${CARD} overflow-hidden`}>
                {/* Header with the chosen student */}
                <div className="flex items-center gap-3 px-5 py-4" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.pink}, ${PALETTE.sky})`, color: INK }}>
                    <Avatar gender={selected?.gender} name={selected?.name} size={46} />
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wider opacity-70">2. Plan the session with</p>
                        <p className="truncate text-lg font-extrabold">{selected?.name}</p>
                    </div>
                    <button type="button" onClick={this.clearSelection} aria-label="Choose a different student" className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 hover:bg-white">
                        <FaTimes size={12} />
                    </button>
                </div>

                <div className="space-y-5 p-5">
                    {/* Topic */}
                    <label className="block">
                        <span className="mb-1 block text-sm font-semibold text-gray-700">What do you want to learn?</span>
                        <input value={form?.topic ?? ''} onChange={(e) => this.setField('topic', e.target.value)} placeholder="e.g. React hooks" className={INPUT} />
                        {(selected?.skillsToTeach ?? []).length > 0 && (
                            <span className="mt-2 flex flex-wrap gap-1.5">
                                {selected.skillsToTeach.slice(0, 6).map((skill, i) => (
                                    <button key={`${skill}-${i}`} type="button" onClick={() => this.setField('topic', skill)} className="rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-80" style={{ backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length], color: INK }}>
                                        {skill}
                                    </button>
                                ))}
                            </span>
                        )}
                        {errors?.topic && <span className="text-xs text-red-500">{errors.topic}</span>}
                    </label>

                    {/* Objectives */}
                    <label className="block">
                        <span className="mb-1 flex justify-between text-sm font-semibold text-gray-700">
                            Learning objectives <span className="text-xs font-normal text-gray-400">{(form?.objectives ?? '').length}/500</span>
                        </span>
                        <textarea rows={4} value={form?.objectives ?? ''} onChange={(e) => this.setField('objectives', e.target.value)} placeholder="What should you be able to do after the session? e.g. Build a small to-do app using useState and useEffect." className={TEXTAREA} />
                        {errors?.objectives && <span className="text-xs text-red-500">{errors.objectives}</span>}
                    </label>

                    {/* Date + time */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                            <span className="mb-1 block text-sm font-semibold text-gray-700">Preferred date</span>
                            <input type="date" min={bdDate(0)} max={bdDate(MAX_DAYS_AHEAD)} value={form?.date ?? ''} onChange={(e) => this.setField('date', e.target.value)} className={INPUT} />
                            {errors?.date && <span className="text-xs text-red-500">{errors.date}</span>}
                        </label>
                        <label className="block">
                            <span className="mb-1 block text-sm font-semibold text-gray-700">Start time</span>
                            <select value={form?.startTime ?? '18:00'} onChange={(e) => this.setField('startTime', e.target.value)} className={SELECT}>
                                {START_OPTIONS.map((t) => <option key={t} value={t}>{format12(t)}</option>)}
                            </select>
                            {errors?.startTime && <span className="text-xs text-red-500">{errors.startTime}</span>}
                        </label>
                    </div>

                    {/* The teacher's free times on the chosen day */}
                    {form?.date && (
                        <div className="rounded-2xl p-3 text-xs" style={{ backgroundColor: `${PALETTE.mint}66`, color: INK }}>
                            <p className="mb-1.5 font-bold">{selected?.name?.split(' ')?.[0]} is free to teach on {DAY_NAMES[dayKey] ?? 'this day'}:</p>
                            {windows.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                    {windows.map((w, i) => (
                                        <button key={`${w?.start}-${i}`} type="button" onClick={() => this.setField('startTime', w?.start)} className="rounded-full bg-white px-3 py-1 font-semibold shadow-sm transition hover:-translate-y-0.5" title="Use this start time">
                                            {format12(w?.start)} – {format12(w?.end)}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <p className="opacity-80">No times set for that day. You can still send a request.</p>
                            )}
                        </div>
                    )}

                    {/* Length */}
                    <div>
                        <p className="mb-2 text-sm font-semibold text-gray-700">How long?</p>
                        <div className="flex flex-wrap gap-2">
                            {DURATIONS.map((minutes) => {
                                const selectedLen = form?.durationMinutes === minutes;
                                return (
                                    <button key={minutes} type="button" onClick={() => this.setField('durationMinutes', minutes)} aria-pressed={selectedLen} className="rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition" style={{ borderColor: selectedLen ? ACCENT : '#eef0f4', backgroundColor: selectedLen ? PALETTE.lavender : 'white', color: INK }}>
                                        {minutes} min
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Mode */}
                    <div>
                        <p className="mb-2 text-sm font-semibold text-gray-700">How will you meet?</p>
                        <div className="grid grid-cols-2 gap-2">
                            {MODES.map((mode) => {
                                const Icon = mode.icon;
                                const selectedMode = form?.mode === mode.value;
                                return (
                                    <button key={mode.value} type="button" onClick={() => this.setField('mode', mode.value)} aria-pressed={selectedMode} className="flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-bold transition" style={{ borderColor: selectedMode ? ACCENT : '#eef0f4', backgroundColor: selectedMode ? PALETTE.sky : 'white', color: INK }}>
                                        <Icon size={14} /> {mode.value}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Summary + send */}
                    <div className="rounded-2xl border border-dashed border-gray-200 p-4 text-sm text-gray-600">
                        <p>
                            <span className="font-semibold text-gray-800">{form?.date ? formatDateLong(form.date) : 'Pick a date'}</span>
                            {form?.date && <> · {formatRange(form?.startTime, form?.durationMinutes)}</>}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs">
                            <FaCoins className="text-amber-500" size={11} /> {CREDIT_COST} credits (reserved now, paid when the session is completed)
                        </p>
                        {!enough && <p className="mt-1 text-xs font-semibold text-red-500">You do not have enough available credits.</p>}
                    </div>

                    <button type="button" onClick={this.submitRequest} disabled={submitting || !enough} className={`${PRIMARY_BTN} w-full`}>
                        {submitting ? <span className="loading loading-spinner loading-xs" /> : <FaPaperPlane size={12} />} Send request
                    </button>
                </div>
            </section>
        );
    }

    // ---- Step 3: my requests ----
    renderTracker() {
        const { sessions, sessionsLoading, filter } = this.state;
        const active = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
        const visible = sessions.filter(active.test);

        return (
            <section ref={this.trackerRef} className={`${CARD} p-5 md:p-6`}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: PALETTE.mint, color: INK }}>
                            <FaRegCalendarAlt size={15} />
                        </span>
                        <div>
                            <h3 className="text-base font-bold text-gray-900">3. My requests</h3>
                            <p className="text-xs text-gray-500">Updates automatically every 30 seconds.</p>
                        </div>
                    </div>
                    <button type="button" onClick={() => this.props?.navigate?.('/dashboard/mySessions')} className="btn btn-xs btn-ghost">
                        Open My Sessions <FaChevronRight size={9} />
                    </button>
                </div>

                {/* Filter chips */}
                <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
                    {FILTERS.map((f) => {
                        const count = sessions.filter(f.test).length;
                        const selected = filter === f.key;
                        return (
                            <button key={f.key} type="button" onClick={() => this.setState({ filter: f.key })} aria-pressed={selected} className="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition" style={{ backgroundColor: selected ? PALETTE.lavender : 'white', borderColor: selected ? ACCENT : '#e5e7eb', color: INK }}>
                                {f.label} <span className="opacity-60">· {count}</span>
                            </button>
                        );
                    })}
                </div>

                {sessionsLoading ? (
                    <ul className="space-y-3" aria-busy="true">
                        {[1, 2].map((n) => <li key={n} className="h-32 animate-pulse rounded-3xl bg-gray-100" />)}
                    </ul>
                ) : visible.length === 0 ? (
                    <p className="rounded-2xl bg-gray-50 px-4 py-10 text-center text-sm text-gray-400">
                        {sessions.length === 0 ? 'You have not sent any requests yet. Choose a student above to start.' : 'No requests in this group.'}
                    </p>
                ) : (
                    <ul className="grid gap-4 lg:grid-cols-2">
                        {visible.map((s, i) => (
                            <li key={s.id} className={`sr-card ${CARD} p-4`} style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}>
                                <div className="flex items-start gap-3">
                                    <DateTile date={s?.date} color={STATUS_META?.[s?.status]?.color} />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="truncate text-sm font-bold text-gray-900">{s?.topic}</p>
                                            <StatusChip status={s?.status} />
                                        </div>
                                        <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                                            <Avatar gender={s?.teacherGender} name={s?.teacherName} size={18} /> {s?.teacherName}
                                        </p>
                                        <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                                            <FaRegClock size={10} /> {formatRange(s?.startTime, s?.durationMinutes)} · {s?.mode}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4"><JourneyTracker status={s?.status} /></div>

                                <div className="mt-4 flex items-center justify-between gap-2">
                                    <span className="text-xs text-gray-400">Updated {timeAgo(s?.updatedAt)}</span>
                                    <button type="button" onClick={() => this.openDetails(s.id)} className="btn btn-xs border-0 text-gray-800" style={{ backgroundColor: PALETTE.lavender }}>
                                        View details <FaChevronRight size={9} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        );
    }

    // ---- Details box: status, schedule, meeting information ----
    renderDetailModal() {
        const { detailId, sessions, cancelOpen, cancelReason, cancelling } = this.state;
        const s = detailId ? sessions.find((x) => x?.id === detailId) : null;
        if (!detailId) return null;

        // The request may have disappeared after a refresh
        if (!s) {
            return (
                <div className="modal modal-open" role="dialog" aria-modal="true">
                    <div className="modal-box bg-white">
                        <p className="text-sm text-gray-600">This request could not be found.</p>
                        <div className="modal-action"><button type="button" onClick={this.closeDetails} className="btn btn-sm">Close</button></div>
                    </div>
                    <div className="modal-backdrop bg-black/40" onClick={this.closeDetails} />
                </div>
            );
        }

        const meta = STATUS_META?.[s?.status] ?? STATUS_META.pending;
        const timeChanged = s?.requested && (s.requested.date !== s.date || s.requested.startTime !== s.startTime);
        const canCancel = ['pending', 'accepted'].includes(s?.status);
        const showMeeting = ['accepted', 'completed'].includes(s?.status) && s?.meeting;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Session details">
                <div className="modal-box max-h-[92vh] w-11/12 max-w-2xl overflow-y-auto bg-white p-0">
                    {/* Coloured header */}
                    <div className="flex items-start justify-between gap-3 px-6 py-5" style={{ backgroundImage: `linear-gradient(120deg, ${meta.color}, ${PALETTE.lavender})`, color: INK }}>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Session details</p>
                            <h3 className="truncate text-xl font-extrabold">{s?.topic}</h3>
                            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
                                <Avatar gender={s?.teacherGender} name={s?.teacherName} size={22} /> with {s?.teacherName}
                            </p>
                        </div>
                        <button type="button" onClick={this.closeDetails} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/60 hover:bg-white">
                            <FaTimes size={13} />
                        </button>
                    </div>

                    <div className="space-y-6 px-6 py-6">
                        {/* Journey */}
                        <div>
                            <div className="mb-3 flex items-center justify-between">
                                <p className="text-sm font-bold text-gray-900">Status</p>
                                <StatusChip status={s?.status} />
                            </div>
                            <JourneyTracker status={s?.status} />
                            {s?.status === 'pending' && <p className="mt-3 text-xs text-gray-500">Waiting for {s?.teacherName} to reply. You will see a message here as soon as they do.</p>}
                            {['rejected', 'cancelled'].includes(s?.status) && s?.statusReason && (
                                <p className="mt-3 rounded-xl px-3 py-2 text-xs" style={{ backgroundColor: `${PALETTE.pink}88`, color: INK }}>Reason: {s.statusReason}</p>
                            )}
                        </div>

                        {/* Schedule */}
                        <div className="rounded-2xl border border-gray-100 p-4">
                            <p className="mb-3 text-sm font-bold text-gray-900">Schedule</p>
                            <div className="flex items-center gap-4">
                                <DateTile date={s?.date} color={meta.color} />
                                <div>
                                    <p className="text-sm font-semibold text-gray-800">{formatDateLong(s?.date)}</p>
                                    <p className="text-sm text-gray-600">{formatRange(s?.startTime, s?.durationMinutes)} · {s?.durationMinutes} min</p>
                                    <p className="text-xs text-gray-500">{s?.mode} · Bangladesh Time</p>
                                </div>
                            </div>
                            {timeChanged && (
                                <p className="mt-3 rounded-xl px-3 py-2 text-xs" style={{ backgroundColor: `${PALETTE.sky}88`, color: INK }}>
                                    {s?.teacherName} changed the time. You asked for {formatDateLong(s.requested.date)} at {format12(s.requested.startTime)}.
                                </p>
                            )}
                        </div>

                        {/* Meeting information */}
                        <div className="rounded-2xl border border-gray-100 p-4">
                            <p className="mb-3 text-sm font-bold text-gray-900">Meeting information</p>
                            {showMeeting ? (
                                <div className="space-y-3 text-sm">
                                    {s?.meeting?.link && (
                                        <a href={s.meeting.link} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 rounded-xl px-4 py-3 font-bold transition hover:opacity-80" style={{ backgroundColor: PALETTE.mint, color: INK }}>
                                            <span className="flex items-center gap-2"><FaVideo size={14} /> Join online meeting</span>
                                            <FaExternalLinkAlt size={11} />
                                        </a>
                                    )}
                                    {s?.meeting?.location && (
                                        <p className="flex items-start gap-2 text-gray-700"><FaMapMarkerAlt className="mt-0.5 shrink-0 text-gray-400" size={13} /> {s.meeting.location}</p>
                                    )}
                                    {s?.meeting?.note && <p className="rounded-xl bg-gray-50 px-3 py-2 text-gray-600">{s.meeting.note}</p>}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-400">
                                    {s?.status === 'pending' ? 'The meeting link or place appears here after the teacher accepts.' : 'No meeting information for this request.'}
                                </p>
                            )}
                        </div>

                        {/* Objectives */}
                        <div>
                            <p className="mb-1 text-sm font-bold text-gray-900">Your learning objectives</p>
                            <p className="whitespace-pre-line text-sm text-gray-600">{s?.objectives}</p>
                        </div>

                        {/* History */}
                        {(s?.statusHistory ?? []).length > 0 && (
                            <div>
                                <p className="mb-2 text-sm font-bold text-gray-900">History</p>
                                <ul className="space-y-1.5 border-l-2 border-gray-100 pl-4">
                                    {s.statusHistory.map((h, i) => (
                                        <li key={i} className="text-xs text-gray-500">
                                            <span className="font-semibold capitalize text-gray-700">{STATUS_META?.[h?.status]?.label ?? h?.status}</span> · {timeAgo(h?.at)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Cancel */}
                        {canCancel && (
                            <div className="border-t border-gray-100 pt-4">
                                {!cancelOpen ? (
                                    <button type="button" onClick={() => this.setState({ cancelOpen: true })} className="btn btn-sm btn-outline border-red-200 text-red-600 hover:border-red-600 hover:bg-red-600 hover:text-white">
                                        Cancel this {s?.status === 'accepted' ? 'session' : 'request'}
                                    </button>
                                ) : (
                                    <div className="space-y-3">
                                        <textarea rows={2} maxLength={200} value={cancelReason} onChange={(e) => this.setState({ cancelReason: e.target.value })} placeholder="Reason (optional)" className={TEXTAREA} />
                                        <div className="flex gap-2">
                                            <button type="button" onClick={this.cancelSession} disabled={cancelling} className="btn btn-sm border-0 bg-red-600 text-white hover:bg-red-700">
                                                {cancelling && <span className="loading loading-spinner loading-xs" />} Yes, cancel it
                                            </button>
                                            <button type="button" onClick={() => this.setState({ cancelOpen: false })} disabled={cancelling} className="btn btn-sm btn-ghost">Keep it</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={this.closeDetails} />
            </div>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        return (
            <div className="mx-auto max-w-6xl space-y-6">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}

                <div className="grid gap-6 lg:grid-cols-5">
                    <div className="lg:col-span-3">{this.renderStudents()}</div>
                    <div className="lg:col-span-2">{this.renderForm()}</div>
                </div>

                {this.renderTracker()}
                {this.renderDetailModal()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function SessionRequest() {
    const axiosSecure = useAxiosSecure();
    const roleInfo = useUserRole() ?? {};
    const navigate = useNavigate();
    const params = useParams(); // for links like /dashboard/sessionRequest/teacher@x.edu

    // Wait until we know who is logged in
    if (roleInfo?.roleLoading) return <Loading message="Loading..." />;

    return (
        <SessionRequestView
            axiosSecure={axiosSecure}
            navigate={navigate}
            email={getLoggedInEmail(roleInfo)}
            teacherEmail={params?.teacherEmail ? decodeURIComponent(params.teacherEmail) : ''}
        />
    );
}