// src/Pages/DashBoard/Admin/ManageUsers.jsx
// =====================================================================
//  LEARN&SHARE — ADMIN USER MANAGEMENT  (class-based component)
//  View users, suspend / reactivate them, give credits, and approve
//  their credit requests. Every change is saved through the backend.
//
//  File map:
//    A) Imports + settings     D) Small pieces (Reveal, CountUp, modals)
//    B) Helper functions       E) UsersApi (server calls only)
//    C) Page CSS               F) ManageUsersView (class component)
//                              G) ManageUsers (export, hands hooks to the class)
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
    FaUsers, FaUserCheck, FaUserSlash, FaCoins, FaHourglassHalf, FaSearch, FaCheck, FaTimes,
    FaChevronLeft, FaChevronRight, FaQuoteLeft, FaInbox, FaBan, FaUndo, FaEye, FaPlus, FaTrashAlt,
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
const INK = '#1f2547';
const ACCENT = '#6c72e8';

const AVATARS = { male: boyImg, female: girlImg };
const POLL_MS = 60000;
const MAX_GRANT = 200;

const STATUS_TABS = [
    { value: '', label: 'All users', color: PALETTE.lavender },
    { value: 'active', label: 'Active', color: PALETTE.mint },
    { value: 'suspended', label: 'Suspended', color: PALETTE.pink },
];
const REQUEST_COLOR = { pending: GOLD_SOFT, approved: PALETTE.mint, rejected: PALETTE.pink };
const REQUEST_LABEL = { pending: 'Pending', approved: 'Approved', rejected: 'Declined' };

const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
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

const formatDate = (value) =>
    value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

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
    const n = stats.withPendingRequests;
    const base = `${stats.total} students, ${stats.suspended} suspended.`;
    return n > 0 ? `${base} ${n} ${n === 1 ? 'student is' : 'students are'} waiting for credits.` : `${base} Nobody is waiting for credits.`;
};

// ---------------------------------------------------------------------
// C) PAGE CSS
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes mu-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(28px, -22px) scale(1.1); } }
  @keyframes mu-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes mu-ping { 0% { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0.5); } 100% { box-shadow: 0 0 0 10px rgba(108, 114, 232, 0); } }
  @keyframes mu-pop { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: none; } }
  .mu-blob { animation: mu-blob var(--dur, 18s) ease-in-out infinite; }
  .mu-grad { background-size: 220% 220%; animation: mu-grad 14s ease infinite; }
  .mu-ping { animation: mu-ping 1.8s ease-out infinite; }
  .mu-pop  { animation: mu-pop 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
  .mu-reveal { opacity: 0; transform: translateY(28px) scale(0.98); transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms); }
  .mu-reveal.is-in { opacity: 1; transform: none; }
  .mu-lift { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .mu-lift:hover { transform: translateY(-4px); box-shadow: 0 16px 32px -20px rgba(31, 37, 71, 0.4); }
  .mu-slide { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .mu-slide:hover { transform: translateX(4px); box-shadow: 0 12px 26px -18px rgba(31, 37, 71, 0.45); }
  @media (prefers-reduced-motion: reduce) {
    .mu-blob, .mu-grad, .mu-ping, .mu-pop { animation: none !important; }
    .mu-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .mu-lift, .mu-slide { transition: none; }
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
    return <div ref={ref} className={`mu-reveal ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>{children}</div>;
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

function Modal({ title, onClose, children, wide = false }) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" aria-label={title} className={`${CARD} mu-pop max-h-[90vh] w-full overflow-auto p-6 shadow-xl ${wide ? 'max-w-xl' : 'max-w-md'}`}>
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

// ---- Suspend / give credits / approve a request ----
function ActionModal({ modal, busy, onClose, onSubmit }) {
    const { kind, user, request } = modal;
    const [amount, setAmount] = useState(request?.amount ?? 5);
    const [text, setText] = useState('');
    const [confirm, setConfirm] = useState('');

    const isDelete = kind === 'delete';
    const needsAmount = kind === 'grant' || kind === 'approve';
    const amountOk = Number.isInteger(Number(amount)) && Number(amount) >= 1 && Number(amount) <= MAX_GRANT;
    const title = { delete: `Delete ${user.name}?`, suspend: `Suspend ${user.name}`, grant: `Give credits to ${user.name}`, approve: `Approve ${user.name}'s request` }[kind];

    return (
        <Modal title={title} onClose={onClose}>
            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-gray-50 p-3">
                <Avatar gender={user.gender} name={user.name} size={38} />
                <div className="min-w-0 text-sm">
                    <p className="truncate font-extrabold text-gray-900">{user.email}</p>
                    <p className="text-xs text-gray-500">Balance {user.credits} credits</p>
                </div>
            </div>

            {kind === 'approve' && (
                <p className="mb-3 text-sm text-gray-600">
                    Asked for <b>{request.amount}</b> credits{request.reason ? `: “${request.reason}”` : ''}. You can change the amount.
                </p>
            )}
            {kind === 'suspend' && (
                <p className="mb-3 text-sm text-gray-600">The student is told about the suspension. You can reactivate the account at any time.</p>
            )}
            {isDelete && (
                <>
                    <p className="mb-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">
                        This removes the account for good. Open sessions are cancelled and the other students are told. Completed sessions and reviews stay.
                        If you only want to block the student, use Suspend instead.
                    </p>
                    <Label text={`Type ${user.email} to confirm`}>
                        <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className={INPUT} autoFocus />
                    </Label>
                </>
            )}
            {needsAmount && (
                <Label text={`Credits (1 to ${MAX_GRANT})`}>
                    <input type="number" min="1" max={MAX_GRANT} value={amount} onChange={(e) => setAmount(e.target.value)} className={INPUT} autoFocus />
                </Label>
            )}
            {!isDelete && (
                <Label text={kind === 'suspend' ? 'Reason (the student will see it)' : 'Note to the student (optional)'}>
                    <textarea rows={3} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className={TEXTAREA} />
                    <span className="text-xs text-gray-400">{text.length}/200</span>
                </Label>
            )}

            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="btn btn-sm btn-ghost">Cancel</button>
                <button type="button" disabled={busy || (needsAmount && !amountOk) || (isDelete && confirm.trim().toLowerCase() !== user.email)} onClick={() => onSubmit({ amount: Number(amount), text: text.trim(), confirm: confirm.trim() })} className={kind === 'suspend' || isDelete ? DANGER_BTN : PRIMARY_BTN}>
                    {busy ? <span className="loading loading-spinner loading-xs" /> : null}
                    {isDelete ? 'Delete user' : kind === 'suspend' ? 'Suspend user' : kind === 'approve' ? 'Approve' : 'Give credits'}
                </button>
            </div>
        </Modal>
    );
}

// ---- One user in detail (loads its own data) ----
function DetailsModal({ api, user, onClose }) {
    const [info, setInfo] = useState(null);

    useEffect(() => {
        let alive = true;
        api.details(user.email)
            .then((res) => alive && setInfo(res))
            .catch((error) => {
                showToast('error', getErrorMessage(error));
                onClose();
            });
        return () => { alive = false; };
    }, [api, user.email, onClose]);

    const u = info?.user ?? user;

    return (
        <Modal title="Student details" onClose={onClose} wide>
            <div className="flex items-center gap-3">
                <Avatar gender={u.gender} name={u.name} size={56} />
                <div className="min-w-0">
                    <p className="truncate text-lg font-black text-gray-900">{u.name}</p>
                    <p className="truncate text-xs text-gray-500">{u.email}</p>
                    <p className="truncate text-xs text-gray-500">{[u.university, u.department].filter(Boolean).join(' · ') || 'No university added'}</p>
                </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
                <Chip color={u.status === 'suspended' ? PALETTE.pink : PALETTE.mint}>{u.status === 'suspended' ? 'Suspended' : 'Active'}</Chip>
                <Chip color={`${PALETTE.sky}99`}>Balance {u.credits}</Chip>
                <Chip color={`${PALETTE.lavender}99`}>{u.completedSessions} completed sessions</Chip>
                {u.createdAt && <Chip>Joined {formatDate(u.createdAt)}</Chip>}
            </div>
            {u.status === 'suspended' && (
                <p className="mt-3 rounded-2xl bg-rose-50 p-3 text-xs font-semibold text-rose-600">
                    Suspended{u.suspendedByName ? ` by ${u.suspendedByName}` : ''} · {formatDate(u.suspendedAt)}{u.suspendReason ? ` · ${u.suspendReason}` : ''}
                </p>
            )}

            {!info ? (
                <p className="py-8 text-center text-sm text-gray-400"><span className="loading loading-spinner loading-sm" /></p>
            ) : (
                <>
                    <h4 className="mb-2 mt-5 text-sm font-extrabold text-gray-900">Credit history <span className="font-semibold text-gray-400">({info.credits.received} received)</span></h4>
                    {info.credits.history.length === 0 ? (
                        <p className="rounded-2xl bg-gray-50 p-3 text-center text-xs text-gray-400">No credit requests yet.</p>
                    ) : (
                        <ul className="space-y-1.5">
                            {info.credits.history.map((h) => (
                                <li key={h.id} className="flex items-center gap-3 rounded-2xl border border-gray-100 p-2.5 text-xs">
                                    <span className="rounded-xl px-2 py-1 font-black" style={{ backgroundColor: REQUEST_COLOR[h.status], color: INK }}>{h.status === 'approved' ? h.grantedAmount : h.amount}</span>
                                    <span className="min-w-0 flex-1 truncate text-gray-600">{REQUEST_LABEL[h.status]}{h.source === 'admin' ? ' · given by admin' : ''}{h.reason ? ` · ${h.reason}` : ''}</span>
                                    <span className="text-gray-400">{timeAgo(h.createdAt)}</span>
                                </li>
                            ))}
                        </ul>
                    )}

                    <h4 className="mb-2 mt-5 text-sm font-extrabold text-gray-900">Recent sessions</h4>
                    {info.sessions.length === 0 ? (
                        <p className="rounded-2xl bg-gray-50 p-3 text-center text-xs text-gray-400">No sessions yet.</p>
                    ) : (
                        <ul className="space-y-1.5">
                            {info.sessions.map((s) => (
                                <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-gray-100 p-2.5 text-xs">
                                    <Chip color={s.role === 'teacher' ? PALETTE.lavender : PALETTE.pink}>{s.role === 'teacher' ? 'Taught' : 'Learned'}</Chip>
                                    <span className="min-w-0 flex-1 truncate font-semibold text-gray-700">{s.topic}</span>
                                    <span className="text-gray-400">{s.date} · {s.status}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </Modal>
    );
}

// ---- One user card ----
function UserCard({ u, onAction, busy }) {
    const suspended = u.status === 'suspended';
    const shown = u.pendingRequests.slice(0, 2);

    return (
        <li className="mu-lift rounded-3xl border border-gray-100 bg-white p-4 shadow-sm md:p-5">
            <div className="flex gap-3">
                <Avatar gender={u.gender} name={u.name} size={48} className={suspended ? 'opacity-50 grayscale' : ''} />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-extrabold text-gray-900">{u.name}</h3>
                        <Chip color={suspended ? PALETTE.pink : PALETTE.mint}>{suspended ? 'Suspended' : 'Active'}</Chip>
                        {u.pendingRequests.length > 0 && <Chip color={GOLD_SOFT}>{u.pendingRequests.length} credit {u.pendingRequests.length === 1 ? 'request' : 'requests'}</Chip>}
                    </div>
                    <p className="truncate text-xs text-gray-500">{u.email}</p>
                    <p className="truncate text-xs text-gray-400">{[u.university, u.department].filter(Boolean).join(' · ') || 'No university added'}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        <Chip color={`${PALETTE.lavender}99`}>{u.completedSessions} completed sessions</Chip>
                        {u.createdAt && <Chip>Joined {formatDate(u.createdAt)}</Chip>}
                    </div>
                    {suspended && u.suspendReason && <p className="mt-2 text-xs font-semibold text-rose-600">Reason: {u.suspendReason}</p>}
                </div>
                <div className="shrink-0 rounded-2xl px-4 py-2 text-center" style={{ backgroundColor: PALETTE.sky, color: INK }}>
                    <p className="text-2xl font-black leading-none">{u.credits}</p>
                    <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wide opacity-70">credits</p>
                </div>
            </div>

            {shown.length > 0 && (
                <ul className="mt-4 space-y-2">
                    {shown.map((r) => (
                        <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl p-3" style={{ backgroundColor: `${GOLD_SOFT}55` }}>
                            <FaHourglassHalf size={13} className="shrink-0" style={{ color: INK }} />
                            <div className="min-w-0 flex-1 text-sm">
                                <p className="font-bold text-gray-900">Asked for {r.amount} credits <span className="text-xs font-medium text-gray-500">· {timeAgo(r.createdAt)}</span></p>
                                {r.reason && <p className="flex gap-1.5 truncate text-xs text-gray-600"><FaQuoteLeft size={8} className="mt-1 shrink-0 text-gray-400" /> {r.reason}</p>}
                            </div>
                            <button type="button" disabled={busy || suspended} onClick={() => onAction('approve', u, r)} className={PRIMARY_BTN} title={suspended ? 'Reactivate the user first' : ''}>
                                <FaCheck size={11} /> Approve
                            </button>
                        </li>
                    ))}
                    {u.pendingRequests.length > shown.length && (
                        <li className="text-xs font-semibold text-gray-400">+{u.pendingRequests.length - shown.length} more in the credit desk</li>
                    )}
                </ul>
            )}

            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3">
                <button type="button" onClick={() => onAction('details', u)} className="btn btn-sm btn-ghost"><FaEye size={11} /> Details</button>
                <button type="button" disabled={busy || suspended} onClick={() => onAction('grant', u)} className="btn btn-sm btn-outline" title={suspended ? 'Reactivate the user first' : ''}>
                    <FaCoins size={11} /> Give credits
                </button>
                {suspended ? (
                    <button type="button" disabled={busy} onClick={() => onAction('reactivate', u)} className={PRIMARY_BTN}><FaUndo size={10} /> Reactivate</button>
                ) : (
                    <button type="button" disabled={busy} onClick={() => onAction('suspend', u)} className="btn btn-sm btn-ghost text-rose-500 hover:bg-rose-50"><FaBan size={11} /> Suspend</button>
                )}
                <button type="button" disabled={busy} onClick={() => onAction('delete', u)} className="btn btn-sm btn-ghost text-rose-600 hover:bg-rose-50"><FaTrashAlt size={11} /> Delete</button>
            </div>
        </li>
    );
}

// ---------------------------------------------------------------------
// E) UsersApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class UsersApi {
    constructor(http, email) {
        this.http = http;
        const admin = encodeURIComponent(email ?? '');
        this.base = `/admin/users/${admin}`;
        this.creditBase = `/admin/credit-requests/${admin}`;
    }

    userUrl(target) {
        return `${this.base}/${encodeURIComponent(target)}`;
    }

    async list(params) {
        return (await this.http.get(this.base, { params }))?.data;
    }

    async details(target) {
        return (await this.http.get(`${this.userUrl(target)}/details`))?.data;
    }

    async suspend(target, reason) {
        return (await this.http.patch(`${this.userUrl(target)}/suspend`, { reason }))?.data;
    }

    async reactivate(target) {
        return (await this.http.patch(`${this.userUrl(target)}/reactivate`))?.data;
    }

    async giveCredits(target, body) {
        return (await this.http.post(`${this.userUrl(target)}/credits`, body))?.data;
    }

    async remove(target, confirmEmail) {
        return (await this.http.delete(this.userUrl(target), { data: { confirmEmail } }))?.data;
    }

    // uses the credit desk route, so the request, the wallet and the notification stay in sync
    async approveRequest(requestId, body) {
        return (await this.http.patch(`${this.creditBase}/${requestId}/approve`, body))?.data;
    }
}

// ---------------------------------------------------------------------
// F) ManageUsersView — the class component
// ---------------------------------------------------------------------
class ManageUsersView extends Component {
    constructor(props) {
        super(props);
        this.api = new UsersApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;
        this.searchTimer = null;

        this.state = {
            data: { items: [], page: 1, hasMore: false, total: 0, stats: null },
            loading: true,
            loadError: '',
            status: '',
            pendingOnly: false,
            search: '',
            q: '',
            sort: 'newest',
            page: 1,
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
            this.api = new UsersApi(this.props.axiosSecure, this.props.email);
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

        const { status, pendingOnly, q, sort, page } = this.state;
        if (!silent) this.safeSetState({ loading: true, loadError: '' });
        try {
            const data = await this.api.list({ status, q, sort, page, limit: 10, ...(pendingOnly ? { pending: 'true' } : {}) });
            this.safeSetState({ data, loading: false, loadError: '' });
        } catch (error) {
            if (!silent) this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    setFilter = (patch) => this.setState({ ...patch, page: 1 }, () => this.load(false));

    onSearch = (value) => {
        this.setState({ search: value });
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.setFilter({ q: value.trim() }), 350);
    };

    goToPage = (page) => this.setState({ page }, () => this.load(false));

    // ---------- actions ----------
    onAction = async (kind, user, request) => {
        if (kind !== 'reactivate') {
            this.setState({ modal: { kind, user, request } });
            return;
        }
        this.setState({ busy: true });
        try {
            await this.api.reactivate(user.email);
            showToast('success', `${user.name} is active again`);
            await this.load(true);
        } catch (error) {
            showToast('error', getErrorMessage(error));
        } finally {
            this.safeSetState({ busy: false });
        }
    };

    submitModal = async ({ amount, text, confirm }) => {
        const { kind, user, request } = this.state.modal;
        this.setState({ busy: true });
        try {
            if (kind === 'suspend') {
                await this.api.suspend(user.email, text);
                showToast('success', `${user.name} was suspended`);
            } else if (kind === 'delete') {
                const res = await this.api.remove(user.email, confirm);
                showToast('success', `${user.name} was deleted${res?.cancelledSessions ? ` · ${res.cancelledSessions} open sessions cancelled` : ''}`);
            } else if (kind === 'grant') {
                await this.api.giveCredits(user.email, { amount, note: text });
                showToast('success', `Gave ${amount} credits to ${user.name}`);
            } else {
                await this.api.approveRequest(request.id, { amount, note: text });
                showToast('success', `Approved ${amount} credits for ${user.name}`);
            }
            this.safeSetState({ modal: null });
            await this.load(true);
        } catch (error) {
            showToast('error', getErrorMessage(error));
        } finally {
            this.safeSetState({ busy: false });
        }
    };

    closeModal = () => this.setState({ modal: null });

    // =================================================================
    //  RENDER HELPERS
    // =================================================================
    renderHero() {
        return (
            <section className="mu-grad relative overflow-hidden rounded-[2rem] border border-white p-6 shadow-sm md:p-8" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.pink}, ${PALETTE.lavender}, ${PALETTE.sky})`, color: INK }}>
                <span aria-hidden="true" className="mu-blob pointer-events-none absolute -left-12 -top-14 h-52 w-52 rounded-full bg-white/40 blur-2xl" />
                <span aria-hidden="true" className="mu-blob pointer-events-none absolute -bottom-16 right-1/3 h-52 w-52 rounded-full bg-white/30 blur-2xl" style={{ '--dur': '24s' }} />
                <div className="relative flex flex-wrap items-end justify-between gap-6">
                    <Reveal>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold uppercase tracking-wider backdrop-blur">
                            <FaUsers size={11} /> Admin user management
                        </p>
                        <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">Manage users</h1>
                        <p className="mt-2 max-w-xl text-base font-medium opacity-80">{getSummary(this.state.data?.stats)}</p>
                    </Reveal>
                </div>
            </section>
        );
    }

    renderKpis() {
        const stats = this.state.data?.stats;
        if (!stats) return null;

        const cards = [
            { key: 'total', icon: FaUsers, label: 'Students', color: PALETTE.lavender, value: stats.total, hint: 'All accounts', on: () => this.setFilter({ status: '', pendingOnly: false }) },
            { key: 'active', icon: FaUserCheck, label: 'Active', color: PALETTE.mint, value: stats.active, hint: 'Can use the platform', on: () => this.setFilter({ status: 'active', pendingOnly: false }) },
            { key: 'suspended', icon: FaUserSlash, label: 'Suspended', color: PALETTE.pink, value: stats.suspended, hint: 'Blocked by an admin', on: () => this.setFilter({ status: 'suspended', pendingOnly: false }) },
            { key: 'waiting', icon: FaHourglassHalf, label: 'Asked for credits', color: GOLD_SOFT, value: stats.withPendingRequests, hint: `${stats.creditsInCirculation} credits in wallets`, on: () => this.setFilter({ status: '', pendingOnly: true }) },
        ];

        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map((c, i) => {
                    const Icon = c.icon;
                    return (
                        <Reveal key={c.key} delay={i * 90} className="h-full">
                            <button type="button" onClick={c.on} className="mu-lift flex h-full w-full flex-col rounded-3xl p-5 text-left" style={{ backgroundImage: `linear-gradient(135deg, ${c.color}, ${c.color}99)`, color: INK }}>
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
        const { status, pendingOnly, search, sort } = this.state;
        return (
            <Reveal>
                <section className={`${CARD} flex flex-wrap items-center gap-3 p-4`}>
                    <div className="flex flex-wrap gap-1.5" role="tablist">
                        {STATUS_TABS.map((t) => {
                            const active = status === t.value;
                            return (
                                <button key={t.label} type="button" role="tab" aria-selected={active} onClick={() => this.setFilter({ status: t.value })} className="rounded-full px-4 py-1.5 text-xs font-extrabold transition hover:-translate-y-0.5" style={{ backgroundColor: active ? t.color : '#f3f4f6', color: INK, boxShadow: active ? `0 0 0 2px ${ACCENT}55` : 'none' }}>
                                    {t.label}
                                </button>
                            );
                        })}
                        <button type="button" aria-pressed={pendingOnly} onClick={() => this.setFilter({ pendingOnly: !pendingOnly })} className="rounded-full px-4 py-1.5 text-xs font-extrabold transition hover:-translate-y-0.5" style={{ backgroundColor: pendingOnly ? GOLD_SOFT : '#f3f4f6', color: INK, boxShadow: pendingOnly ? `0 0 0 2px ${ACCENT}55` : 'none' }}>
                            Asked for credits
                        </button>
                    </div>
                    <label className="relative ml-auto min-w-[200px] flex-1 sm:max-w-xs">
                        <FaSearch size={12} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input value={search} onChange={(e) => this.onSearch(e.target.value)} placeholder="Search name, email or university" aria-label="Search users" className={`${INPUT} input-sm pl-9`} />
                    </label>
                    <select value={sort} onChange={(e) => this.setFilter({ sort: e.target.value })} aria-label="Sort users" className="select select-bordered select-sm bg-white">
                        <option value="newest">Newest first</option>
                        <option value="name">Name A to Z</option>
                        <option value="credits">Most credits</option>
                    </select>
                </section>
            </Reveal>
        );
    }

    renderList() {
        const { data, busy, page } = this.state;

        if (data.items.length === 0) {
            return (
                <div className="rounded-3xl bg-gray-50 px-4 py-14 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: PALETTE.sky, color: INK }}><FaInbox size={18} /></span>
                    <p className="text-sm font-semibold text-gray-700">No users found</p>
                    <p className="text-xs text-gray-400">Try another filter or clear the search.</p>
                </div>
            );
        }

        return (
            <>
                <ul className="space-y-4">
                    {data.items.map((u, i) => (
                        <Reveal key={u.email} delay={Math.min(i, 5) * 60}>
                            <UserCard u={u} onAction={this.onAction} busy={busy} />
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

        if (loading && !data.stats) return <Loading message="Loading users..." />;

        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load the users</p>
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
                <div className={loading ? 'pointer-events-none opacity-60 transition' : 'transition'}>
                    <p className="mb-3 px-1 text-xs font-semibold text-gray-400">{data.total} {data.total === 1 ? 'user' : 'users'}</p>
                    {this.renderList()}
                </div>

                {modal && modal.kind === 'details' && <DetailsModal api={this.api} user={modal.user} onClose={this.closeModal} />}
                {modal && modal.kind !== 'details' && (
                    <ActionModal key={modal.kind + modal.user.email + (modal.request?.id ?? '')} modal={modal} busy={busy} onClose={this.closeModal} onSubmit={this.submitModal} />
                )}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component — it only calls hooks and passes props
// ---------------------------------------------------------------------
export default function ManageUsers() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};

    return <ManageUsersView axiosSecure={axiosSecure} email={(user?.email ?? '').trim().toLowerCase()} />;
}