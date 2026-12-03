// src/Pages/Dashboard/User/MySkill.jsx
// =====================================================================
//  LEARN&SHARE — MY SKILLS PAGE  (class-based component)
// =====================================================================
//  What the student can do here:
//    1. Add / edit / update / remove skills they CAN TEACH
//    2. Add / edit / update / remove skills they WANT TO LEARN
//    3. Search, filter by category and sort their skills
//    4. See a "Give & Take" balance (teach vs learn)
//    5. See matching students (who can teach me / who wants to learn
//       from me) and jump to a session request
//
//  DESIGN IDEA — "GIVE & TAKE":
//    The whole app is about swapping skills, so the page is built around
//    two sides:
//      GIVE (teach)  = lavender + mint   |   TAKE (learn) = pink + sky
//    - A split balance bar shows how much you give vs take.
//    - A sliding switch moves between the two sides.
//    - Every skill is a small "skill ticket": coloured top strip,
//      category icon, level meter (4 pips) and a dashed tear-off footer.
//      For learning goals the meter shows your journey: solid pips = where
//      you are now, dashed pips = where you want to reach.
//
//  File map:
//    A) Imports + settings        D) Tiny reusable pieces
//    B) Helper functions          E) SkillsApi (server calls only)
//    C) Page CSS (animations)     F) MySkillView (the class component)
//                                 G) MySkill (export, hands hooks to the class)
//
//  WHY A WRAPPER?  Hooks only work in function components, so the tiny
//  function at the bottom calls the hooks and passes results to the class
//  as props (same idea as the My Profile page).
//
//  OOP / SOLID: server calls are hidden in SkillsApi (encapsulation +
//  single responsibility); small pieces draw ONE thing each; lists of
//  categories/levels live in ONE place (open for extension).
// =====================================================================

import React, { Component } from 'react';
import { toast } from 'react-toastify';
import { getAuth } from 'firebase/auth';
import { useNavigate } from 'react-router';
import {
    FaPlus,
    FaPen,
    FaTrashAlt,
    FaSearch,
    FaTimes,
    FaLightbulb,
    FaBookOpen,
    FaExchangeAlt,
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
    FaGlobe,
    FaMapMarkerAlt,
    FaArrowRight,
    FaFire,
    FaUserFriends,
} from 'react-icons/fa';

// Hooks you already have (change the paths if your folders are different)
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useUserRole from '../../../Hooks/useUserRole';
// The loading animation made earlier
import Loading from '../../SharedComponents/Loading/Loading';

// Profile pictures (used on the match cards)
import boyImg from '../../../assets/boy.jpg';
import girlImg from '../../../assets/girl.jpg';

// ---------------------------------------------------------------------
// A) SETTINGS
// ---------------------------------------------------------------------

// Your highlight colours
const PALETTE = { lavender: '#C7CAFF', pink: '#F6C2F5', sky: '#B4DCFE', mint: '#B5F0C0' };
const CHIP_COLORS = [PALETTE.lavender, PALETTE.pink, PALETTE.sky, PALETTE.mint];
const INK = '#1f2547';      // dark text that is easy to read on pastel colours
const ACCENT = '#6c72e8';   // stronger lavender-blue for level pips and focus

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
    CATEGORY_LIST.map((c, i) => [c.name, { icon: c.icon, color: CHIP_COLORS[i % CHIP_COLORS.length] }])
);

// Levels (MUST match the backend lists)
const TEACH_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
const LEARN_LEVELS = ['Absolute beginner', 'Beginner', 'Intermediate', 'Advanced'];
const TARGET_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
const LEVEL_VALUE = { 'Absolute beginner': 0, Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4 };

const MODES = [
    { value: 'Online', icon: FaGlobe },
    { value: 'In-person', icon: FaMapMarkerAlt },
    { value: 'Both', icon: FaExchangeAlt },
];
const PRIORITIES = [
    { value: 'High', color: PALETTE.pink },
    { value: 'Medium', color: PALETTE.lavender },
    { value: 'Low', color: PALETTE.mint },
];
const PRIORITY_VALUE = { High: 3, Medium: 2, Low: 1 };

// The two sides of the page. Everything that differs between "teach" and
// "learn" lives here, so the rest of the code does not need many if/else.
const TYPE_META = {
    teach: {
        label: 'I can teach',
        addLabel: 'Add a skill I can teach',
        icon: FaLightbulb,
        color: PALETTE.lavender,
        color2: PALETTE.mint,
        levels: TEACH_LEVELS,
        emptyTitle: 'No teaching skills yet',
        emptyText: 'Share something you are good at. You earn 10 credits for every session you teach.',
    },
    learn: {
        label: 'I want to learn',
        addLabel: 'Add something to learn',
        icon: FaBookOpen,
        color: PALETTE.pink,
        color2: PALETTE.sky,
        levels: LEARN_LEVELS,
        emptyTitle: 'No learning goals yet',
        emptyText: 'Tell us what you want to learn and we will match you with students who can teach it.',
    },
};

// One-tap ideas for empty lists (from your requirements: React, Python, ...)
const POPULAR_SKILLS = [
    { name: 'React', category: 'Programming' },
    { name: 'Python', category: 'Programming' },
    { name: 'Graphic Design', category: 'Design' },
    { name: 'Photography', category: 'Photography & Video' },
    { name: 'Excel', category: 'Data & Excel' },
    { name: 'English Speaking', category: 'Languages' },
];

const MAX_SKILLS = 20;
const MAX_NAME = 40;
const MAX_DESC = 200;

// Empty forms for the add box
const EMPTY_TEACH = { name: '', category: 'Programming', level: 'Intermediate', experienceYears: '', mode: 'Online', description: '' };
const EMPTY_LEARN = { name: '', category: 'Programming', level: 'Beginner', targetLevel: 'Intermediate', priority: 'Medium', description: '' };
const CLOSED_MODAL = { open: false, mode: 'add', type: 'teach', skillId: null, form: { ...EMPTY_TEACH }, errors: {}, saving: false };

// Shared Tailwind / DaisyUI classes
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white shadow-sm';

// ---------------------------------------------------------------------
// B) HELPER FUNCTIONS (plain JavaScript)
// ---------------------------------------------------------------------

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

// Sorting rules for the "Sort by" box
const SORTERS = {
    recent: (a, b) => new Date(b?.updatedAt ?? 0) - new Date(a?.updatedAt ?? 0),
    name: (a, b) => String(a?.name ?? '').localeCompare(String(b?.name ?? '')),
    level: (a, b) => (LEVEL_VALUE[b?.level] ?? 0) - (LEVEL_VALUE[a?.level] ?? 0),
    priority: (a, b) => (PRIORITY_VALUE[b?.priority] ?? 0) - (PRIORITY_VALUE[a?.priority] ?? 0),
};

// A friendly sentence under the balance bar
const getBalanceTip = (teach, learn) => {
    if (teach === 0 && learn === 0) return 'Start by adding one skill you can teach and one you want to learn.';
    if (teach === 0) return 'Add a skill you can teach to start earning 10 credits per session.';
    if (learn === 0) return 'Add something you want to learn so we can match you with teachers.';
    if (Math.abs(teach - learn) <= 1) return 'Nicely balanced — you give as much as you take.';
    return teach > learn
        ? 'You are a generous teacher! Add a goal to learn something new too.'
        : 'Lots of goals! Add a skill you can teach to earn more credits.';
};

// Checks the add/edit form. Returns an object of messages ({} = all good).
const validateSkillForm = (type, form) => {
    const errors = {};
    const name = (form?.name ?? '').trim();

    if (!name) errors.name = 'Please enter a skill name.';
    else if (name.length > MAX_NAME) errors.name = `Skill name can be at most ${MAX_NAME} characters.`;
    if ((form?.description ?? '').trim().length > MAX_DESC) errors.description = `At most ${MAX_DESC} characters.`;

    if (type === 'teach') {
        const years = form?.experienceYears;
        if (years !== '' && years != null) {
            const n = Number(years);
            if (!Number.isInteger(n) || n < 0 || n > 40) errors.experienceYears = 'Enter a whole number from 0 to 40.';
        }
    } else if ((LEVEL_VALUE[form?.targetLevel] ?? 0) <= (LEVEL_VALUE[form?.level] ?? 0)) {
        errors.targetLevel = 'Your target must be higher than your current level.';
    }
    return errors;
};

// Turns the form into the object the server expects
const buildPayload = (type, form) => {
    const base = {
        name: (form?.name ?? '').trim(),
        category: form?.category,
        level: form?.level,
        description: (form?.description ?? '').trim(),
    };
    return type === 'teach'
        ? { ...base, experienceYears: form?.experienceYears === '' ? 0 : Number(form?.experienceYears), mode: form?.mode }
        : { ...base, targetLevel: form?.targetLevel, priority: form?.priority };
};

// ---------------------------------------------------------------------
// C) PAGE CSS — a few small animations (plain CSS, no extra package)
// ---------------------------------------------------------------------
const PAGE_CSS = `
  /* Cards float up one after another when the list appears */
  @keyframes ms-fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: none; }
  }
  .ms-card { animation: ms-fade-up 0.45s ease backwards; }

  /* The balance bar fills smoothly */
  .ms-bar { transition: width 0.7s cubic-bezier(0.22, 1, 0.36, 1); }

  /* People who asked their device for less motion get no animation */
  @media (prefers-reduced-motion: reduce) {
    .ms-card { animation: none; }
    .ms-bar { transition: none; }
  }
`;

// ---------------------------------------------------------------------
// D) TINY REUSABLE PIECES (each one has exactly ONE visual job)
// ---------------------------------------------------------------------

// 4 small bars showing a level. Solid = now, dashed = target (learning goals).
function LevelPips({ value = 0, target = null }) {
    return (
        <div className="flex items-center gap-1" role="img" aria-label={`Level ${value} out of 4`}>
            {[1, 2, 3, 4].map((n) => {
                const filled = n <= value;
                const goal = !filled && target != null && n <= target;
                const style = filled
                    ? { backgroundColor: ACCENT }
                    : goal
                    ? { border: `2px dashed ${ACCENT}`, backgroundColor: 'transparent' }
                    : { backgroundColor: '#eceef3' };
                return <span key={n} className="h-2.5 w-6 rounded-full" style={style} />;
            })}
        </div>
    );
}

// One skill "ticket"
function SkillCard({ skill, type, index, onEdit, onDelete }) {
    const meta = CATEGORY_META?.[skill?.category] ?? CATEGORY_META.Other;
    const Icon = meta.icon;
    const isTeach = type === 'teach';
    const value = LEVEL_VALUE?.[skill?.level] ?? 0;
    const target = isTeach ? null : LEVEL_VALUE?.[skill?.targetLevel] ?? null;
    const priority = PRIORITIES.find((p) => p.value === skill?.priority);

    return (
        <article
            className={`ms-card group relative overflow-hidden ${CARD} transition duration-300 hover:-translate-y-1 hover:shadow-lg`}
            style={{ animationDelay: `${Math.min(index ?? 0, 8) * 60}ms` }}
        >
            {/* Coloured strip (the colour of its category) */}
            <div className="h-1.5 w-full" style={{ backgroundColor: meta.color }} />

            <div className="p-5">
                {/* Icon + name + edit/delete */}
                <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: meta.color, color: INK }}>
                        <Icon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h4 className="truncate text-base font-bold text-gray-900">{skill?.name}</h4>
                        <p className="text-xs text-gray-500">{skill?.category}</p>
                    </div>
                    <div className="flex gap-1 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                        <button type="button" onClick={() => onEdit?.(skill)} aria-label={`Edit ${skill?.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800">
                            <FaPen size={12} />
                        </button>
                        <button type="button" onClick={() => onDelete?.(skill)} aria-label={`Delete ${skill?.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600">
                            <FaTrashAlt size={12} />
                        </button>
                    </div>
                </div>

                {/* Level meter */}
                <div className="mt-4 flex items-center justify-between gap-2">
                    <LevelPips value={value} target={target} />
                    <span className="text-xs font-semibold" style={{ color: INK }}>
                        {skill?.level}
                        {!isTeach && skill?.targetLevel ? ` → ${skill.targetLevel}` : ''}
                    </span>
                </div>

                {/* Short description */}
                {skill?.description ? (
                    <p className="mt-3 line-clamp-2 text-sm text-gray-600">{skill.description}</p>
                ) : (
                    <p className="mt-3 text-sm text-gray-300">No description</p>
                )}

                {/* Dashed "tear-off" footer */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-gray-200 pt-3">
                    {isTeach ? (
                        <>
                            <span className="rounded-full bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600">
                                {skill?.experienceYears > 0 ? `${skill.experienceYears} yr experience` : 'New teacher'}
                            </span>
                            <span className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ backgroundColor: PALETTE.mint, color: INK }}>
                                {skill?.mode ?? 'Online'}
                            </span>
                        </>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ backgroundColor: priority?.color ?? PALETTE.lavender, color: INK }}>
                            {skill?.priority === 'High' && <FaFire size={10} />} {skill?.priority ?? 'Medium'} priority
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
}

// One matching student
function MatchCard({ person, actionLabel, onAction }) {
    const avatar = AVATARS?.[person?.gender];
    const name = person?.name ?? 'Student';
    const subtitle = [person?.university, person?.department].filter(Boolean).join(' · ');

    return (
        <li className={`${CARD} flex flex-col gap-3 p-4`}>
            <div className="flex items-center gap-3">
                {avatar ? (
                    <img src={avatar} alt={name} className="h-12 w-12 rounded-full object-cover" />
                ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold" style={{ backgroundColor: PALETTE.lavender, color: INK }}>
                        {name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
                    </span>
                )}
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-gray-900">{name}</p>
                    <p className="truncate text-xs text-gray-500">{subtitle || person?.headline || 'Student'}</p>
                </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
                {(person?.matchedSkills ?? []).map((skill, i) => (
                    <span key={`${skill}-${i}`} className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length], color: INK }}>
                        {skill}
                    </span>
                ))}
            </div>

            {actionLabel && (
                <button type="button" onClick={() => onAction?.(person)} className="btn btn-sm w-full border-0 bg-blue-600 text-white hover:bg-blue-700">
                    {actionLabel} <FaArrowRight size={11} />
                </button>
            )}
        </li>
    );
}

// Grey placeholder while matches load
function MatchSkeleton() {
    return (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[1, 2, 3].map((n) => (
                <li key={n} className="h-36 animate-pulse rounded-3xl bg-gray-100" />
            ))}
        </ul>
    );
}

// ---------------------------------------------------------------------
// E) SkillsApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class SkillsApi {
    constructor(http, email) {
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async getSkills() {
        const res = await this.http.get(`/skills/${this.email}`);
        return {
            teachSkills: Array.isArray(res?.data?.teachSkills) ? res.data.teachSkills : [],
            learnSkills: Array.isArray(res?.data?.learnSkills) ? res.data.learnSkills : [],
        };
    }

    async addSkill(type, payload) {
        const res = await this.http.post(`/skills/${this.email}/${type}`, payload);
        return Array.isArray(res?.data?.skills) ? res.data.skills : [];
    }

    async updateSkill(type, skillId, payload) {
        const res = await this.http.put(`/skills/${this.email}/${type}/${encodeURIComponent(skillId)}`, payload);
        return Array.isArray(res?.data?.skills) ? res.data.skills : [];
    }

    async deleteSkill(type, skillId) {
        const res = await this.http.delete(`/skills/${this.email}/${type}/${encodeURIComponent(skillId)}`);
        return Array.isArray(res?.data?.skills) ? res.data.skills : [];
    }

    async getRecommendations() {
        const res = await this.http.get(`/skills/${this.email}/recommendations`);
        return {
            teachers: Array.isArray(res?.data?.teachers) ? res.data.teachers : [],
            learners: Array.isArray(res?.data?.learners) ? res.data.learners : [],
        };
    }
}

// ---------------------------------------------------------------------
// F) MySkillView — the class component that draws the page
// ---------------------------------------------------------------------
class MySkillView extends Component {
    constructor(props) {
        super(props);

        this.api = new SkillsApi(props?.axiosSecure, props?.email);
        this.isAlive = false;

        this.state = {
            teachSkills: [],
            learnSkills: [],
            loading: true,
            loadError: '',

            activeTab: 'teach',   // "teach" or "learn"
            search: '',           // text in the search box
            category: 'All',      // selected category chip
            sortBy: 'recent',     // selected sort rule

            modal: { ...CLOSED_MODAL },  // the add / edit box
            deleteTarget: null,          // { type, skill } waiting for confirmation
            deleting: false,

            recs: { teachers: [], learners: [], loading: true }, // matching students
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

    // ---------- loading ----------
    loadPage = async () => {
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }

        this.safeSetState({ loading: true, loadError: '' });
        try {
            const { teachSkills, learnSkills } = await this.api.getSkills();
            this.safeSetState({ teachSkills, learnSkills, loading: false });
            this.loadRecommendations(); // not awaited: matches may appear a moment later
        } catch (error) {
            this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    loadRecommendations = async () => {
        this.safeSetState((prev) => ({ recs: { ...(prev?.recs ?? {}), loading: true } }));
        try {
            const { teachers, learners } = await this.api.getRecommendations();
            this.safeSetState({ recs: { teachers, learners, loading: false } });
        } catch (error) {
            // Matches are a bonus, so a failure here is silent
            this.safeSetState({ recs: { teachers: [], learners: [], loading: false } });
        }
    };

    // ---------- tabs / search / filter ----------
    switchTab = (tab) => {
        this.setState({ activeTab: tab, search: '', category: 'All', sortBy: 'recent' });
    };

    clearFilters = () => this.setState({ search: '', category: 'All' });

    // The list that is currently shown: filtered by search + category, then sorted
    getVisibleSkills = () => {
        const { activeTab, search, category, sortBy } = this.state;
        const all = (activeTab === 'teach' ? this.state.teachSkills : this.state.learnSkills) ?? [];
        const text = (search ?? '').trim().toLowerCase();
        const sorter = SORTERS?.[sortBy] ?? SORTERS.recent;

        return all
            .filter((skill) => category === 'All' || skill?.category === category)
            .filter(
                (skill) =>
                    !text ||
                    String(skill?.name ?? '').toLowerCase().includes(text) ||
                    String(skill?.description ?? '').toLowerCase().includes(text)
            )
            .sort(sorter);
    };

    // ---------- add / edit box ----------
    updateModal = (patch) => {
        this.safeSetState((prev) => ({ modal: { ...(prev?.modal ?? CLOSED_MODAL), ...patch } }));
    };

    openAdd = (type, preset = {}) => {
        const base = type === 'teach' ? EMPTY_TEACH : EMPTY_LEARN;
        this.setState({
            modal: { ...CLOSED_MODAL, open: true, mode: 'add', type, form: { ...base, ...preset } },
        });
    };

    openEdit = (type, skill) => {
        const form =
            type === 'teach'
                ? {
                      name: skill?.name ?? '',
                      category: skill?.category ?? 'Other',
                      level: skill?.level ?? 'Intermediate',
                      experienceYears: skill?.experienceYears ?? '',
                      mode: skill?.mode ?? 'Online',
                      description: skill?.description ?? '',
                  }
                : {
                      name: skill?.name ?? '',
                      category: skill?.category ?? 'Other',
                      level: skill?.level ?? 'Beginner',
                      targetLevel: skill?.targetLevel ?? 'Intermediate',
                      priority: skill?.priority ?? 'Medium',
                      description: skill?.description ?? '',
                  };
        this.setState({ modal: { ...CLOSED_MODAL, open: true, mode: 'edit', type, skillId: skill?.id, form } });
    };

    closeModal = () => {
        if (!this.state.modal?.saving) this.setState({ modal: { ...CLOSED_MODAL } });
    };

    // Changes one field of the form and clears its old error message
    setFormField = (field, value) => {
        this.safeSetState((prev) => {
            const modal = prev?.modal ?? CLOSED_MODAL;
            return {
                modal: {
                    ...modal,
                    form: { ...(modal?.form ?? {}), [field]: value },
                    errors: { ...(modal?.errors ?? {}), [field]: undefined },
                },
            };
        });
    };

    submitModal = async () => {
        const { type, mode, skillId, form } = this.state.modal ?? CLOSED_MODAL;

        const errors = validateSkillForm(type, form);
        if (Object.keys(errors).length > 0) {
            this.updateModal({ errors });
            return;
        }

        const payload = buildPayload(type, form);
        this.updateModal({ saving: true });

        try {
            const skills =
                mode === 'add'
                    ? await this.api.addSkill(type, payload)
                    : await this.api.updateSkill(type, skillId, payload);

            this.safeSetState({
                [`${type}Skills`]: skills,
                modal: { ...CLOSED_MODAL },
                activeTab: type, // jump to the side we just changed
                search: '',
                category: 'All',
            });
            showToast('success', mode === 'add' ? 'Skill added' : 'Skill updated');
            this.loadRecommendations();
        } catch (error) {
            this.updateModal({ saving: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // ---------- delete ----------
    askDelete = (type, skill) => this.setState({ deleteTarget: { type, skill } });

    closeDelete = () => {
        if (!this.state.deleting) this.setState({ deleteTarget: null });
    };

    confirmDelete = async () => {
        const { type, skill } = this.state.deleteTarget ?? {};
        if (!type || !skill?.id) return;

        this.setState({ deleting: true });
        try {
            const skills = await this.api.deleteSkill(type, skill.id);
            this.safeSetState({ [`${type}Skills`]: skills, deleteTarget: null, deleting: false });
            showToast('success', 'Skill removed');
            this.loadRecommendations();
        } catch (error) {
            this.safeSetState({ deleting: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // ---------- matches ----------
    requestSession = (person) => {
        if (person?._id) this.props?.navigate?.(`/dashboard/sessionRequest/${person._id}`);
    };

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Hero: title + Give & Take balance ----
    renderHero() {
        const teach = this.state.teachSkills?.length ?? 0;
        const learn = this.state.learnSkills?.length ?? 0;
        const total = teach + learn;
        const teachPct = total === 0 ? 50 : Math.round((teach / total) * 100);

        return (
            <section className={`relative overflow-hidden ${CARD} p-6 md:p-8`}>
                {/* Soft colour blobs in the corners */}
                <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.pink }} />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full opacity-50 blur-3xl" style={{ backgroundColor: PALETTE.sky }} />
                <span aria-hidden="true" className="pointer-events-none absolute -left-12 -top-10 h-40 w-40 rounded-full opacity-60 blur-3xl" style={{ backgroundColor: PALETTE.lavender }} />

                <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
                    {/* Left: title + add buttons */}
                    <div>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-600 backdrop-blur">
                            <FaExchangeAlt size={11} /> Skill exchange board
                        </p>
                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">My Skills</h1>
                        <p className="mt-2 max-w-md text-sm text-gray-600">
                            Show what you can teach, set goals for what you want to learn, and swap skills with other students.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3">
                            {['teach', 'learn'].map((type) => {
                                const meta = TYPE_META[type];
                                const Icon = meta.icon;
                                return (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => this.openAdd(type)}
                                        className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                        style={{ backgroundColor: meta.color, color: INK }}
                                    >
                                        <Icon size={14} /> {meta.addLabel} <FaPlus size={10} />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Give & Take balance */}
                    <div className="rounded-3xl border border-white/70 bg-white/80 p-5 backdrop-blur">
                        <div className="flex items-end justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Give</p>
                                <p className="text-4xl font-extrabold leading-none text-gray-900">{teach}</p>
                                <p className="mt-1 text-xs text-gray-500">skills I teach</p>
                            </div>
                            <FaExchangeAlt className="mb-2 text-gray-300" size={20} />
                            <div className="text-right">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Take</p>
                                <p className="text-4xl font-extrabold leading-none text-gray-900">{learn}</p>
                                <p className="mt-1 text-xs text-gray-500">goals I learn</p>
                            </div>
                        </div>

                        {/* Split bar: left = give, right = take */}
                        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`${teach} teaching skills and ${learn} learning goals`}>
                            <div className="ms-bar h-full" style={{ width: `${teachPct}%`, backgroundImage: `linear-gradient(90deg, ${PALETTE.lavender}, ${PALETTE.mint})` }} />
                            <div className="ms-bar h-full flex-1" style={{ backgroundImage: `linear-gradient(90deg, ${PALETTE.pink}, ${PALETTE.sky})` }} />
                        </div>

                        <p className="mt-3 text-sm font-medium text-gray-700">{getBalanceTip(teach, learn)}</p>
                        <p className="mt-1 text-xs text-gray-400">Teaching a session earns 10 credits · joining one costs 5.</p>
                    </div>
                </div>
            </section>
        );
    }

    // ---- Sliding switch: Teach | Learn ----
    renderTabs() {
        const { activeTab, teachSkills, learnSkills } = this.state;
        const counts = { teach: teachSkills?.length ?? 0, learn: learnSkills?.length ?? 0 };

        return (
            <div className="relative grid grid-cols-2 rounded-2xl bg-gray-100 p-1" role="tablist" aria-label="Skill type">
                {/* The sliding coloured pill */}
                <span
                    aria-hidden="true"
                    className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl shadow-sm transition-transform duration-300 ease-out"
                    style={{
                        transform: activeTab === 'teach' ? 'translateX(0)' : 'translateX(100%)',
                        backgroundImage: `linear-gradient(120deg, ${TYPE_META[activeTab].color}, ${TYPE_META[activeTab].color2})`,
                    }}
                />
                {['teach', 'learn'].map((type) => {
                    const meta = TYPE_META[type];
                    const Icon = meta.icon;
                    const selected = activeTab === type;
                    return (
                        <button
                            key={type}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => this.switchTab(type)}
                            className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition-colors ${selected ? '' : 'text-gray-500 hover:text-gray-800'}`}
                            style={selected ? { color: INK } : undefined}
                        >
                            <Icon size={14} /> {meta.label}
                            <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">{counts[type]}</span>
                        </button>
                    );
                })}
            </div>
        );
    }

    // ---- Search + category chips + sort ----
    renderToolbar() {
        const { activeTab, search, category, sortBy, teachSkills, learnSkills } = this.state;
        const all = (activeTab === 'teach' ? teachSkills : learnSkills) ?? [];
        if (all.length === 0) return null; // nothing to search yet

        // Only categories that are really used, with how many skills each has
        const counts = all.reduce((acc, s) => ({ ...acc, [s?.category ?? 'Other']: (acc?.[s?.category ?? 'Other'] ?? 0) + 1 }), {});
        const chips = ['All', ...Object.keys(counts)];

        const sortOptions =
            activeTab === 'teach'
                ? [['recent', 'Recently updated'], ['name', 'Name A–Z'], ['level', 'Highest level']]
                : [['recent', 'Recently updated'], ['name', 'Name A–Z'], ['priority', 'Highest priority']];

        return (
            <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                    <label className="relative flex-1">
                        <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                        <input
                            value={search}
                            onChange={(e) => this.setState({ search: e.target.value })}
                            placeholder="Search your skills..."
                            aria-label="Search your skills"
                            className={`${INPUT} pl-10`}
                        />
                    </label>
                    <select value={sortBy} onChange={(e) => this.setState({ sortBy: e.target.value })} aria-label="Sort skills" className="select select-bordered bg-white focus:border-indigo-400 focus:outline-none sm:w-52">
                        {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </div>

                {/* Category chips (scroll sideways on small screens) */}
                {chips.length > 2 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {chips.map((name) => {
                            const selected = category === name;
                            const color = CATEGORY_META?.[name]?.color ?? PALETTE.lavender;
                            return (
                                <button
                                    key={name}
                                    type="button"
                                    onClick={() => this.setState({ category: name })}
                                    aria-pressed={selected}
                                    className="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
                                    style={{
                                        backgroundColor: selected ? color : 'white',
                                        borderColor: selected ? ACCENT : '#e5e7eb',
                                        color: INK,
                                    }}
                                >
                                    {name} {name !== 'All' && <span className="opacity-60">· {counts[name]}</span>}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    }

    // ---- The list of skill cards (or an empty state) ----
    renderSkillList() {
        const { activeTab, teachSkills, learnSkills } = this.state;
        const meta = TYPE_META[activeTab];
        const all = (activeTab === 'teach' ? teachSkills : learnSkills) ?? [];
        const visible = this.getVisibleSkills();
        const Icon = meta.icon;

        // 1) The list is really empty -> friendly first-time screen
        if (all.length === 0) {
            return (
                <div className={`${CARD} px-6 py-12 text-center`}>
                    <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl" style={{ backgroundImage: `linear-gradient(135deg, ${meta.color}, ${meta.color2})`, color: INK }}>
                        <Icon size={30} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">{meta.emptyTitle}</h3>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">{meta.emptyText}</p>
                    <button type="button" onClick={() => this.openAdd(activeTab)} className="btn btn-sm mt-5 border-0 bg-blue-600 text-white hover:bg-blue-700">
                        <FaPlus size={11} /> {meta.addLabel}
                    </button>

                    <p className="mb-2 mt-8 text-xs font-semibold uppercase tracking-wide text-gray-400">Popular picks — tap to start</p>
                    <div className="flex flex-wrap justify-center gap-2">
                        {POPULAR_SKILLS.map((item, i) => (
                            <button
                                key={item.name}
                                type="button"
                                onClick={() => this.openAdd(activeTab, { name: item.name, category: item.category })}
                                className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-sm"
                                style={{ backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length], color: INK }}
                            >
                                + {item.name}
                            </button>
                        ))}
                    </div>
                </div>
            );
        }

        // 2) Skills exist but the search/filter hides all of them
        if (visible.length === 0) {
            return (
                <div className={`${CARD} px-6 py-10 text-center`}>
                    <p className="font-semibold text-gray-800">No skills match your search</p>
                    <button type="button" onClick={this.clearFilters} className="btn btn-sm btn-ghost mt-3">Clear filters</button>
                </div>
            );
        }

        // 3) Normal grid
        return (
            <div>
                <div className="mb-3 flex items-center justify-between text-xs text-gray-500">
                    <span>Showing {visible.length} of {all.length}</span>
                    <span>{all.length}/{MAX_SKILLS} used</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visible.map((skill, i) => (
                        <SkillCard
                            key={skill?.id ?? `${skill?.name}-${i}`}
                            skill={skill}
                            type={activeTab}
                            index={i}
                            onEdit={(s) => this.openEdit(activeTab, s)}
                            onDelete={(s) => this.askDelete(activeTab, s)}
                        />
                    ))}
                    {/* "Add another" tile */}
                    {all.length < MAX_SKILLS && (
                        <button
                            type="button"
                            onClick={() => this.openAdd(activeTab)}
                            className="flex min-h-[10rem] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gray-200 text-sm font-semibold text-gray-500 transition hover:border-indigo-300 hover:bg-white hover:text-gray-800"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: meta.color, color: INK }}>
                                <FaPlus size={14} />
                            </span>
                            {meta.addLabel}
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // ---- Matching students ----
    renderMatches() {
        const { recs, teachSkills, learnSkills } = this.state;
        const teachers = recs?.teachers ?? [];
        const learners = recs?.learners ?? [];

        // Small helper to draw one group (heading + cards or a hint)
        const group = ({ title, subtitle, icon: Icon, color, people, hint, actionLabel }) => (
            <div>
                <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: color, color: INK }}>
                        <Icon size={15} />
                    </span>
                    <div>
                        <h4 className="text-sm font-bold text-gray-900">{title}</h4>
                        <p className="text-xs text-gray-500">{subtitle}</p>
                    </div>
                </div>
                {recs?.loading ? (
                    <MatchSkeleton />
                ) : people.length === 0 ? (
                    <p className="rounded-2xl bg-gray-50 px-4 py-5 text-sm text-gray-400">{hint}</p>
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {people.map((person) => (
                            <MatchCard
                                key={person?._id}
                                person={person}
                                actionLabel={actionLabel}
                                onAction={this.requestSession}
                            />
                        ))}
                    </ul>
                )}
            </div>
        );

        return (
            <section className={`${CARD} space-y-8 p-6 md:p-8`}>
                <div>
                    <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                        <FaUserFriends style={{ color: ACCENT }} /> Matches for you
                    </h3>
                    <p className="text-sm text-gray-500">Students whose skills fit yours. Updated when you change your skills.</p>
                </div>

                {group({
                    title: 'Can teach you',
                    subtitle: 'They teach what you want to learn',
                    icon: FaBookOpen,
                    color: PALETTE.pink,
                    people: teachers,
                    hint: (learnSkills?.length ?? 0) === 0
                        ? 'Add a skill you want to learn to see teachers.'
                        : 'No teachers found for your goals yet. Check back soon!',
                    actionLabel: 'Request a session',
                })}

                {group({
                    title: 'Want to learn from you',
                    subtitle: 'They want what you can teach — they may request a session',
                    icon: FaLightbulb,
                    color: PALETTE.lavender,
                    people: learners,
                    hint: (teachSkills?.length ?? 0) === 0
                        ? 'Add a skill you can teach to see interested students.'
                        : 'No students are looking for your skills yet.',
                    actionLabel: null,
                })}
            </section>
        );
    }

    // ---- Add / edit box ----
    renderSkillModal() {
        const { modal } = this.state;
        if (!modal?.open) return null;

        const { type, mode, form, errors, saving } = modal;
        const meta = TYPE_META[type];
        const isTeach = type === 'teach';
        const nameLeft = MAX_NAME - (form?.name ?? '').length;

        // A row of level buttons (each shows a few mini pips)
        const levelButtons = (field, levels) => (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {levels.map((level) => {
                    const selected = form?.[field] === level;
                    return (
                        <button
                            key={level}
                            type="button"
                            onClick={() => this.setFormField(field, level)}
                            aria-pressed={selected}
                            className="flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-xs font-semibold transition"
                            style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? PALETTE.lavender : 'white', color: INK }}
                        >
                            <LevelPips value={LEVEL_VALUE[level] ?? 0} />
                            {level}
                        </button>
                    );
                })}
            </div>
        );

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true" aria-label={`${mode === 'add' ? 'Add' : 'Edit'} skill`}>
                <div className="modal-box max-h-[92vh] w-11/12 max-w-2xl overflow-y-auto bg-white p-0">
                    {/* Coloured header */}
                    <div className="flex items-center justify-between px-6 py-5" style={{ backgroundImage: `linear-gradient(120deg, ${meta.color}, ${meta.color2})`, color: INK }}>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{meta.label}</p>
                            <h3 className="text-xl font-extrabold">{mode === 'add' ? 'Add a skill' : 'Edit skill'}</h3>
                        </div>
                        <button type="button" onClick={this.closeModal} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/60 hover:bg-white">
                            <FaTimes size={13} />
                        </button>
                    </div>

                    <div className="space-y-5 px-6 py-6">
                        {/* Name */}
                        <label className="block">
                            <span className="mb-1 flex justify-between text-sm font-semibold text-gray-700">
                                Skill name <span className="text-xs font-normal text-gray-400">{nameLeft} left</span>
                            </span>
                            <input
                                autoFocus
                                value={form?.name ?? ''}
                                maxLength={MAX_NAME + 10}
                                onChange={(e) => this.setFormField('name', e.target.value)}
                                placeholder={isTeach ? 'e.g. React, Excel, Photography' : 'e.g. Guitar, Spanish, Figma'}
                                className={INPUT}
                            />
                            {errors?.name && <span className="text-xs text-red-500">{errors.name}</span>}
                        </label>

                        {/* Category */}
                        <div>
                            <p className="mb-2 text-sm font-semibold text-gray-700">Category</p>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                                {CATEGORY_LIST.map((c) => {
                                    const Icon = c.icon;
                                    const selected = form?.category === c.name;
                                    return (
                                        <button
                                            key={c.name}
                                            type="button"
                                            onClick={() => this.setFormField('category', c.name)}
                                            aria-pressed={selected}
                                            className="flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-center text-xs font-semibold transition"
                                            style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? CATEGORY_META[c.name].color : 'white', color: INK }}
                                        >
                                            <Icon size={16} /> {c.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Level(s) */}
                        <div>
                            <p className="mb-2 text-sm font-semibold text-gray-700">{isTeach ? 'Your level' : 'Your level right now'}</p>
                            {levelButtons('level', meta.levels)}
                        </div>

                        {isTeach ? (
                            <div className="grid gap-5 sm:grid-cols-2">
                                <label className="block">
                                    <span className="mb-1 block text-sm font-semibold text-gray-700">Years of experience <span className="text-xs font-normal text-gray-400">(optional)</span></span>
                                    <input type="number" min="0" max="40" value={form?.experienceYears ?? ''} onChange={(e) => this.setFormField('experienceYears', e.target.value)} placeholder="e.g. 2" className={INPUT} />
                                    {errors?.experienceYears && <span className="text-xs text-red-500">{errors.experienceYears}</span>}
                                </label>
                                <div>
                                    <p className="mb-1 text-sm font-semibold text-gray-700">How can you teach?</p>
                                    <div className="grid grid-cols-3 gap-2">
                                        {MODES.map((m) => {
                                            const Icon = m.icon;
                                            const selected = form?.mode === m.value;
                                            return (
                                                <button key={m.value} type="button" onClick={() => this.setFormField('mode', m.value)} aria-pressed={selected} className="flex flex-col items-center gap-1 rounded-xl border-2 px-1 py-2.5 text-xs font-semibold transition" style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? PALETTE.mint : 'white', color: INK }}>
                                                    <Icon size={13} /> {m.value}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <p className="mb-2 text-sm font-semibold text-gray-700">Where do you want to reach?</p>
                                    {levelButtons('targetLevel', TARGET_LEVELS)}
                                    {errors?.targetLevel && <span className="text-xs text-red-500">{errors.targetLevel}</span>}
                                </div>
                                <div>
                                    <p className="mb-2 text-sm font-semibold text-gray-700">Priority</p>
                                    <div className="grid grid-cols-3 gap-2">
                                        {PRIORITIES.map((p) => {
                                            const selected = form?.priority === p.value;
                                            return (
                                                <button key={p.value} type="button" onClick={() => this.setFormField('priority', p.value)} aria-pressed={selected} className="rounded-xl border-2 px-2 py-2.5 text-xs font-bold transition" style={{ borderColor: selected ? ACCENT : '#eef0f4', backgroundColor: selected ? p.color : 'white', color: INK }}>
                                                    {p.value}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Description */}
                        <label className="block">
                            <span className="mb-1 flex justify-between text-sm font-semibold text-gray-700">
                                {isTeach ? 'What can you teach?' : 'What is your goal?'} <span className="text-xs font-normal text-gray-400">{(form?.description ?? '').length}/{MAX_DESC}</span>
                            </span>
                            <textarea
                                rows={3}
                                value={form?.description ?? ''}
                                onChange={(e) => this.setFormField('description', e.target.value)}
                                placeholder={isTeach ? 'e.g. Build a small website with React hooks, step by step.' : 'e.g. I want to hold a basic conversation in 3 months.'}
                                className={TEXTAREA}
                            />
                            {errors?.description && <span className="text-xs text-red-500">{errors.description}</span>}
                        </label>
                    </div>

                    {/* Footer buttons */}
                    <div className="sticky bottom-0 flex justify-end gap-2 border-t border-gray-100 bg-white px-6 py-4">
                        <button type="button" onClick={this.closeModal} disabled={saving} className="btn btn-sm btn-ghost">Cancel</button>
                        <button type="button" onClick={this.submitModal} disabled={saving} className="btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700">
                            {saving && <span className="loading loading-spinner loading-xs" />} {mode === 'add' ? 'Add skill' : 'Save changes'}
                        </button>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={this.closeModal} />
            </div>
        );
    }

    // ---- "Are you sure?" box for removing a skill ----
    renderDeleteModal() {
        const { deleteTarget, deleting } = this.state;
        if (!deleteTarget) return null;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true">
                <div className="modal-box bg-white">
                    <h3 className="text-lg font-bold text-gray-900">Remove this skill?</h3>
                    <p className="py-3 text-sm text-gray-600">
                        “{deleteTarget?.skill?.name}” will be removed from your{' '}
                        {deleteTarget?.type === 'teach' ? 'teaching skills' : 'learning goals'}. Matches will update too.
                    </p>
                    <div className="modal-action">
                        <button type="button" onClick={this.closeDelete} disabled={deleting} className="btn btn-sm btn-ghost">Keep it</button>
                        <button type="button" onClick={this.confirmDelete} disabled={deleting} className="btn btn-sm border-0 bg-red-600 text-white hover:bg-red-700">
                            {deleting && <span className="loading loading-spinner loading-xs" />} Yes, remove
                        </button>
                    </div>
                </div>
                <div className="modal-backdrop bg-black/40" onClick={this.closeDelete} />
            </div>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError } = this.state;

        // 1) First load in progress
        if (loading) return <Loading message="Loading your skills..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError) {
            return (
                <div className={`${CARD} mx-auto max-w-md p-6 text-center`}>
                    <p className="font-semibold text-gray-800">We could not load your skills</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError}</p>
                    <button type="button" onClick={this.loadPage} className="btn btn-sm mt-4 border-0 bg-blue-600 text-white hover:bg-blue-700">
                        Try again
                    </button>
                </div>
            );
        }

        // 3) Normal page
        return (
            <div className="mx-auto max-w-6xl space-y-6">
                <style>{PAGE_CSS}</style>
                {this.renderHero()}
                {this.renderTabs()}
                {this.renderToolbar()}
                {this.renderSkillList()}
                {this.renderMatches()}
                {this.renderSkillModal()}
                {this.renderDeleteModal()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// G) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function MySkill() {
    const axiosSecure = useAxiosSecure();
    const roleInfo = useUserRole() ?? {};
    const navigate = useNavigate();

    // Wait until we know who is logged in
    if (roleInfo?.roleLoading) return <Loading message="Loading your skills..." />;

    return (
        <MySkillView
            axiosSecure={axiosSecure}
            navigate={navigate}
            email={getLoggedInEmail(roleInfo)}
        />
    );
}