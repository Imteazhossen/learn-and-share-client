// src/Pages/DashBoard/Admin/CreditRequests.jsx
// =====================================================================
//  LEARN&SHARE — ADMIN CREDIT DESK  (class-based component)
//  Same look as UserOverview: pastel palette, rounded cards, hero gradient,
//  scroll reveal, count-up numbers, DaisyUI buttons, react-toastify, react-icons.
//
//  File map:
//    A) Imports + settings     D) Small pieces (Reveal, CountUp, Avatar, modals)
//    B) Helper functions       E) CreditApi (server calls only)
//    C) Page CSS               F) CreditRequestsView (class component)
//                              G) CreditRequests (export, hands hooks to the class)
// =====================================================================

import React, { Component, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
    FaCoins, FaCheck, FaTimes, FaTrashAlt, FaUndo, FaHourglassHalf, FaSearch, FaPlus,
    FaChevronLeft, FaChevronRight, FaQuoteLeft, FaInbox, FaUserCheck, FaBan, FaHistory,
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
    { value: '', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Declined' },
];
const STATUS_INFO = {
    pending: { label: 'Pending', color: GOLD_SOFT },
    approved: { label: 'Approved', color: PALETTE.mint },
    rejected: { label: 'Declined', color: PALETTE.pink },
};

const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';
const PRIMARY_BTN = 'btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700';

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
    value ? new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '-';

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
    const n = stats?.pending?.count ?? 0;
    if (!stats) return '';
    if (n === 0) return 'All caught up. No requests are waiting for you.';
    return `${n} ${n === 1 ? 'request is' : 'requests are'} waiting, asking for ${stats.pending.credits} credits in total.`;
};

// ---------------------------------------------------------------------
// C) PAGE CSS
// ---------------------------------------------------------------------
const PAGE_CSS = `
  @keyframes cr-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(28px, -22px) scale(1.1); } }
  @keyframes cr-grad { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes cr-ping { 0% { box-shadow: 0 0 0 0 rgba(108, 114, 232, 0.5); } 100% { box-shadow: 0 0 0 10px rgba(108, 114, 232, 0); } }
  @keyframes cr-pop { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: none; } }
  .cr-blob { animation: cr-blob var(--dur, 18s) ease-in-out infinite; }
  .cr-grad { background-size: 220% 220%; animation: cr-grad 14s ease infinite; }
  .cr-ping { animation: cr-ping 1.8s ease-out infinite; }
  .cr-pop  { animation: cr-pop 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
  .cr-reveal { opacity: 0; transform: translateY(28px) scale(0.98); transition: opacity 0.7s ease var(--d, 0ms), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms); }
  .cr-reveal.is-in { opacity: 1; transform: none; }
  .cr-lift { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .cr-lift:hover { transform: translateY(-4px); box-shadow: 0 16px 32px -20px rgba(31, 37, 71, 0.4); }
  .cr-slide { transition: transform 0.3s ease, box-shadow 0.3s ease; }
  .cr-slide:hover { transform: translateX(4px); box-shadow: 0 12px 26px -18px rgba(31, 37, 71, 0.45); }
  @media (prefers-reduced-motion: reduce) {
    .cr-blob, .cr-grad, .cr-ping, .cr-pop { animation: none !important; }
    .cr-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    .cr-lift, .cr-slide { transition: none; }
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
    return <div ref={ref} className={`cr-reveal ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>{children}</div>;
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

function Chip({ children, color = '#f3f4f6' }) {
    return <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: color, color: INK }}>{children}</span>;
}

function Modal({ title, onClose, children }) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" aria-label={title} className={`${CARD} cr-pop w-full max-w-md p-6 shadow-xl`}>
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

// ---- Approve / decline / delete (single or bulk) ----
function ActionModal({ modal, busy, onClose, onSubmit }) {
    const { kind, request, count } = modal;
    const isBulk = kind.startsWith('bulk-');
    const action = kind.replace('bulk-', '');
    const [amount, setAmount] = useState(request?.amount ?? 1);
    const [text, setText] = useState('');

    const amountOk = Number.isInteger(Number(amount)) && Number(amount) >= 1 && Number(amount) <= MAX_GRANT;
    const disabled = busy || (action === 'approve' && !isBulk && !amountOk);
    const who = isBulk ? `${count} requests` : `${request?.name}'s request`;
    const title = { approve: `Approve ${who}`, decline: `Decline ${who}`, delete: isBulk ? `Delete ${count} requests?` : 'Delete this request?' }[action];

    return (
        <Modal title={title} onClose={onClose}>
            {action === 'approve' && !isBulk && (
                <>
                    <p className="mb-3 rounded-2xl bg-gray-50 p-3 text-sm text-gray-600">
                        Asked for <b>{request.amount}</b> credits. Current balance: <b>{request.student.balance}</b>.
                    </p>
                    <Label text={`Credits to give (1 to ${MAX_GRANT})`}>
                        <input type="number" min="1" max={MAX_GRANT} value={amount} onChange={(e) => setAmount(e.target.value)} className={INPUT} />
                    </Label>
                </>
            )}
            {action === 'approve' && isBulk && <p className="mb-3 text-sm text-gray-600">Each student gets the amount they asked for.</p>}
            {action === 'delete' && (
                <p className="mb-3 rounded-2xl bg-gray-50 p-3 text-sm text-gray-600">
                    Pending and declined requests are removed for good. Approved requests are only hidden here. The student keeps the credits and the wallet history.
                </p>
            )}
            {action !== 'delete' && (
                <Label text={action === 'decline' ? 'Reason (the student will see it)' : 'Note to the student (optional)'}>
                    <textarea rows={3} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className={TEXTAREA} />
                    <span className="text-xs text-gray-400">{text.length}/200</span>
                </Label>
            )}
            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="btn btn-sm btn-ghost">Cancel</button>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSubmit({ amount: Number(amount), text: text.trim() })}
                    className={action === 'approve' ? PRIMARY_BTN : 'btn btn-sm border-0 bg-rose-500 text-white hover:bg-rose-600'}
                >
                    {busy ? <span className="loading loading-spinner loading-xs" /> : null}
                    {action === 'approve' ? 'Approve' : action === 'decline' ? 'Decline' : 'Delete'}
                </button>
            </div>
        </Modal>
    );
}

// ---- Give credits without a request ----
function GrantModal({ api, onClose, onDone }) {
    const [q, setQ] = useState('');
    const [results, setResults] = useState([]);
    const [student, setStudent] = useState(null);
    const [amount, setAmount] = useState(5);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (student || q.trim().length < 2) {
            setResults([]);
            return undefined;
        }
        const timer = setTimeout(async () => {
            try {
                setResults(await api.students(q.trim()));
            } catch (error) {
                showToast('error', getErrorMessage(error));
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [q, student, api]);

    const amountOk = Number.isInteger(Number(amount)) && Number(amount) >= 1 && Number(amount) <= MAX_GRANT;

    const submit = async () => {
        setBusy(true);
        try {
            await api.grant({ studentEmail: student.email, amount: Number(amount), note: note.trim() });
            showToast('success', `Gave ${amount} credits to ${student.name}`);
            onDone();
        } catch (error) {
            showToast('error', getErrorMessage(error));
            setBusy(false);
        }
    };

    return (
        <Modal title="Give credits to a student" onClose={onClose}>
            {student ? (
                <div className="mb-3 flex items-center gap-3 rounded-2xl p-3" style={{ backgroundColor: `${PALETTE.sky}66` }}>
                    <Avatar gender={student.gender} name={student.name} size={38} />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-gray-900">{student.name}</p>
                        <p className="truncate text-xs text-gray-600">{student.email} · balance {student.credits}</p>
                    </div>
                    <button type="button" onClick={() => setStudent(null)} className="btn btn-xs btn-ghost">Change</button>
                </div>
            ) : (
                <Label text="Find a student">
                    <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or university" className={INPUT} />
                    {results.length > 0 && (
                        <ul className="mt-2 max-h-52 space-y-1.5 overflow-auto">
                            {results.map((s) => (
                                <li key={s.email}>
                                    <button type="button" onClick={() => setStudent(s)} className="cr-slide flex w-full items-center gap-3 rounded-2xl border border-gray-100 p-2.5 text-left">
                                        <Avatar gender={s.gender} name={s.name} size={32} />
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-bold text-gray-900">{s.name}</span>
                                            <span className="block truncate text-xs text-gray-500">{s.email} · {s.university || 'No university'} · balance {s.credits}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {q.trim().length >= 2 && results.length === 0 && <p className="mt-2 text-xs text-gray-400">No matching students.</p>}
                </Label>
            )}
            <Label text={`Credits (1 to ${MAX_GRANT})`}>
                <input type="number" min="1" max={MAX_GRANT} value={amount} onChange={(e) => setAmount(e.target.value)} className={INPUT} />
            </Label>
            <Label text="Note (optional)">
                <textarea rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className={TEXTAREA} />
            </Label>
            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="btn btn-sm btn-ghost">Cancel</button>
                <button type="button" disabled={!student || !amountOk || busy} onClick={submit} className={PRIMARY_BTN}>
                    {busy ? <span className="loading loading-spinner loading-xs" /> : <FaCoins size={11} />} Give credits
                </button>
            </div>
        </Modal>
    );
}

// ---- One request ----
function RequestCard({ r, selected, onSelect, onAction, busy }) {
    const s = r.student;
    const info = STATUS_INFO[r.status] ?? STATUS_INFO.pending;
    const amount = r.status === 'approved' ? r.grantedAmount : r.amount;

    return (
        <li className="cr-lift rounded-3xl border border-gray-100 bg-white p-4 shadow-sm md:p-5">
            <div className="flex gap-3">
                <input type="checkbox" checked={selected} onChange={() => onSelect(r.id)} aria-label={`Select ${r.name}`} className="checkbox checkbox-sm mt-2" />
                <Avatar gender={r.gender} name={r.name} size={44} />

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-extrabold text-gray-900">{r.name}</h3>
                        <Chip color={info.color}>{info.label}</Chip>
                        {r.source === 'admin' && <Chip color={PALETTE.lavender}>Given by admin</Chip>}
                    </div>
                    <p className="truncate text-xs text-gray-500">
                        {r.email}{r.university ? ` · ${r.university}` : ''}{r.department ? ` · ${r.department}` : ''}
                    </p>

                    {r.reason && (
                        <p className="mt-2 flex gap-2 text-sm text-gray-600"><FaQuoteLeft size={9} className="mt-1.5 shrink-0 text-gray-300" /> {r.reason}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                        <Chip color={`${PALETTE.mint}99`}>Balance {s.balance}</Chip>
                        <Chip color={`${PALETTE.lavender}99`}>{s.completedSessions} completed sessions</Chip>
                        <Chip color={`${PALETTE.sky}99`}>{s.earlierRequests} earlier requests</Chip>
                        <Chip color={`${PALETTE.pink}99`}>{s.earlierApprovedCredits} credits received before</Chip>
                        {!s.exists && <Chip color="#fecaca">Account not found</Chip>}
                    </div>

                    {r.status === 'approved' && (
                        <p className="mt-2 text-xs font-semibold text-emerald-700">
                            Gave {r.grantedAmount} credits{r.respondedByName ? ` · ${r.respondedByName}` : ''} · {formatDate(r.respondedAt)}{r.adminNote ? ` · ${r.adminNote}` : ''}
                        </p>
                    )}
                    {r.status === 'rejected' && (
                        <p className="mt-2 text-xs font-semibold text-rose-600">
                            Declined{r.respondedByName ? ` by ${r.respondedByName}` : ''} · {formatDate(r.respondedAt)}{r.declineReason ? ` · ${r.declineReason}` : ''}
                        </p>
                    )}
                </div>

                <div className="flex shrink-0 flex-col items-center justify-start">
                    <div className="rounded-2xl px-4 py-2 text-center" style={{ backgroundColor: info.color, color: INK }}>
                        <p className="text-2xl font-black leading-none">{amount}</p>
                        <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wide opacity-70">credits</p>
                    </div>
                    <p className="mt-1.5 text-[11px] text-gray-400" title={formatDate(r.createdAt)}>{timeAgo(r.createdAt)}</p>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3">
                {r.status === 'pending' && (
                    <>
                        <button type="button" disabled={busy} onClick={() => onAction('approve', r)} className={PRIMARY_BTN}><FaCheck size={11} /> Approve</button>
                        <button type="button" disabled={busy} onClick={() => onAction('decline', r)} className="btn btn-sm btn-outline"><FaTimes size={11} /> Decline</button>
                    </>
                )}
                {r.status === 'rejected' && (
                    <button type="button" disabled={busy} onClick={() => onAction('reopen', r)} className="btn btn-sm btn-outline"><FaUndo size={10} /> Reopen</button>
                )}
                <button type="button" disabled={busy} onClick={() => onAction('delete', r)} className="btn btn-sm btn-ghost text-rose-500 hover:bg-rose-50"><FaTrashAlt size={11} /> Delete</button>
            </div>
        </li>
    );
}

// ---------------------------------------------------------------------
// E) CreditApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class CreditApi {
    constructor(http, email) {
        this.http = http;
        this.base = `/admin/credit-requests/${encodeURIComponent(email ?? '')}`;
    }

    async list(params) {
        return (await this.http.get(this.base, { params }))?.data;
    }

    async students(q) {
        return (await this.http.get(`${this.base}/students`, { params: { q } }))?.data ?? [];
    }

    async act(id, action, body) {
        return (await this.http.patch(`${this.base}/${id}/${action}`, body))?.data;
    }

    async remove(id) {
        return (await this.http.delete(`${this.base}/${id}`))?.data;
    }

    async bulk(body) {
        return (await this.http.post(`${this.base}/bulk`, body))?.data;
    }

    async grant(body) {
        return (await this.http.post(`${this.base}/grant`, body))?.data;
    }
}

// ---------------------------------------------------------------------
// F) CreditRequestsView — the class component
// ---------------------------------------------------------------------
class CreditRequestsView extends Component {
    constructor(props) {
        super(props);
        this.api = new CreditApi(props?.axiosSecure, props?.email);
        this.isAlive = false;
        this.pollTimer = null;
        this.searchTimer = null;

        this.state = {
            data: { items: [], page: 1, hasMore: false, total: 0, stats: null },
            loading: true,
            loadError: '',
            status: 'pending',
            search: '',
            q: '',
            sort: 'newest',
            page: 1,
            selected: new Set(),
            modal: null,
            grantOpen: false,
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
            this.api = new CreditApi(this.props.axiosSecure, this.props.email);
            this.load(false);
        }
    }

    componentWillUnmount() {
        this.isAlive = false;
        clearInterval(this.pollTimer);
        clearTimeout(this.searchTimer);
    }

    safeSetState = (update, callback) => {
        if (this.isAlive) this.setState(update, callback);
    };

    // ---------- loading ----------
    load = async (silent) => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }
        if (silent && typeof document !== 'undefined' && document.hidden) return;

        const { status, q, sort, page } = this.state;
        if (!silent) this.safeSetState({ loading: true, loadError: '' });
        try {
            const data = await this.api.list({ status, q, sort, page, limit: 10 });
            this.safeSetState((prev) => ({
                data,
                loading: false,
                loadError: '',
                // keep only ids that are still on the page
                selected: new Set([...prev.selected].filter((id) => data.items.some((r) => r.id === id))),
            }));
        } catch (error) {
            if (!silent) this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    // change a filter, go back to page 1, then reload
    setFilter = (patch) => this.setState({ ...patch, page: 1, selected: new Set() }, () => this.load(false));

    onSearch = (value) => {
        this.setState({ search: value });
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.setFilter({ q: value.trim() }), 350);
    };

    goToPage = (page) => this.setState({ page, selected: new Set() }, () => this.load(false));

    // ---------- selection ----------
    toggle = (id) =>
        this.setState((prev) => {
            const next = new Set(prev.selected);
            next.has(id) ? next.delete(id) : next.add(id);
            return { selected: next };
        });

    toggleAll = () =>
        this.setState((prev) => {
            const ids = prev.data.items.map((r) => r.id);
            const all = ids.length > 0 && ids.every((id) => prev.selected.has(id));
            return { selected: all ? new Set() : new Set(ids) };
        });

    // ---------- actions ----------
    onAction = async (kind, request) => {
        if (kind !== 'reopen') {
            this.setState({ modal: { kind, request } });
            return;
        }
        this.setState({ busy: true });
        try {
            await this.api.act(request.id, 'reopen');
            showToast('success', `${request.name}'s request is pending again`);
            await this.load(true);
        } catch (error) {
            showToast('error', getErrorMessage(error));
        } finally {
            this.safeSetState({ busy: false });
        }
    };

    submitModal = async ({ amount, text }) => {
        const { modal, selected } = this.state;
        const { kind, request } = modal;
        this.setState({ busy: true });
        try {
            if (kind === 'approve') {
                await this.api.act(request.id, 'approve', { amount, note: text });
                showToast('success', `Gave ${amount} credits to ${request.name}`);
            } else if (kind === 'decline') {
                await this.api.act(request.id, 'decline', { reason: text });
                showToast('success', `Declined ${request.name}'s request`);
            } else if (kind === 'delete') {
                const res = await this.api.remove(request.id);
                showToast('success', res?.archived ? 'Hidden from this list. The student keeps the credits.' : 'Request deleted');
            } else {
                const res = await this.api.bulk({ action: kind.replace('bulk-', ''), ids: [...selected], reason: text, note: text });
                if (res?.failed?.length) showToast('warning', `${res.done} done, ${res.failed.length} failed: ${res.failed[0].message}`);
                else showToast('success', `${res?.done ?? 0} requests updated`);
            }
            this.safeSetState({ modal: null, selected: new Set() });
            await this.load(true);
        } catch (error) {
            showToast('error', getErrorMessage(error));
        } finally {
            this.safeSetState({ busy: false });
        }
    };

    // =================================================================
    //  RENDER HELPERS
    // =================================================================
    renderHero() {
        const stats = this.state.data?.stats;
        const waiting = stats?.pending?.count ?? 0;

        return (
            <section className="cr-grad relative overflow-hidden rounded-[2rem] border border-white p-6 shadow-sm md:p-8" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.lavender}, ${PALETTE.sky}, ${PALETTE.mint})`, color: INK }}>
                <span aria-hidden="true" className="cr-blob pointer-events-none absolute -left-12 -top-14 h-52 w-52 rounded-full bg-white/40 blur-2xl" />
                <span aria-hidden="true" className="cr-blob pointer-events-none absolute -bottom-16 right-1/3 h-52 w-52 rounded-full bg-white/30 blur-2xl" style={{ '--dur': '24s' }} />

                <div className="relative flex flex-wrap items-end justify-between gap-6">
                    <Reveal>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold uppercase tracking-wider backdrop-blur">
                            <FaCoins size={11} /> Admin credit desk
                        </p>
                        <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">Credit requests</h1>
                        <p className="mt-2 max-w-xl text-base font-medium opacity-80">{getSummary(stats)}</p>
                    </Reveal>
                    <Reveal delay={120}>
                        <div className="flex flex-wrap items-center gap-2">
                            {waiting > 0 && (
                                <button type="button" onClick={() => this.setFilter({ status: 'pending' })} className="cr-ping inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-extrabold">
                                    <FaHourglassHalf size={11} /> {waiting} waiting · oldest {timeAgo(stats?.oldestPendingAt)}
                                </button>
                            )}
                            <button type="button" onClick={() => this.setState({ grantOpen: true })} className="btn btn-sm border-0 bg-white text-gray-800 shadow transition hover:-translate-y-0.5">
                                <FaPlus size={11} /> Give credits
                            </button>
                        </div>
                    </Reveal>
                </div>
            </section>
        );
    }

    renderKpis() {
        const stats = this.state.data?.stats;
        if (!stats) return null;

        const cards = [
            { key: 'pending', icon: FaHourglassHalf, label: 'Waiting for you', color: GOLD_SOFT, value: stats.pending.count, hint: `${stats.pending.credits} credits asked`, status: 'pending' },
            { key: 'approved', icon: FaUserCheck, label: 'Approved', color: PALETTE.mint, value: stats.approved.count, hint: `${stats.approved.credits} credits given`, status: 'approved' },
            { key: 'rejected', icon: FaBan, label: 'Declined', color: PALETTE.pink, value: stats.rejected.count, hint: 'Can be reopened', status: 'rejected' },
            { key: 'given', icon: FaCoins, label: 'Credits given', color: PALETTE.sky, value: stats.grantedTotal, hint: `${stats.grantedThisMonth} this month · ${stats.grantedLast7Days} in 7 days`, status: 'approved' },
        ];

        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map((c, i) => {
                    const Icon = c.icon;
                    return (
                        <Reveal key={c.key} delay={i * 90} className="h-full">
                            <button type="button" onClick={() => this.setFilter({ status: c.status })} className="cr-lift flex h-full w-full flex-col rounded-3xl p-5 text-left" style={{ backgroundImage: `linear-gradient(135deg, ${c.color}, ${c.color}99)`, color: INK }}>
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
        const { status, search, sort } = this.state;
        return (
            <Reveal>
                <section className={`${CARD} flex flex-wrap items-center gap-3 p-4`}>
                    <div className="flex flex-wrap gap-1.5" role="tablist">
                        {STATUS_TABS.map((t, i) => {
                            const active = status === t.value;
                            return (
                                <button key={t.label} type="button" role="tab" aria-selected={active} onClick={() => this.setFilter({ status: t.value })} className="rounded-full px-4 py-1.5 text-xs font-extrabold transition hover:-translate-y-0.5" style={{ backgroundColor: active ? [PALETTE.lavender, GOLD_SOFT, PALETTE.mint, PALETTE.pink][i] : '#f3f4f6', color: INK, boxShadow: active ? `0 0 0 2px ${ACCENT}55` : 'none' }}>
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>
                    <label className="relative ml-auto min-w-[200px] flex-1 sm:max-w-xs">
                        <FaSearch size={12} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input value={search} onChange={(e) => this.onSearch(e.target.value)} placeholder="Search name, email or reason" aria-label="Search requests" className={`${INPUT} input-sm pl-9`} />
                    </label>
                    <select value={sort} onChange={(e) => this.setFilter({ sort: e.target.value })} aria-label="Sort requests" className="select select-bordered select-sm bg-white">
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="amount">Biggest amount</option>
                    </select>
                </section>
            </Reveal>
        );
    }

    renderBulkBar() {
        const { data, selected } = this.state;
        if (data.items.length === 0) return null;
        const all = data.items.every((r) => selected.has(r.id));

        return (
            <div className="flex flex-wrap items-center gap-3 px-1 text-sm">
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-gray-600">
                    <input type="checkbox" checked={all} onChange={this.toggleAll} className="checkbox checkbox-sm" /> Select all on this page
                </label>
                {selected.size > 0 && (
                    <div className="cr-pop flex flex-wrap items-center gap-2 rounded-full px-3 py-1" style={{ backgroundColor: `${PALETTE.lavender}88` }}>
                        <span className="text-xs font-extrabold" style={{ color: INK }}>{selected.size} selected</span>
                        <button type="button" onClick={() => this.setState({ modal: { kind: 'bulk-approve', count: selected.size } })} className="btn btn-xs border-0 bg-blue-600 text-white hover:bg-blue-700">Approve</button>
                        <button type="button" onClick={() => this.setState({ modal: { kind: 'bulk-decline', count: selected.size } })} className="btn btn-xs btn-outline">Decline</button>
                        <button type="button" onClick={() => this.setState({ modal: { kind: 'bulk-delete', count: selected.size } })} className="btn btn-xs border-0 bg-rose-500 text-white hover:bg-rose-600">Delete</button>
                    </div>
                )}
                <span className="ml-auto text-xs font-semibold text-gray-400">{data.total} {data.total === 1 ? 'request' : 'requests'}</span>
            </div>
        );
    }

    renderList() {
        const { data, selected, busy, page } = this.state;

        if (data.items.length === 0) {
            return (
                <div className="rounded-3xl bg-gray-50 px-4 py-14 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: PALETTE.sky, color: INK }}><FaInbox size={18} /></span>
                    <p className="text-sm font-semibold text-gray-700">No requests here</p>
                    <p className="text-xs text-gray-400">Try another status or clear the search.</p>
                </div>
            );
        }

        return (
            <>
                <ul className="space-y-4">
                    {data.items.map((r, i) => (
                        <Reveal key={r.id} delay={Math.min(i, 5) * 60}>
                            <RequestCard r={r} selected={selected.has(r.id)} onSelect={this.toggle} onAction={this.onAction} busy={busy} />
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

    renderRecent() {
        const recent = this.state.data?.stats?.recent ?? [];
        if (recent.length === 0) return null;

        return (
            <Reveal>
                <section className={`${CARD} p-5 md:p-6`}>
                    <CardTitle icon={FaHistory} color={PALETTE.lavender} title="Recent decisions" subtitle="The last few answers given" />
                    <ul className="grid gap-2 md:grid-cols-2">
                        {recent.map((x) => {
                            const info = STATUS_INFO[x.status] ?? STATUS_INFO.pending;
                            return (
                                <li key={x.id} className="cr-slide flex items-center gap-3 rounded-2xl border border-gray-100 p-3">
                                    <span className="rounded-xl px-2.5 py-1 text-xs font-black" style={{ backgroundColor: info.color, color: INK }}>{x.amount}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-bold text-gray-900">{info.label}: {x.name}</span>
                                        <span className="block truncate text-xs text-gray-400">{x.by ? `${x.by} · ` : ''}{timeAgo(x.at)}</span>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            </Reveal>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError, modal, grantOpen, busy, data } = this.state;

        if (loading && !data.stats) return <Loading message="Opening the credit desk..." />;

        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load the credit requests</p>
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
                <div className="space-y-3">
                    {this.renderBulkBar()}
                    <div className={loading ? 'pointer-events-none opacity-60 transition' : 'transition'}>{this.renderList()}</div>
                </div>
                {this.renderRecent()}

                {modal && <ActionModal key={modal.kind + (modal.request?.id ?? '')} modal={modal} busy={busy} onClose={() => this.setState({ modal: null })} onSubmit={this.submitModal} />}
                {grantOpen && (
                    <GrantModal
                        api={this.api}
                        onClose={() => this.setState({ grantOpen: false })}
                        onDone={() => { this.setState({ grantOpen: false }); this.load(true); }}
                    />
                )}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component — it only calls hooks and passes props
// ---------------------------------------------------------------------
export default function CreditRequests() {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth() ?? {};

    return <CreditRequestsView axiosSecure={axiosSecure} email={(user?.email ?? '').trim().toLowerCase()} />;
}