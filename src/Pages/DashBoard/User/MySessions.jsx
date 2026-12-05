// src/Pages/Dashboard/User/MySessions.jsx
// =====================================================================
//  LEARN&SHARE — MY SESSIONS PAGE  (class-based component)
// =====================================================================
//  What the student can do here:
//    1. See ALL their sessions in 4 groups:
//         Pending  |  Upcoming  |  Completed  |  Declined & cancelled
//       (both the ones they TEACH and the ones they LEARN)
//    2. Get notified when another student requests a session
//       (a "Needs your reply" inbox + an Activity feed, refreshed every
//        20 seconds, plus a pop-up message for new requests)
//    3. As a teacher: ACCEPT (confirm the time + add meeting link/place),
//       DECLINE, or mark a finished session COMPLETED (earns 10 credits)
//    4. As a learner: CANCEL a request or session, open the meeting link
//    The other student sees the new status on the Session Request page.
//
//  DESIGN IDEA — "SESSION INBOX":
//    The most important thing comes first: requests waiting for YOUR
//    reply are pulled out of the list into their own highlighted inbox.
//    Everything else lives in 4 tabs with a sliding switch. Each session
//    is a "calendar tile" card. Colours follow the status:
//    pending = sky, accepted = mint, completed = lavender,
//    declined / cancelled = pink (your palette).
//
//  File map:
//    A) Imports + settings        D) Tiny reusable pieces
//    B) Helper functions          E) MySessionsApi (server calls only)
//    C) Page CSS                  F) MySessionsView (the class component)
//                                 G) MySessions (export, hands hooks to the class)
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks and passes results to the class
//  as props (same idea as the My Profile page).
//
//  Times are Bangladesh Time (GMT+6).
// =====================================================================

import React, { Component } from 'react';
import { toast } from 'react-toastify';
import { getAuth } from 'firebase/auth';
import { useNavigate } from 'react-router';
import {
    FaCheck,
    FaTimes,
    FaBell,
    FaCoins,
    FaVideo,
    FaMapMarkerAlt,
    FaRegClock,
    FaExternalLinkAlt,
    FaChevronRight,
    FaPaperPlane,
    FaRegCalendarAlt,
    FaChalkboardTeacher,
    FaUserGraduate,
    FaBan,
    FaTrophy,
    FaInbox,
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
const INK = '#1f2547';      // dark text that is easy to read on pastel colours
const ACCENT = '#6c72e8';   // stronger lavender-blue for focus and progress

const AVATARS = { male: boyImg, female: girlImg };

const POLL_MS = 20000; // refresh sessions + notifications every 20 seconds
const DURATIONS = [30, 45, 60, 90, 120];
const MAX_DAYS_AHEAD = 60;

// What each status looks like
const STATUS_META = {
    pending: { label: 'Pending', color: PALETTE.sky },
    accepted: { label: 'Accepted', color: PALETTE.mint },
    completed: { label: 'Completed', color: PALETTE.lavender },
    rejected: { label: 'Declined', color: PALETTE.pink },
    cancelled: { label: 'Cancelled', color: PALETTE.pink },
};

// The 4 tabs. "test" decides which sessions belong to a tab.
const TABS = [
    { key: 'pending', label: 'Pending', test: (s) => s?.status === 'pending' },
    { key: 'upcoming', label: 'Upcoming', test: (s) => s?.status === 'accepted' },
    { key: 'completed', label: 'Completed', test: (s) => s?.status === 'completed' },
    { key: 'closed', label: 'Declined & cancelled', test: (s) => ['rejected', 'cancelled'].includes(s?.status) },
];

// The status colour used for each tab
const TAB_STATUS = { pending: 'pending', upcoming: 'accepted', completed: 'completed', closed: 'rejected' };

const ROLE_FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'teacher', label: 'I teach' },
    { key: 'learner', label: 'I learn' },
];

// Icon + colour for each kind of notification
const NOTE_META = {
    session_requested: { icon: FaPaperPlane, color: PALETTE.sky },
    session_accepted: { icon: FaCheck, color: PALETTE.mint },
    session_rejected: { icon: FaTimes, color: PALETTE.pink },
    session_cancelled: { icon: FaBan, color: PALETTE.pink },
    session_completed: { icon: FaTrophy, color: PALETTE.lavender },
};

// The 3 pop-up boxes that ask the teacher/learner something
const DIALOGS = {
    reject: { title: 'Decline this request?', text: 'The student will be told that you cannot accept. You can add a short reason.', confirm: 'Yes, decline', danger: true, askReason: true },
    cancel: { title: 'Cancel this session?', text: 'The other student will be notified. You can add a short reason.', confirm: 'Yes, cancel it', danger: true, askReason: true },
    complete: { title: 'Mark as completed?', text: 'Use this after the session took place. The learner pays 5 credits and you earn 10 credits. This cannot be undone.', confirm: 'Yes, completed', danger: false, askReason: false },
};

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

const toStartDate = (date, time) => new Date(`${date}T${time}:00+06:00`);

// Start times for the select: every 30 minutes, 5:00 AM to 10:30 PM
const START_OPTIONS = (() => {
    const list = [];
    for (let m = 5 * 60; m <= 22 * 60 + 30; m += 30) list.push(minToTime(m));
    return list;
})();

// "5 min ago", "2 h ago" ...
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

// The other person in a session, from MY point of view
const getOther = (s) =>
    s?.myRole === 'teacher'
        ? { name: s?.learnerName, gender: s?.learnerGender, email: s?.learnerEmail }
        : { name: s?.teacherName, gender: s?.teacherGender, email: s?.teacherEmail };

// Soonest first for pending/upcoming; newest change first for the rest
const sortSessions = (list, tabKey) =>
    [...list].sort((a, b) =>
        ['pending', 'upcoming'].includes(tabKey)
            ? new Date(a?.startAt ?? 0) - new Date(b?.startAt ?? 0)
            : new Date(b?.updatedAt ?? 0) - new Date(a?.updatedAt ?? 0)
    );

// Checks the "accept" form. Returns an object of messages ({} = all good).
const validateAccept = (form) => {
    const errors = {};
    const link = (form?.meetingLink ?? '').trim();
    const place = (form?.meetingLocation ?? '').trim();

    const start = toStartDate(form?.date, form?.startTime);
    if (!form?.date || Number.isNaN(start.getTime())) errors.date = 'Please choose a valid date.';
    else if (start.getTime() < Date.now() + 5 * 60000) errors.date = 'Choose a time in the future.';
    else if (start.getTime() > Date.now() + MAX_DAYS_AHEAD * 86400000) errors.date = `At most ${MAX_DAYS_AHEAD} days ahead.`;

    if (timeToMin(form?.startTime) + (form?.durationMinutes ?? 60) > 24 * 60) errors.startTime = 'The session must end before midnight.';
    if (link && !/^https?:\/\/\S+$/i.test(link)) errors.meetingLink = 'The link must start with http:// or https://';
    if (!link && !place) errors.meeting = 'Add a meeting link (online) or a meeting place (in-person).';
    if (place.length > 120) errors.meetingLocation = 'At most 120 characters.';
    if ((form?.meetingNote ?? '').trim().length > 200) errors.meetingNote = 'At most 200 characters.';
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
    show(message, { position: 'top-right', autoClose: 4200 });
};

// ---------------------------------------------------------------------
// C) PAGE CSS (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes ms-fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: none; }
  }
  .ss-card { animation: ms-fade-up 0.45s ease backwards; }

  /* soft ring that pulses around the "needs your reply" badge */
  @keyframes ss-ping {
    0%   { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0.45); }
    100% { box-shadow: 0 0 0 10px rgba(108, 114, 232, 0); }
  }
  .ss-ping { animation: ss-ping 1.8s ease-out infinite; }

  /* Tabs: small screens colour the selected tab itself... */
  .ss-tab[aria-selected="true"] { background-color: var(--tab-color); }
  /* ...wider screens use the sliding pill instead */
  @media (min-width: 640px) {
    .ss-tab[aria-selected="true"] { background-color: transparent; }
  }

  @media (prefers-reduced-motion: reduce) {
    .ss-card, .ss-ping { animation: none; }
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

// "You teach" / "You learn" label
function RoleChip({ role }) {
    const teacher = role === 'teacher';
    const Icon = teacher ? FaChalkboardTeacher : FaUserGraduate;
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: teacher ? PALETTE.lavender : PALETTE.pink, color: INK }}>
            <Icon size={10} /> {teacher ? 'You teach' : 'You learn'}
        </span>
    );
}

// One small number card in the hero
function StatPill({ label, value, color, icon: Icon }) {
    return (
        <div className="rounded-2xl p-4" style={{ backgroundColor: color, color: INK }}>
            <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
                {Icon && <Icon size={14} className="opacity-70" />}
            </div>
            <p className="mt-1 text-3xl font-extrabold leading-none">{value}</p>
        </div>
    );
}

// ---------------------------------------------------------------------
// E) MySessionsApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class MySessionsApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async listMine() {
        const res = await this.http.get(`/sessions/${this.email}`);
        return {
            sessions: Array.isArray(res?.data?.sessions) ? res.data.sessions : [],
            credits: res?.data?.credits ?? { balance: 0, reserved: 0, available: 0 },
        };
    }

    async listNotifications() {
        const res = await this.http.get(`/notifications/${this.email}`);
        return {
            items: Array.isArray(res?.data?.items) ? res.data.items : [],
            unreadCount: Number(res?.data?.unreadCount ?? 0),
        };
    }

    async markRead(notificationId) {
        await this.http.patch(`/notifications/${this.email}/${encodeURIComponent(notificationId)}/read`);
    }

    async markAllRead() {
        await this.http.patch(`/notifications/${this.email}/read-all`);
    }

    // action = "accept" | "reject" | "cancel" | "complete"
    async act(sessionId, action, body = {}) {
        const res = await this.http.patch(`/sessions/${this.email}/${encodeURIComponent(sessionId)}/${action}`, body);
        return res?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// F) MySessionsView — the class component that draws the page
// ---------------------------------------------------------------------
class MySessionsView extends Component {
    constructor(props) {
        super(props);

        this.api = new MySessionsApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;      // refreshes the page every 20 seconds
        this.seenNoteIds = null;    // ids of notifications already shown (Set)

        this.state = {
            sessions: [],
            credits: { balance: 0, reserved: 0, available: 0 },
            notes: [],
            unreadCount: 0,
            loading: true,
            loadError: '',

            tab: 'pending',        // selected tab key
            roleFilter: 'all',     // all | teacher | learner

            busyId: null,          // id of the session an action is running on
            detailId: null,        // id of the session shown in the details box

            acceptTarget: null,    // session being accepted
            acceptForm: {},
            acceptErrors: {},

            dialog: null,          // { session, action } for decline / cancel / complete
            reason: '',
        };
    }

    // ---------- lifecycle ----------
    componentDidMount() {
        this.isAlive = true;
        this.loadAll(false);
        this.pollTimer = setInterval(() => this.loadAll(true), POLL_MS);
    }

    componentWillUnmount() {
        this.isAlive = false;
        clearInterval(this.pollTimer);
    }

    safeSetState = (update) => {
        if (this.isAlive) this.setState(update);
    };

    // ---------- loading ----------
    // silent = true when the page refreshes by itself
    loadAll = async (silent) => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }
        if (silent && typeof document !== 'undefined' && document.hidden) return; // tab not visible: skip

        if (!silent) this.safeSetState({ loading: true, loadError: '' });
        try {
            const [{ sessions, credits }, { items, unreadCount }] = await Promise.all([
                this.api.listMine(),
                this.api.listNotifications().catch(() => ({ items: [], unreadCount: 0 })),
            ]);

            // Pop-up for notifications that arrived since the last refresh
            if (this.seenNoteIds && silent) {
                items
                    .filter((n) => !n?.read && !this.seenNoteIds.has(n?.id))
                    .slice(0, 3)
                    .forEach((n) => showToast(n?.type === 'session_requested' ? 'info' : 'success', `${n?.title}: ${n?.message}`));
            }
            this.seenNoteIds = new Set(items.map((n) => n?.id));

            this.safeSetState({ sessions, credits, notes: items, unreadCount, loading: false, loadError: '' });
        } catch (error) {
            if (!silent) this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    // ---------- doing something to a session ----------
    // Runs one action, updates the list, shows a message. Returns true if it worked.
    runAction = async (sessionId, action, body, successMessage) => {
        this.setState({ busyId: sessionId });
        try {
            const updated = await this.api.act(sessionId, action, body);
            this.safeSetState((prev) => ({
                sessions: (prev?.sessions ?? []).map((s) => (s?.id === sessionId ? updated ?? s : s)),
                busyId: null,
            }));
            showToast('success', successMessage);
            this.loadAll(true); // refresh credits + notifications
            return true;
        } catch (error) {
            this.safeSetState({ busyId: null });
            showToast('error', getErrorMessage(error));
            return false;
        }
    };

    // ---------- accept box ----------
    openAccept = (session) => {
        this.setState({
            acceptTarget: session,
            acceptErrors: {},
            acceptForm: {
                date: session?.date ?? '',
                startTime: session?.startTime ?? '18:00',
                durationMinutes: session?.durationMinutes ?? 60,
                meetingLink: '',
                meetingLocation: '',
                meetingNote: '',
            },
        });
    };

    closeAccept = () => {
        if (!this.state.busyId) this.setState({ acceptTarget: null, acceptForm: {}, acceptErrors: {} });
    };

    setAcceptField = (field, value) => {
        this.setState((prev) => ({
            acceptForm: { ...prev.acceptForm, [field]: value },
            acceptErrors: { ...prev.acceptErrors, [field]: undefined, meeting: undefined },
        }));
    };

    submitAccept = async () => {
        const { acceptTarget, acceptForm } = this.state;
        const errors = validateAccept(acceptForm);
        if (Object.keys(errors).length > 0) {
            this.setState({ acceptErrors: errors });
            return;
        }

        const ok = await this.runAction(
            acceptTarget.id,
            'accept',
            {
                date: acceptForm.date,
                startTime: acceptForm.startTime,
                durationMinutes: acceptForm.durationMinutes,
                meetingLink: acceptForm.meetingLink.trim(),
                meetingLocation: acceptForm.meetingLocation.trim(),
                meetingNote: acceptForm.meetingNote.trim(),
            },
            `Accepted! ${acceptTarget?.learnerName} will see the schedule and meeting details.`
        );
        if (ok) this.safeSetState({ acceptTarget: null, acceptForm: {}, acceptErrors: {}, tab: 'upcoming' });
    };

    // ---------- decline / cancel / complete box ----------
    openDialog = (session, action) => this.setState({ dialog: { session, action }, reason: '' });
    closeDialog = () => {
        if (!this.state.busyId) this.setState({ dialog: null, reason: '' });
    };

    confirmDialog = async () => {
        const { dialog, reason } = this.state;
        if (!dialog?.session) return;

        const messages = {
            reject: 'Request declined',
            cancel: 'Session cancelled',
            complete: `Session completed. You earned ${dialog.session?.creditReward ?? 10} credits!`,
        };
        const ok = await this.runAction(
            dialog.session.id,
            dialog.action,
            DIALOGS[dialog.action]?.askReason ? { reason: reason.trim() } : {},
            messages[dialog.action]
        );
        if (ok) this.safeSetState({ dialog: null, reason: '' });
    };

    // ---------- notifications ----------
    markAllRead = async () => {
        try {
            await this.api.markAllRead();
            this.safeSetState((prev) => ({ notes: (prev?.notes ?? []).map((n) => ({ ...n, read: true })), unreadCount: 0 }));
        } catch (error) {
            showToast('error', getErrorMessage(error));
        }
    };

    openNote = async (note) => {
        if (!note?.read) {
            this.safeSetState((prev) => ({
                notes: (prev?.notes ?? []).map((n) => (n?.id === note.id ? { ...n, read: true } : n)),
                unreadCount: Math.max((prev?.unreadCount ?? 1) - 1, 0),
            }));
            this.api.markRead(note.id).catch(() => {});
        }
        const session = this.state.sessions.find((s) => s?.id === note?.sessionId);
        if (session) this.setState({ detailId: session.id, tab: TABS.find((t) => t.test(session))?.key ?? this.state.tab });
    };

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // The buttons a session needs, based on MY role and its status.
    renderActions(s, { showDetails = true } = {}) {
        const busy = this.state.busyId === s?.id;
        const isTeacher = s?.myRole === 'teacher';
        const link = s?.meeting?.link;

        return (
            <div className="flex flex-wrap items-center gap-2">
                {/* Teacher: answer a request */}
                {isTeacher && s?.status === 'pending' && !s?.isPast && (
                    <button type="button" disabled={busy} onClick={() => this.openAccept(s)} className={PRIMARY_BTN}>
                        <FaCheck size={11} /> Accept
                    </button>
                )}
                {isTeacher && s?.status === 'pending' && (
                    <button type="button" disabled={busy} onClick={() => this.openDialog(s, 'reject')} className="btn btn-sm btn-outline border-red-200 text-red-600 hover:border-red-600 hover:bg-red-600 hover:text-white">
                        <FaTimes size={11} /> Decline
                    </button>
                )}

                {/* Teacher: finish a session that already started */}
                {isTeacher && s?.canComplete && (
                    <button type="button" disabled={busy} onClick={() => this.openDialog(s, 'complete')} className="btn btn-sm border-0 text-gray-800" style={{ backgroundColor: PALETTE.mint }}>
                        <FaTrophy size={11} /> Mark completed
                    </button>
                )}

                {/* Both: join the online meeting */}
                {s?.status === 'accepted' && link && (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-sm border-0 text-gray-800" style={{ backgroundColor: PALETTE.sky }}>
                        <FaVideo size={11} /> Join <FaExternalLinkAlt size={9} />
                    </a>
                )}

                {/* Both: cancel (teachers cancel an accepted session; learners cancel pending or accepted) */}
                {((!isTeacher && ['pending', 'accepted'].includes(s?.status)) || (isTeacher && s?.status === 'accepted')) && (
                    <button type="button" disabled={busy} onClick={() => this.openDialog(s, 'cancel')} className="btn btn-sm btn-ghost text-red-600">
                        Cancel
                    </button>
                )}

                {showDetails && (
                    <button type="button" onClick={() => this.setState({ detailId: s.id })} className="btn btn-sm btn-ghost ml-auto">
                        Details <FaChevronRight size={9} />
                    </button>
                )}
                {busy && <span className="loading loading-spinner loading-xs" />}
            </div>
        );
    }

    // ---- Hero: title + counts ----
    renderHero() {
        const { sessions, credits } = this.state;
        const count = (key) => sessions.filter(TABS.find((t) => t.key === key).test).length;
        const needReply = sessions.filter((s) => s?.myRole === 'teacher' && s?.status === 'pending' && !s?.isPast).length;

        return (
            <section className={`relative overflow-hidden ${CARD} p-6 md:p-8`}>
                <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-12 h-44 w-44 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.mint }} />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-1/3 h-44 w-44 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.lavender }} />
                <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.pink }} />

                <div className="relative grid gap-6 lg:grid-cols-2 lg:items-center">
                    <div>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-600 backdrop-blur">
                            <FaRegCalendarAlt size={11} /> Session inbox
                        </p>
                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">My Sessions</h1>
                        <p className="mt-2 max-w-md text-sm text-gray-600">
                            Everything you teach and learn in one place. New requests show up here by themselves.
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                            <button type="button" onClick={() => this.props?.navigate?.('/dashboard/sessionRequest')} className={PRIMARY_BTN}>
                                <FaPaperPlane size={11} /> Request a session
                            </button>
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-gray-700 backdrop-blur">
                                <FaCoins className="text-amber-500" size={12} /> {credits?.available ?? 0} credits available
                            </span>
                            {needReply > 0 && (
                                <span className="ss-ping inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold" style={{ backgroundColor: PALETTE.lavender, color: INK }}>
                                    <FaBell size={11} /> {needReply} {needReply === 1 ? 'request needs' : 'requests need'} your reply
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <StatPill label="Pending" value={count('pending')} color={PALETTE.sky} icon={FaRegClock} />
                        <StatPill label="Upcoming" value={count('upcoming')} color={PALETTE.mint} icon={FaRegCalendarAlt} />
                        <StatPill label="Completed" value={count('completed')} color={PALETTE.lavender} icon={FaTrophy} />
                    </div>
                </div>
            </section>
        );
    }

    // ---- "Needs your reply": incoming requests, pulled out of the list ----
    renderNeedsReply() {
        const incoming = sortSessions(
            this.state.sessions.filter((s) => s?.myRole === 'teacher' && s?.status === 'pending'),
            'pending'
        );
        if (incoming.length === 0) return null;

        return (
            <section className="rounded-3xl p-5 md:p-6" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.sky}88, ${PALETTE.lavender}88)` }}>
                <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white" style={{ color: ACCENT }}>
                        <FaInbox size={16} />
                    </span>
                    <div>
                        <h3 className="text-base font-extrabold" style={{ color: INK }}>Needs your reply</h3>
                        <p className="text-xs" style={{ color: INK, opacity: 0.7 }}>Students are waiting to hear from you.</p>
                    </div>
                </div>

                <ul className="grid gap-4 lg:grid-cols-2">
                    {incoming.map((s, i) => {
                        const learner = getOther(s);
                        return (
                            <li key={s.id} className="ss-card rounded-3xl bg-white p-4 shadow-sm" style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}>
                                <div className="flex items-start gap-3">
                                    <Avatar gender={learner.gender} name={learner.name} size={44} />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-gray-900">
                                            {learner.name} <span className="font-medium text-gray-500">wants to learn</span> {s?.topic}
                                        </p>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                                            <span className="inline-flex items-center gap-1"><FaRegCalendarAlt size={10} /> {formatDateLong(s?.date)}</span>
                                            <span className="inline-flex items-center gap-1"><FaRegClock size={10} /> {formatRange(s?.startTime, s?.durationMinutes)}</span>
                                            <span>{s?.mode}</span>
                                        </p>
                                    </div>
                                </div>

                                <p className="mt-3 line-clamp-2 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600">{s?.objectives}</p>

                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                                    <span className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: s?.withinAvailability ? PALETTE.mint : '#f3f4f6', color: INK }}>
                                        {s?.withinAvailability ? 'Fits your availability' : 'Outside your usual times'}
                                    </span>
                                    <span className="text-gray-400">Requested {timeAgo(s?.createdAt)}</span>
                                    {s?.isPast && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-red-600">Time has passed</span>}
                                </div>

                                <div className="mt-3">{this.renderActions(s)}</div>
                            </li>
                        );
                    })}
                </ul>
            </section>
        );
    }

    // ---- Sliding tabs + role filter ----
    renderTabs() {
        const { sessions, tab, roleFilter } = this.state;
        const activeIndex = Math.max(TABS.findIndex((t) => t.key === tab), 0);
        const matchesRole = (s) => roleFilter === 'all' || s?.myRole === roleFilter;

        return (
            <div className="space-y-3">
                <div className="relative grid grid-cols-2 rounded-2xl bg-gray-100 p-1 sm:grid-cols-4" role="tablist" aria-label="Session groups">
                    {/* The sliding pill (hidden on the 2-column mobile layout) */}
                    <span
                        aria-hidden="true"
                        className="absolute inset-y-1 left-1 hidden w-[calc((100%-8px)/4)] rounded-xl shadow-sm transition-transform duration-300 ease-out sm:block"
                        style={{
                            transform: `translateX(${activeIndex * 100}%)`,
                            backgroundColor: STATUS_META?.[TAB_STATUS[tab]]?.color ?? PALETTE.sky,
                        }}
                    />
                    {TABS.map((t) => {
                        const selected = tab === t.key;
                        const count = sessions.filter((s) => t.test(s) && matchesRole(s)).length;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                onClick={() => this.setState({ tab: t.key })}
                                className={`ss-tab relative z-10 flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-bold transition-colors sm:text-sm ${selected ? '' : 'text-gray-500 hover:text-gray-800'}`}
                                style={{ '--tab-color': STATUS_META?.[TAB_STATUS[t.key]]?.color, ...(selected ? { color: INK } : {}) }}
                            >
                                <span>{t.label}</span>
                                <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">{count}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex gap-2">
                    {ROLE_FILTERS.map((f) => {
                        const selected = roleFilter === f.key;
                        return (
                            <button key={f.key} type="button" onClick={() => this.setState({ roleFilter: f.key })} aria-pressed={selected} className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition" style={{ backgroundColor: selected ? PALETTE.lavender : 'white', borderColor: selected ? ACCENT : '#e5e7eb', color: INK }}>
                                {f.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    // ---- The list for the selected tab ----
    renderList() {
        const { sessions, tab, roleFilter } = this.state;
        const group = TABS.find((t) => t.key === tab) ?? TABS[0];
        const list = sortSessions(
            sessions.filter((s) => group.test(s) && (roleFilter === 'all' || s?.myRole === roleFilter)),
            tab
        );

        if (list.length === 0) {
            const text = {
                pending: 'No pending sessions. Requests you send or receive will wait here.',
                upcoming: 'No upcoming sessions yet. Accepted sessions appear here with their meeting details.',
                completed: 'No completed sessions yet. Finished sessions are kept here.',
                closed: 'Nothing declined or cancelled. Good news!',
            }[tab];
            return (
                <div className={`${CARD} px-6 py-12 text-center`}>
                    <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: STATUS_META?.[TAB_STATUS[tab]]?.color, color: INK }}>
                        <FaRegCalendarAlt size={22} />
                    </span>
                    <p className="mx-auto max-w-sm text-sm text-gray-500">{text}</p>
                    {tab !== 'closed' && (
                        <button type="button" onClick={() => this.props?.navigate?.('/dashboard/sessionRequest')} className={`${PRIMARY_BTN} mt-4`}>
                            <FaPaperPlane size={11} /> Request a session
                        </button>
                    )}
                </div>
            );
        }

        return (
            <ul className="space-y-4">
                {list.map((s, i) => {
                    const other = getOther(s);
                    const awaiting = s?.status === 'accepted' && s?.isPast;
                    return (
                        <li key={s.id} className={`ss-card ${CARD} p-4 transition duration-300 hover:shadow-md md:p-5`} style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                            <div className="flex items-start gap-4">
                                <DateTile date={s?.date} color={STATUS_META?.[s?.status]?.color} />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-base font-bold text-gray-900">{s?.topic}</p>
                                            <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                                                <Avatar gender={other.gender} name={other.name} size={20} /> {s?.myRole === 'teacher' ? 'Learner' : 'Teacher'}: {other.name}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <RoleChip role={s?.myRole} />
                                            <StatusChip status={s?.status} />
                                        </div>
                                    </div>

                                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                                        <span className="inline-flex items-center gap-1"><FaRegClock size={10} /> {formatRange(s?.startTime, s?.durationMinutes)}</span>
                                        <span>{s?.mode}</span>
                                        {s?.status === 'pending' && s?.isPast && <span className="font-semibold text-red-500">Time has passed</span>}
                                        {awaiting && <span className="font-semibold" style={{ color: ACCENT }}>{s?.myRole === 'teacher' ? 'Ready to mark as completed' : 'Waiting for the teacher to mark it completed'}</span>}
                                    </p>

                                    <p className="mt-2 line-clamp-2 text-sm text-gray-600">{s?.objectives}</p>

                                    {s?.status === 'completed' && (
                                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: ACCENT }}>
                                            <FaCoins size={11} /> {s?.myRole === 'teacher' ? `+${s?.creditReward ?? 10} credits earned` : `${s?.creditCost ?? 5} credits used`}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 border-t border-dashed border-gray-200 pt-3">{this.renderActions(s)}</div>
                        </li>
                    );
                })}
            </ul>
        );
    }

    // ---- Activity feed (notifications) ----
    renderActivity() {
        const { notes, unreadCount } = this.state;

        return (
            <aside className={`${CARD} p-5`}>
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-base font-bold text-gray-900">
                        <FaBell style={{ color: ACCENT }} /> Activity
                        {unreadCount > 0 && <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: PALETTE.pink, color: INK }}>{unreadCount}</span>}
                    </h3>
                    {unreadCount > 0 && (
                        <button type="button" onClick={this.markAllRead} className="text-xs font-bold hover:underline" style={{ color: ACCENT }}>
                            Mark all read
                        </button>
                    )}
                </div>

                {notes.length === 0 ? (
                    <p className="rounded-2xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-400">
                        No activity yet. Requests, replies and completed sessions appear here.
                    </p>
                ) : (
                    <ul className="max-h-[32rem] space-y-1 overflow-y-auto pr-1">
                        {notes.map((n) => {
                            const meta = NOTE_META?.[n?.type] ?? NOTE_META.session_requested;
                            const Icon = meta.icon;
                            return (
                                <li key={n.id}>
                                    <button type="button" onClick={() => this.openNote(n)} className="flex w-full items-start gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-gray-50">
                                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: meta.color, color: INK }}>
                                            <Icon size={12} />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className={`block text-sm text-gray-900 ${n?.read ? 'font-medium' : 'font-bold'}`}>{n?.title}</span>
                                            <span className="line-clamp-2 block text-xs text-gray-500">{n?.message}</span>
                                            <span className="mt-0.5 block text-[11px] text-gray-400">{timeAgo(n?.createdAt)}</span>
                                        </span>
                                        {!n?.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ACCENT }} aria-label="Unread" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </aside>
        );
    }

    // ---- Accept box: confirm the time + add meeting information ----
    renderAcceptModal() {
        const { acceptTarget: s, acceptForm: form, acceptErrors: errors, busyId } = this.state;
        if (!s) return null;
        const busy = busyId === s?.id;
        const changed = form?.date !== s?.requested?.date || form?.startTime !== s?.requested?.startTime;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Accept session">
                <div className="modal-box max-h-[92vh] w-11/12 max-w-2xl overflow-y-auto bg-white p-0">
                    <div className="flex items-start justify-between gap-3 px-6 py-5" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.mint}, ${PALETTE.sky})`, color: INK }}>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Accept request</p>
                            <h3 className="truncate text-xl font-extrabold">{s?.topic}</h3>
                            <p className="mt-1 text-sm font-medium">from {s?.learnerName}</p>
                        </div>
                        <button type="button" onClick={this.closeAccept} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/60 hover:bg-white">
                            <FaTimes size={13} />
                        </button>
                    </div>

                    <div className="space-y-5 px-6 py-6">
                        <p className="rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
                            <span className="font-semibold text-gray-800">{s?.learnerName} asked for</span> {formatDateLong(s?.requested?.date)} at {format12(s?.requested?.startTime)}.
                            <span className="mt-1 block text-xs text-gray-500">Goal: {s?.objectives}</span>
                        </p>

                        {/* Schedule */}
                        <div>
                            <p className="mb-2 text-sm font-bold text-gray-900">Schedule</p>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <label className="block">
                                    <span className="mb-1 block text-xs font-semibold text-gray-600">Date</span>
                                    <input type="date" min={bdDate(0)} max={bdDate(MAX_DAYS_AHEAD)} value={form?.date ?? ''} onChange={(e) => this.setAcceptField('date', e.target.value)} className={INPUT} />
                                    {errors?.date && <span className="text-xs text-red-500">{errors.date}</span>}
                                </label>
                                <label className="block">
                                    <span className="mb-1 block text-xs font-semibold text-gray-600">Start time</span>
                                    <select value={form?.startTime ?? '18:00'} onChange={(e) => this.setAcceptField('startTime', e.target.value)} className={SELECT}>
                                        {START_OPTIONS.map((t) => <option key={t} value={t}>{format12(t)}</option>)}
                                    </select>
                                    {errors?.startTime && <span className="text-xs text-red-500">{errors.startTime}</span>}
                                </label>
                                <label className="block">
                                    <span className="mb-1 block text-xs font-semibold text-gray-600">Length</span>
                                    <select value={form?.durationMinutes ?? 60} onChange={(e) => this.setAcceptField('durationMinutes', Number(e.target.value))} className={SELECT}>
                                        {DURATIONS.map((m) => <option key={m} value={m}>{m} min</option>)}
                                    </select>
                                </label>
                            </div>
                            {changed && <p className="mt-2 text-xs font-medium" style={{ color: ACCENT }}>You changed the time. {s?.learnerName} will be told.</p>}
                        </div>

                        {/* Meeting information */}
                        <div>
                            <p className="mb-1 text-sm font-bold text-gray-900">Meeting information</p>
                            <p className="mb-3 text-xs text-gray-500">Online: add a link (Google Meet, Zoom...). In-person: add a place. You can add both.</p>
                            <div className="space-y-3">
                                <label className="block">
                                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-600"><FaVideo size={11} /> Meeting link</span>
                                    <input value={form?.meetingLink ?? ''} onChange={(e) => this.setAcceptField('meetingLink', e.target.value)} placeholder="https://meet.google.com/..." className={INPUT} />
                                    {errors?.meetingLink && <span className="text-xs text-red-500">{errors.meetingLink}</span>}
                                </label>
                                <label className="block">
                                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-600"><FaMapMarkerAlt size={11} /> Meeting place</span>
                                    <input value={form?.meetingLocation ?? ''} onChange={(e) => this.setAcceptField('meetingLocation', e.target.value)} placeholder="e.g. TSC cafeteria, Dhaka University" className={INPUT} />
                                    {errors?.meetingLocation && <span className="text-xs text-red-500">{errors.meetingLocation}</span>}
                                </label>
                                <label className="block">
                                    <span className="mb-1 block text-xs font-semibold text-gray-600">Note (optional)</span>
                                    <textarea rows={2} maxLength={200} value={form?.meetingNote ?? ''} onChange={(e) => this.setAcceptField('meetingNote', e.target.value)} placeholder="e.g. Please install VS Code before we start." className={TEXTAREA} />
                                </label>
                                {errors?.meeting && <p className="text-xs text-red-500">{errors.meeting}</p>}
                            </div>
                        </div>
                    </div>

                    <div className="sticky bottom-0 flex justify-end gap-2 border-t border-gray-100 bg-white px-6 py-4">
                        <button type="button" onClick={this.closeAccept} disabled={busy} className="btn btn-sm btn-ghost">Cancel</button>
                        <button type="button" onClick={this.submitAccept} disabled={busy} className={PRIMARY_BTN}>
                            {busy ? <span className="loading loading-spinner loading-xs" /> : <FaCheck size={11} />} Accept session
                        </button>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={this.closeAccept} />
            </div>
        );
    }

    // ---- Decline / cancel / complete: "are you sure?" box ----
    renderDialog() {
        const { dialog, reason, busyId } = this.state;
        if (!dialog?.session) return null;
        const config = DIALOGS?.[dialog.action];
        if (!config) return null;
        const busy = busyId === dialog.session?.id;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true">
                <div className="modal-box bg-white">
                    <h3 className="text-lg font-bold text-gray-900">{config.title}</h3>
                    <p className="py-2 text-sm text-gray-600">{config.text}</p>
                    <p className="text-xs font-semibold text-gray-500">“{dialog.session?.topic}” · {formatDateLong(dialog.session?.date)}</p>
                    {config.askReason && (
                        <textarea rows={2} maxLength={200} value={reason} onChange={(e) => this.setState({ reason: e.target.value })} placeholder="Reason (optional)" className={`${TEXTAREA} mt-3`} />
                    )}
                    <div className="modal-action">
                        <button type="button" onClick={this.closeDialog} disabled={busy} className="btn btn-sm btn-ghost">Go back</button>
                        <button type="button" onClick={this.confirmDialog} disabled={busy} className={`btn btn-sm border-0 text-white ${config.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                            {busy && <span className="loading loading-spinner loading-xs" />} {config.confirm}
                        </button>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={this.closeDialog} />
            </div>
        );
    }

    // ---- Details box ----
    renderDetailModal() {
        const { detailId, sessions } = this.state;
        if (!detailId) return null;
        const s = sessions.find((x) => x?.id === detailId);
        const close = () => this.setState({ detailId: null });

        if (!s) {
            return (
                <div className="modal modal-open" role="dialog" aria-modal="true">
                    <div className="modal-box bg-white">
                        <p className="text-sm text-gray-600">This session could not be found.</p>
                        <div className="modal-action"><button type="button" onClick={close} className="btn btn-sm">Close</button></div>
                    </div>
                    <div className="modal-backdrop bg-black/40" onClick={close} />
                </div>
            );
        }

        const meta = STATUS_META?.[s?.status] ?? STATUS_META.pending;
        const other = getOther(s);
        const timeChanged = s?.requested && (s.requested.date !== s.date || s.requested.startTime !== s.startTime);
        const showMeeting = ['accepted', 'completed'].includes(s?.status) && s?.meeting;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Session details">
                <div className="modal-box max-h-[92vh] w-11/12 max-w-2xl overflow-y-auto bg-white p-0">
                    <div className="flex items-start justify-between gap-3 px-6 py-5" style={{ backgroundImage: `linear-gradient(120deg, ${meta.color}, ${PALETTE.lavender})`, color: INK }}>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Session details</p>
                            <h3 className="truncate text-xl font-extrabold">{s?.topic}</h3>
                            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
                                <Avatar gender={other.gender} name={other.name} size={22} /> {s?.myRole === 'teacher' ? 'Learner' : 'Teacher'}: {other.name}
                            </p>
                        </div>
                        <button type="button" onClick={close} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/60 hover:bg-white">
                            <FaTimes size={13} />
                        </button>
                    </div>

                    <div className="space-y-5 px-6 py-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <RoleChip role={s?.myRole} /> <StatusChip status={s?.status} />
                            {s?.myRole === 'teacher' && s?.status === 'pending' && (
                                <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: s?.withinAvailability ? PALETTE.mint : '#f3f4f6', color: INK }}>
                                    {s?.withinAvailability ? 'Fits your availability' : 'Outside your usual times'}
                                </span>
                            )}
                        </div>

                        {['rejected', 'cancelled'].includes(s?.status) && s?.statusReason && (
                            <p className="rounded-xl px-3 py-2 text-xs" style={{ backgroundColor: `${PALETTE.pink}88`, color: INK }}>Reason: {s.statusReason}</p>
                        )}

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
                                    Time changed from {formatDateLong(s.requested.date)} at {format12(s.requested.startTime)}.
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
                                    {s?.meeting?.location && <p className="flex items-start gap-2 text-gray-700"><FaMapMarkerAlt className="mt-0.5 shrink-0 text-gray-400" size={13} /> {s.meeting.location}</p>}
                                    {s?.meeting?.note && <p className="rounded-xl bg-gray-50 px-3 py-2 text-gray-600">{s.meeting.note}</p>}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-400">
                                    {s?.status === 'pending' ? (s?.myRole === 'teacher' ? 'You add the link or place when you accept.' : 'Appears here after the teacher accepts.') : 'No meeting information for this session.'}
                                </p>
                            )}
                        </div>

                        <div>
                            <p className="mb-1 text-sm font-bold text-gray-900">Learning objectives</p>
                            <p className="whitespace-pre-line text-sm text-gray-600">{s?.objectives}</p>
                        </div>

                        {(s?.statusHistory ?? []).length > 0 && (
                            <div>
                                <p className="mb-2 text-sm font-bold text-gray-900">History</p>
                                <ul className="space-y-1.5 border-l-2 border-gray-100 pl-4">
                                    {s.statusHistory.map((h, i) => (
                                        <li key={i} className="text-xs text-gray-500">
                                            <span className="font-semibold text-gray-700">{STATUS_META?.[h?.status]?.label ?? h?.status}</span> · {timeAgo(h?.at)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="border-t border-gray-100 pt-4">{this.renderActions(s, { showDetails: false })}</div>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={close} />
            </div>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        // 1) First load in progress
        if (loading) return <Loading message="Loading your sessions..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load your sessions</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={() => this.loadAll(false)} className={`${PRIMARY_BTN} mt-4`}>Try again</button>
                </div>
            );
        }

        // 3) Normal page
        return (
            <div className="mx-auto max-w-6xl space-y-6">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderNeedsReply()}

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-4 lg:col-span-2">
                        {this.renderTabs()}
                        {this.renderList()}
                    </div>
                    <div>{this.renderActivity()}</div>
                </div>

                {this.renderAcceptModal()}
                {this.renderDialog()}
                {this.renderDetailModal()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function MySessions() {
    const axiosSecure = useAxiosSecure();
    const roleInfo = useUserRole() ?? {};
    const navigate = useNavigate();

    // Wait until we know who is logged in
    if (roleInfo?.roleLoading) return <Loading message="Loading your sessions..." />;

    return <MySessionsView axiosSecure={axiosSecure} navigate={navigate} email={getLoggedInEmail(roleInfo)} />;
}