// src/Pages/Dashboard/MyProfile/MyProfile.jsx
// =====================================================================
//  LEARN&SHARE — MY PROFILE PAGE  (class-based component)
// =====================================================================
//  What the student can do here (everything is saved in the "users"
//  collection, credit requests go in "creditRequests"):
//    1. Write / edit / delete: headline, bio, university, department,
//       location and social links
//    2. Choose a profile picture: boy.jpg or girl.jpg (from assets)
//    3. Add skills: "I can teach" and "I want to learn"
//    4. Add Bangladeshi education details (SSC, HSC, Bachelor ...)
//    5. See total credits and ask the admin for more credits
//
//  How the file is organised (top to bottom):
//    A) Imports + settings (colours, lists)
//    B) Small helper functions
//    C) Tiny reusable pieces (SkillChip, SectionTitle, StatCard)
//    D) ProfileApi      -> ONE class that only talks to the server
//    E) MyProfileView   -> the CLASS component that draws the page
//    F) MyProfile (export) -> tiny wrapper that hands hooks to the class
//
//  WHY A WRAPPER?  React hooks (useAxiosSecure, useUserRole) only work in
//  function components. A class cannot call hooks, so the wrapper at the
//  bottom calls the hooks and passes the results to the class as PROPS.
//
//  OOP / SOLID in this file:
//    - Encapsulation  : server calls are hidden inside ProfileApi.
//    - Abstraction    : the page says api.saveProfile(...), it does not
//                       care about URLs or axios details.
//    - Single Responsibility: ProfileApi = server, small components =
//                       one visual job each, MyProfileView = the screen.
//    - Open/Closed    : add a new education level by editing ONE list.
//
//  Safety: optional chaining (?.) and fallbacks (??) are used everywhere,
//  so a missing field can never crash the page.
// =====================================================================

import React, { Component } from 'react';
import { toast } from 'react-toastify';
import { getAuth } from 'firebase/auth';
import {
    FaPen,
    FaSave,
    FaTimes,
    FaTrashAlt,
    FaPlus,
    FaCoins,
    FaEnvelope,
    FaUniversity,
    FaUserGraduate,
    FaGraduationCap,
    FaMapMarkerAlt,
    FaGithub,
    FaLinkedin,
    FaGlobe,
    FaLightbulb,
    FaBookOpen,
    FaCheckCircle,
} from 'react-icons/fa';

// Hooks you already have (change the paths if your folders are different)
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useUserRole from '../../../Hooks/useUserRole';
// The loading animation made earlier
import Loading from '../../SharedComponents/Loading/Loading';

// Profile pictures from your assets folder
import boyImg from '../../../assets/boy.jpg';
import girlImg from '../../../assets/girl.jpg';

// ---------------------------------------------------------------------
// A) SETTINGS
// ---------------------------------------------------------------------

// Your highlight colours
const PALETTE = {
    lavender: '#C7CAFF',
    pink: '#F6C2F5',
    sky: '#B4DCFE',
    mint: '#B5F0C0',
};
const CHIP_COLORS = [PALETTE.lavender, PALETTE.pink, PALETTE.sky, PALETTE.mint];
const INK = '#1f2547'; // dark text that is easy to read on the pastel colours
const COVER_GRADIENT = `linear-gradient(120deg, ${PALETTE.lavender} 0%, ${PALETTE.pink} 50%, ${PALETTE.sky} 100%)`;

// gender value -> picture. (The database stores only "male" or "female".)
const AVATARS = { male: boyImg, female: girlImg };

// These lists MUST match the lists in the backend validator.
const EDU_LEVELS = ['SSC / Dakhil', 'HSC / Alim', 'Diploma', 'Bachelor / Honours', 'Masters'];
const BOARDS = [
    'Dhaka', 'Rajshahi', 'Chattogram', 'Cumilla', 'Jashore', 'Barishal',
    'Sylhet', 'Dinajpur', 'Mymensingh', 'Madrasah', 'Technical', 'Other',
];
const GROUPS = ['Science', 'Commerce', 'Arts / Humanities', 'Other'];

const MAX_BIO = 500;
const MAX_EDUCATION = 6;
const MAX_SKILLS = 12;
const MAX_SKILL_LENGTH = 30;
const MAX_CREDIT_REQUEST = 50; // same limit as the backend
const QUICK_AMOUNTS = [5, 10, 20, 50];

// Ready-made empty objects (so we never work with undefined)
const EMPTY_LINKS = { github: '', linkedin: '', portfolio: '' };
const EMPTY_FORM = {
    headline: '',
    bio: '',
    university: '',
    department: '',
    location: '',
    gender: '',
    skillsToTeach: [],
    skillsToLearn: [],
    links: { ...EMPTY_LINKS },
    education: [],
};
const EMPTY_EDU = { level: EDU_LEVELS[0], institute: '', board: '', group: '', gpa: '', passingYear: '' };

// Shared Tailwind / DaisyUI classes
const INPUT = 'input input-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const SELECT = 'select select-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const TEXTAREA = 'textarea textarea-bordered w-full bg-white focus:border-indigo-400 focus:outline-none';
const CARD = 'rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-6';
const PRIMARY_BTN = 'btn btn-sm border-0 bg-blue-600 text-white hover:bg-blue-700';

// ---------------------------------------------------------------------
// B) SMALL HELPER FUNCTIONS (plain JavaScript)
// ---------------------------------------------------------------------

// Turns a saved profile into the shape our edit form needs.
const profileToForm = (profile) => ({
    headline: profile?.headline ?? '',
    bio: profile?.bio ?? '',
    university: profile?.university ?? '',
    department: profile?.department ?? '',
    location: profile?.location ?? '',
    gender: profile?.gender ?? '',
    skillsToTeach: Array.isArray(profile?.skillsToTeach) ? [...profile.skillsToTeach] : [],
    skillsToLearn: Array.isArray(profile?.skillsToLearn) ? [...profile.skillsToLearn] : [],
    links: { ...EMPTY_LINKS, ...(profile?.links ?? {}) },
    education: Array.isArray(profile?.education)
        ? profile.education.map((item) => ({
              ...EMPTY_EDU,
              ...item,
              gpa: item?.gpa ?? '',
              passingYear: item?.passingYear ?? '',
          }))
        : [],
});

// How complete is the profile? (10 small checks -> 0 to 100 %)
const getCompleteness = (profile) => {
    const checks = [
        Boolean(profile?.headline),
        Boolean(profile?.bio),
        Boolean(profile?.university),
        Boolean(profile?.department),
        Boolean(profile?.location),
        Boolean(profile?.gender),
        (profile?.skillsToTeach ?? []).length > 0,
        (profile?.skillsToLearn ?? []).length > 0,
        (profile?.education ?? []).length > 0,
        Object.values(profile?.links ?? {}).some(Boolean),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};

// Finds the logged-in student's email. It tries your useUserRole hook first,
// then Firebase directly. Always lowercase, "" if nothing is found.
const getLoggedInEmail = (roleInfo) => {
    const fromHook = roleInfo?.email ?? roleInfo?.user?.email ?? roleInfo?.dbUser?.email;
    if (fromHook) return String(fromHook).trim().toLowerCase();
    try {
        return (getAuth()?.currentUser?.email ?? '').trim().toLowerCase();
    } catch (error) {
        return '';
    }
};

// Gets a readable error message from an axios error.
const getErrorMessage = (error) =>
    error?.response?.data?.message ?? error?.message ?? 'Something went wrong. Please try again.';

// Small pop-up message (react-toastify).
// type = "success" | "error" | "warning"
// NOTE: <ToastContainer /> must be added ONCE in your app (main.jsx or
// RootLayout). If it is already there, you do not need to do anything.
const showToast = (type, message) => {
    const show = toast?.[type] ?? toast; // unknown type? use a plain toast
    show(message, { position: 'top-right', autoClose: 2600 });
};

// Turns a date string into "12 Nov 2026". Returns "-" if the date is bad.
const formatDate = (value) => {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        : '-';
};

// ---------------------------------------------------------------------
// C) TINY REUSABLE PIECES (each one has exactly ONE visual job)
// ---------------------------------------------------------------------

// A coloured pill for one skill. Shows a small "x" only when onRemove is given.
function SkillChip({ label, color, onRemove }) {
    return (
        <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{ backgroundColor: color, color: INK }}
        >
            {label}
            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    aria-label={`Remove ${label}`}
                    className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/10"
                >
                    <FaTimes size={9} />
                </button>
            )}
        </span>
    );
}

// Card title with a small coloured icon bubble.
function SectionTitle({ icon: Icon, color, children }) {
    return (
        <h3 className="mb-4 flex items-center gap-3 text-base font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: color, color: INK }}>
                {Icon && <Icon size={15} />}
            </span>
            {children}
        </h3>
    );
}

// One number card in the stats row at the top.
function StatCard({ icon: Icon, label, value, hint, color }) {
    return (
        <div className="rounded-2xl p-4" style={{ backgroundColor: color, color: INK }}>
            <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
                {Icon && <Icon size={16} className="opacity-70" />}
            </div>
            <p className="mt-2 text-3xl font-extrabold leading-none">{value}</p>
            {hint && <p className="mt-1 text-xs opacity-70">{hint}</p>}
        </div>
    );
}

// One "label + value" row in the About card (hidden-friendly: shows a soft placeholder).
function InfoRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-500">
                {Icon && <Icon size={13} />}
            </span>
            <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</dt>
                <dd className="mt-0.5 whitespace-pre-line break-words text-sm text-gray-700">
                    {value || <span className="text-gray-400">Not added yet</span>}
                </dd>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------
// D) ProfileApi — the ONLY place that knows server URLs
// ---------------------------------------------------------------------
class ProfileApi {
    constructor(http, email) {
        // "http" is your axios instance. "email" is the logged-in student's email;
        // it goes into the URL so the server knows whose profile to use.
        this.http = http;
        this.email = encodeURIComponent(email ?? '');
    }

    async getProfile() {
        const res = await this.http.get(`/profile/${this.email}`);
        return res?.data ?? null;
    }

    async saveProfile(payload) {
        const res = await this.http.put(`/profile/${this.email}`, payload);
        return res?.data ?? null;
    }

    async clearProfile() {
        const res = await this.http.delete(`/profile/${this.email}`);
        return res?.data ?? null;
    }

    async getCreditRequests() {
        const res = await this.http.get(`/credit-requests/my/${this.email}`);
        return Array.isArray(res?.data) ? res.data : [];
    }

    async requestCredits(payload) {
        const res = await this.http.post('/credit-requests', {
            ...payload,
            email: decodeURIComponent(this.email),
        });
        return res?.data ?? null;
    }
}

// ---------------------------------------------------------------------
// E) MyProfileView — the class component that draws the page
// ---------------------------------------------------------------------
class MyProfileView extends Component {
    constructor(props) {
        super(props);

        // The "api helper" built from the axios instance we received
        this.api = new ProfileApi(props?.axiosSecure, props?.email);

        // Used to avoid updating the screen after the page is closed
        this.isAlive = false;

        // Everything the screen needs to remember
        this.state = {
            profile: null,           // saved profile from the database
            loading: true,           // first load in progress?
            loadError: '',           // text if first load failed
            isEditing: false,        // are we in edit mode?
            saving: false,           // is "Save" running?
            form: { ...EMPTY_FORM }, // the values typed in the edit form
            formErrors: {},          // validation messages
            teachInput: '',          // text typed in the "I can teach" box
            learnInput: '',          // text typed in the "I want to learn" box
            creditRequests: [],      // this user's past credit requests
            creditAmount: '10',      // amount typed in the request box
            creditReason: '',        // reason typed in the request box
            requestingCredits: false,
            showDeleteModal: false,  // is the "are you sure?" box open?
            clearing: false,         // is the delete request running?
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

    // setState that does nothing if the page was already closed
    safeSetState = (update) => {
        if (this.isAlive) this.setState(update);
    };

    // ---------- loading data ----------
    loadPage = async () => {
        // No email = we cannot know whose profile to load
        if (!this.props?.email) {
            this.safeSetState({ loading: false, loadError: 'Could not find your login email. Please log in again.' });
            return;
        }

        this.safeSetState({ loading: true, loadError: '' });
        try {
            const profile = await this.api.getProfile();

            // Only students have credit requests
            let creditRequests = [];
            if (this.props?.role === 'user') {
                creditRequests = await this.api.getCreditRequests().catch(() => []);
            }

            this.safeSetState({ profile, creditRequests, loading: false });
        } catch (error) {
            this.safeSetState({ loading: false, loadError: getErrorMessage(error) });
        }
    };

    // ---------- edit mode ----------
    startEditing = () => {
        this.setState({
            isEditing: true,
            form: profileToForm(this.state.profile),
            formErrors: {},
            teachInput: '',
            learnInput: '',
        });
    };

    cancelEditing = () => {
        this.setState({ isEditing: false, form: { ...EMPTY_FORM }, formErrors: {}, teachInput: '', learnInput: '' });
    };

    // One handler for headline / bio / university / department / location typing
    handleFieldChange = (event) => {
        const { name, value } = event?.target ?? {};
        if (!name) return;
        this.setState((prev) => ({ form: { ...prev.form, [name]: value } }));
    };

    handleLinkChange = (key, value) => {
        this.setState((prev) => ({
            form: { ...prev.form, links: { ...(prev?.form?.links ?? EMPTY_LINKS), [key]: value } },
        }));
    };

    selectGender = (gender) => {
        this.setState((prev) => ({ form: { ...prev.form, gender } }));
    };

    // ---------- skills ----------
    // listKey  = "skillsToTeach" or "skillsToLearn"
    // inputKey = "teachInput"    or "learnInput"
    addSkill = (listKey, inputKey) => {
        const value = (this.state[inputKey] ?? '').trim();
        const list = this.state?.form?.[listKey] ?? [];

        if (!value) return;
        if (value.length > MAX_SKILL_LENGTH) {
            showToast('warning', `A skill can be at most ${MAX_SKILL_LENGTH} characters`);
            return;
        }
        if (list.length >= MAX_SKILLS) {
            showToast('warning', `You can add at most ${MAX_SKILLS} skills in one list`);
            return;
        }
        if (list.some((skill) => skill?.toLowerCase() === value.toLowerCase())) {
            showToast('warning', `"${value}" is already in the list`);
            return;
        }

        this.setState((prev) => ({
            form: { ...prev.form, [listKey]: [...(prev?.form?.[listKey] ?? []), value] },
            [inputKey]: '',
        }));
    };

    removeSkill = (listKey, index) => {
        this.setState((prev) => ({
            form: { ...prev.form, [listKey]: (prev?.form?.[listKey] ?? []).filter((_, i) => i !== index) },
        }));
    };

    // Pressing Enter in a skill box adds the skill (instead of submitting anything)
    handleSkillKeyDown = (event, listKey, inputKey) => {
        if (event?.key === 'Enter') {
            event.preventDefault();
            this.addSkill(listKey, inputKey);
        }
    };

    // If the student typed a skill but forgot to press "Add", we add it for them on Save.
    mergePendingSkills = () =>
        new Promise((resolve) => {
            this.setState((prev) => {
                const addPending = (list, text) => {
                    const value = (text ?? '').trim();
                    const current = Array.isArray(list) ? list : [];
                    const tooLong = value.length > MAX_SKILL_LENGTH;
                    const full = current.length >= MAX_SKILLS;
                    const duplicate = current.some((s) => s?.toLowerCase() === value.toLowerCase());
                    return !value || tooLong || full || duplicate ? current : [...current, value];
                };
                return {
                    form: {
                        ...prev.form,
                        skillsToTeach: addPending(prev?.form?.skillsToTeach, prev?.teachInput),
                        skillsToLearn: addPending(prev?.form?.skillsToLearn, prev?.learnInput),
                    },
                    teachInput: '',
                    learnInput: '',
                };
            }, resolve);
        });

    // ---------- education list ----------
    addEducation = () => {
        this.setState((prev) => {
            const list = prev?.form?.education ?? [];
            if (list.length >= MAX_EDUCATION) return null; // null = change nothing
            return { form: { ...prev.form, education: [...list, { ...EMPTY_EDU }] } };
        });
    };

    updateEducation = (index, field, value) => {
        this.setState((prev) => {
            const list = (prev?.form?.education ?? []).map((item, i) =>
                i === index ? { ...item, [field]: value } : item
            );
            return { form: { ...prev.form, education: list } };
        });
    };

    removeEducation = (index) => {
        this.setState((prev) => ({
            form: {
                ...prev.form,
                education: (prev?.form?.education ?? []).filter((_, i) => i !== index),
            },
        }));
    };

    // ---------- checking the form before sending ----------
    validateForm = () => {
        const form = this.state.form ?? EMPTY_FORM;
        const errors = {};
        const thisYear = new Date().getFullYear();

        if ((form.headline ?? '').trim().length > 80) errors.headline = 'Headline can be at most 80 characters.';
        if ((form.bio ?? '').trim().length > MAX_BIO) errors.bio = `Bio can be at most ${MAX_BIO} characters.`;
        if ((form.university ?? '').trim().length > 100) errors.university = 'University name is too long.';
        if ((form.department ?? '').trim().length > 100) errors.department = 'Department name is too long.';
        if ((form.location ?? '').trim().length > 80) errors.location = 'Location can be at most 80 characters.';

        // Links are optional, but when typed they must start with http:// or https://
        Object.entries(form?.links ?? {}).some(([key, value]) => {
            const link = (value ?? '').trim();
            if (link && !/^https?:\/\/\S+$/i.test(link)) {
                errors.links = `The ${key} link must start with http:// or https://`;
                return true;
            }
            return false;
        });

        // Check every education row, report the first problem found
        (form.education ?? []).some((item, i) => {
            const label = `Education #${i + 1}`;
            if (!(item?.institute ?? '').trim()) {
                errors.education = `${label}: institute name is required.`;
                return true;
            }
            const gpa = item?.gpa;
            if (gpa !== '' && gpa != null && (Number.isNaN(Number(gpa)) || Number(gpa) < 0 || Number(gpa) > 5)) {
                errors.education = `${label}: GPA must be between 0 and 5.`;
                return true;
            }
            const year = item?.passingYear;
            if (year !== '' && year != null && (Number(year) < 1980 || Number(year) > thisYear + 6)) {
                errors.education = `${label}: passing year looks wrong.`;
                return true;
            }
            return false;
        });

        this.setState({ formErrors: errors });
        return Object.keys(errors).length === 0;
    };

    // ---------- Save ----------
    handleSave = async () => {
        await this.mergePendingSkills(); // add skills that were typed but not "Added"
        if (!this.validateForm()) return;

        const form = this.state.form ?? EMPTY_FORM;
        const payload = {
            headline: (form.headline ?? '').trim(),
            bio: (form.bio ?? '').trim(),
            university: (form.university ?? '').trim(),
            department: (form.department ?? '').trim(),
            location: (form.location ?? '').trim(),
            gender: form.gender ?? '',
            skillsToTeach: form.skillsToTeach ?? [],
            skillsToLearn: form.skillsToLearn ?? [],
            links: {
                github: (form?.links?.github ?? '').trim(),
                linkedin: (form?.links?.linkedin ?? '').trim(),
                portfolio: (form?.links?.portfolio ?? '').trim(),
            },
            education: (form.education ?? []).map((item) => ({
                level: item?.level,
                institute: (item?.institute ?? '').trim(),
                board: item?.board ?? '',
                group: item?.group ?? '',
                gpa: item?.gpa === '' || item?.gpa == null ? '' : Number(item.gpa),
                passingYear: item?.passingYear === '' || item?.passingYear == null ? '' : Number(item.passingYear),
            })),
        };

        this.setState({ saving: true });
        try {
            const profile = await this.api.saveProfile(payload);
            this.safeSetState({ profile, isEditing: false, saving: false, formErrors: {} });
            showToast('success', 'Profile updated');
        } catch (error) {
            this.safeSetState({ saving: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // ---------- Delete (clears the details, NOT the account) ----------
    // Step 1: the "Delete Details" button only OPENS the confirm box
    handleClear = () => {
        this.setState({ showDeleteModal: true });
    };

    // Closes the confirm box without deleting anything
    closeDeleteModal = () => {
        if (!this.state.clearing) this.setState({ showDeleteModal: false });
    };

    // Step 2: the red "Yes, delete" button in the box does the real work
    confirmClear = async () => {
        this.setState({ clearing: true });
        try {
            const profile = await this.api.clearProfile();
            this.safeSetState({ profile, isEditing: false, showDeleteModal: false, clearing: false });
            showToast('success', 'Profile details deleted');
        } catch (error) {
            this.safeSetState({ clearing: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // ---------- Ask the admin for credits ----------
    handleCreditRequest = async () => {
        const amount = Number(this.state.creditAmount);
        if (!Number.isInteger(amount) || amount < 1 || amount > MAX_CREDIT_REQUEST) {
            showToast('warning', `Enter a whole number from 1 to ${MAX_CREDIT_REQUEST}`);
            return;
        }

        this.setState({ requestingCredits: true });
        try {
            const created = await this.api.requestCredits({
                amount,
                reason: (this.state.creditReason ?? '').trim(),
            });
            this.safeSetState((prev) => ({
                creditRequests: created ? [created, ...(prev?.creditRequests ?? [])] : prev?.creditRequests ?? [],
                creditReason: '',
                requestingCredits: false,
            }));
            showToast('success', 'Credit request sent to admin');
        } catch (error) {
            this.safeSetState({ requestingCredits: false });
            showToast('error', getErrorMessage(error));
        }
    };

    // =================================================================
    //  RENDER HELPERS — each draws one piece of the page
    // =================================================================

    // ---- Top card: cover, picture, name, chips, buttons, profile strength ----
    renderCover() {
        const { profile, isEditing, saving, form } = this.state;
        const gender = isEditing ? form?.gender : profile?.gender;
        const avatar = AVATARS?.[gender];
        const name = profile?.name ?? 'Student';
        const percent = getCompleteness(profile);

        // Little coloured info chips under the name (only drawn when we have data)
        const chips = [
            { text: profile?.role ?? this.props?.role ?? 'user', color: PALETTE.lavender, icon: null, capital: true },
            { text: profile?.university, color: PALETTE.sky, icon: FaUniversity },
            { text: profile?.department, color: PALETTE.pink, icon: FaUserGraduate },
            { text: profile?.location, color: PALETTE.mint, icon: FaMapMarkerAlt },
        ].filter((chip) => chip?.text);

        return (
            <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
                {/* Soft gradient banner made from your 3 pastel colours */}
                <div className="h-28 md:h-36" style={{ backgroundImage: COVER_GRADIENT }} />

                <div className="px-5 pb-6 md:px-8">
                    {/* Picture (overlaps the banner) + action buttons */}
                    <div className="-mt-12 flex items-end justify-between gap-3 md:-mt-14">
                        {avatar ? (
                            <img
                                src={avatar}
                                alt={name}
                                className="h-24 w-24 rounded-full object-cover shadow-md ring-4 ring-white md:h-28 md:w-28"
                            />
                        ) : (
                            <span
                                className="flex h-24 w-24 items-center justify-center rounded-full text-4xl font-bold shadow-md ring-4 ring-white md:h-28 md:w-28"
                                style={{ backgroundColor: PALETTE.lavender, color: INK }}
                            >
                                {name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
                            </span>
                        )}

                        {/* Buttons change depending on view / edit mode */}
                        <div className="flex flex-wrap justify-end gap-2 pb-1">
                            {!isEditing ? (
                                <>
                                    <button type="button" onClick={this.startEditing} className={PRIMARY_BTN}>
                                        <FaPen size={12} /> Edit Profile
                                    </button>
                                    <button
                                        type="button"
                                        onClick={this.handleClear}
                                        className="btn btn-sm btn-outline border-red-200 text-red-600 hover:border-red-600 hover:bg-red-600 hover:text-white"
                                    >
                                        <FaTrashAlt size={12} /> Delete Details
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button type="button" onClick={this.handleSave} disabled={saving} className={PRIMARY_BTN}>
                                        {saving ? <span className="loading loading-spinner loading-xs" /> : <FaSave size={12} />} Save
                                    </button>
                                    <button type="button" onClick={this.cancelEditing} disabled={saving} className="btn btn-sm btn-ghost">
                                        <FaTimes size={12} /> Cancel
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Name, headline, email */}
                    <div className="mt-4 min-w-0">
                        <h2 className="truncate text-2xl font-extrabold text-gray-900">{name}</h2>
                        {profile?.headline && <p className="mt-0.5 text-sm font-medium text-gray-600">{profile.headline}</p>}
                        {profile?.email && (
                            <p className="mt-1 flex items-center gap-2 truncate text-sm text-gray-500">
                                <FaEnvelope size={12} /> {profile.email}
                            </p>
                        )}
                    </div>

                    {/* Coloured chips */}
                    {chips.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {chips.map((chip) => {
                                const Icon = chip?.icon;
                                return (
                                    <span
                                        key={`${chip.text}`}
                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${chip?.capital ? 'capitalize' : ''}`}
                                        style={{ backgroundColor: chip.color, color: INK }}
                                    >
                                        {Icon && <Icon size={10} />} {chip.text}
                                    </span>
                                );
                            })}
                        </div>
                    )}

                    {/* Profile strength bar */}
                    <div className="mt-5">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1.5 font-semibold text-gray-600">
                                <FaCheckCircle size={12} className="text-emerald-500" /> Profile strength
                            </span>
                            <span className="font-bold text-gray-800">{percent}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                            <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${percent}%`, backgroundImage: `linear-gradient(90deg, ${PALETTE.mint}, ${PALETTE.sky})` }}
                            />
                        </div>
                    </div>

                    {/* Picture chooser — only while editing */}
                    {isEditing && (
                        <div className="mt-6 border-t border-gray-100 pt-5">
                            <p className="mb-3 text-sm font-semibold text-gray-700">Choose your profile picture</p>
                            <div className="flex gap-4">
                                {[['male', 'Boy'], ['female', 'Girl']].map(([value, label]) => {
                                    const selected = form?.gender === value;
                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            onClick={() => this.selectGender(value)}
                                            aria-pressed={selected}
                                            className="flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 transition"
                                            style={{
                                                borderColor: selected ? '#6366f1' : '#f3f4f6',
                                                backgroundColor: selected ? PALETTE.lavender : 'transparent',
                                            }}
                                        >
                                            <img src={AVATARS[value]} alt={label} className="h-16 w-16 rounded-full object-cover" />
                                            <span className="text-xs font-semibold" style={{ color: INK }}>{label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </section>
        );
    }

    // ---- Stats row (students only) ----
    renderStats() {
        const { profile } = this.state;
        return (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon={FaCoins} label="Credits" value={profile?.credits ?? 0} hint="Your balance" color={PALETTE.mint} />
                <StatCard icon={FaLightbulb} label="Can teach" value={(profile?.skillsToTeach ?? []).length} hint="skills" color={PALETTE.lavender} />
                <StatCard icon={FaBookOpen} label="Want to learn" value={(profile?.skillsToLearn ?? []).length} hint="skills" color={PALETTE.sky} />
                <StatCard icon={FaGraduationCap} label="Education" value={(profile?.education ?? []).length} hint="entries" color={PALETTE.pink} />
            </div>
        );
    }

    // ---- About: headline / bio / university / department / location ----
    renderAbout() {
        const { profile, isEditing, form, formErrors } = this.state;

        // VIEW MODE
        if (!isEditing) {
            return (
                <section className={CARD}>
                    <SectionTitle icon={FaUserGraduate} color={PALETTE.lavender}>About me</SectionTitle>
                    <dl className="space-y-4">
                        <InfoRow icon={FaPen} label="Bio" value={profile?.bio} />
                        <div className="grid gap-4 md:grid-cols-2">
                            <InfoRow icon={FaUniversity} label="University" value={profile?.university} />
                            <InfoRow icon={FaUserGraduate} label="Department" value={profile?.department} />
                            <InfoRow icon={FaMapMarkerAlt} label="Location" value={profile?.location} />
                        </div>
                    </dl>
                </section>
            );
        }

        // EDIT MODE
        return (
            <section className={CARD}>
                <SectionTitle icon={FaUserGraduate} color={PALETTE.lavender}>About me</SectionTitle>
                <div className="space-y-4">
                    <label className="block">
                        <span className="mb-1 block text-sm font-medium text-gray-700">Headline</span>
                        <input
                            name="headline"
                            maxLength={80}
                            value={form?.headline ?? ''}
                            onChange={this.handleFieldChange}
                            placeholder="e.g. CSE student who loves React and teaching"
                            className={INPUT}
                        />
                        <span className="text-xs text-red-500">{formErrors?.headline}</span>
                    </label>

                    <label className="block">
                        <span className="mb-1 block text-sm font-medium text-gray-700">Bio</span>
                        <textarea
                            name="bio"
                            rows={4}
                            value={form?.bio ?? ''}
                            onChange={this.handleFieldChange}
                            placeholder="Tell other students what you can teach and what you want to learn..."
                            className={TEXTAREA}
                        />
                        <span className="mt-1 flex justify-between text-xs">
                            <span className="text-red-500">{formErrors?.bio}</span>
                            <span className="text-gray-400">{(form?.bio ?? '').length}/{MAX_BIO}</span>
                        </span>
                    </label>

                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="block">
                            <span className="mb-1 block text-sm font-medium text-gray-700">University</span>
                            <input name="university" value={form?.university ?? ''} onChange={this.handleFieldChange} placeholder="e.g. University of Dhaka" className={INPUT} />
                            <span className="text-xs text-red-500">{formErrors?.university}</span>
                        </label>
                        <label className="block">
                            <span className="mb-1 block text-sm font-medium text-gray-700">Department</span>
                            <input name="department" value={form?.department ?? ''} onChange={this.handleFieldChange} placeholder="e.g. Computer Science & Engineering" className={INPUT} />
                            <span className="text-xs text-red-500">{formErrors?.department}</span>
                        </label>
                        <label className="block md:col-span-2">
                            <span className="mb-1 block text-sm font-medium text-gray-700">Location</span>
                            <input name="location" value={form?.location ?? ''} onChange={this.handleFieldChange} placeholder="e.g. Dhaka, Bangladesh" className={INPUT} />
                            <span className="text-xs text-red-500">{formErrors?.location}</span>
                        </label>
                    </div>
                </div>
            </section>
        );
    }

    // ---- ONE skills group ("I can teach" or "I want to learn") ----
    renderSkillGroup({ title, icon: Icon, listKey, inputKey, placeholder, colorOffset }) {
        const { profile, isEditing, form } = this.state;
        const list = (isEditing ? form?.[listKey] : profile?.[listKey]) ?? [];

        return (
            <div>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Icon size={13} className="text-gray-400" /> {title}
                </p>

                {/* The chips (with "x" while editing) */}
                {list.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {list.map((skill, i) => (
                            <SkillChip
                                key={`${skill}-${i}`}
                                label={skill}
                                color={CHIP_COLORS[(i + colorOffset) % CHIP_COLORS.length]}
                                onRemove={isEditing ? () => this.removeSkill(listKey, i) : undefined}
                            />
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-400">{isEditing ? 'Nothing added yet.' : 'Not added yet'}</p>
                )}

                {/* Add box — only while editing */}
                {isEditing && (
                    <div className="mt-3 flex gap-2">
                        <input
                            value={this.state[inputKey] ?? ''}
                            maxLength={MAX_SKILL_LENGTH}
                            onChange={(e) => this.setState({ [inputKey]: e.target.value })}
                            onKeyDown={(e) => this.handleSkillKeyDown(e, listKey, inputKey)}
                            placeholder={placeholder}
                            className={`${INPUT} input-sm`}
                        />
                        <button type="button" onClick={() => this.addSkill(listKey, inputKey)} className="btn btn-sm border-0 text-gray-800" style={{ backgroundColor: CHIP_COLORS[colorOffset % CHIP_COLORS.length] }}>
                            <FaPlus size={10} /> Add
                        </button>
                    </div>
                )}
            </div>
        );
    }

    // ---- Skills card ----
    renderSkills() {
        return (
            <section className={CARD}>
                <SectionTitle icon={FaLightbulb} color={PALETTE.pink}>My skills</SectionTitle>
                <div className="space-y-6">
                    {this.renderSkillGroup({
                        title: 'I can teach',
                        icon: FaLightbulb,
                        listKey: 'skillsToTeach',
                        inputKey: 'teachInput',
                        placeholder: 'e.g. React, Excel, Photography',
                        colorOffset: 0,
                    })}
                    {this.renderSkillGroup({
                        title: 'I want to learn',
                        icon: FaBookOpen,
                        listKey: 'skillsToLearn',
                        inputKey: 'learnInput',
                        placeholder: 'e.g. Guitar, Spanish, Figma',
                        colorOffset: 2,
                    })}
                </div>
            </section>
        );
    }

    // ---- Social links ----
    renderLinks() {
        const { profile, isEditing, form, formErrors } = this.state;
        const fields = [
            { key: 'github', label: 'GitHub', icon: FaGithub, placeholder: 'https://github.com/yourname', color: PALETTE.lavender },
            { key: 'linkedin', label: 'LinkedIn', icon: FaLinkedin, placeholder: 'https://linkedin.com/in/yourname', color: PALETTE.sky },
            { key: 'portfolio', label: 'Portfolio', icon: FaGlobe, placeholder: 'https://yourwebsite.com', color: PALETTE.mint },
        ];

        // VIEW MODE: only show the links that exist
        if (!isEditing) {
            const filled = fields.filter((f) => profile?.links?.[f.key]);
            return (
                <section className={CARD}>
                    <SectionTitle icon={FaGlobe} color={PALETTE.sky}>Links</SectionTitle>
                    {filled.length === 0 ? (
                        <p className="text-sm text-gray-400">No links added yet.</p>
                    ) : (
                        <ul className="space-y-2">
                            {filled.map((f) => {
                                const Icon = f.icon;
                                return (
                                    <li key={f.key}>
                                        <a
                                            href={profile.links[f.key]}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition hover:opacity-80"
                                            style={{ backgroundColor: f.color, color: INK }}
                                        >
                                            <Icon size={15} /> {f.label}
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            );
        }

        // EDIT MODE
        return (
            <section className={CARD}>
                <SectionTitle icon={FaGlobe} color={PALETTE.sky}>Links</SectionTitle>
                <div className="space-y-3">
                    {fields.map((f) => {
                        const Icon = f.icon;
                        return (
                            <label key={f.key} className="flex items-center gap-2">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: f.color, color: INK }}>
                                    <Icon size={14} />
                                </span>
                                <input
                                    value={form?.links?.[f.key] ?? ''}
                                    onChange={(e) => this.handleLinkChange(f.key, e.target.value)}
                                    placeholder={f.placeholder}
                                    className={`${INPUT} input-sm`}
                                />
                            </label>
                        );
                    })}
                    {formErrors?.links && <p className="text-xs text-red-500">{formErrors.links}</p>}
                </div>
            </section>
        );
    }

    // ---- Education (Bangladeshi curriculum) ----
    renderEducation() {
        const { profile, isEditing, form, formErrors } = this.state;
        const list = isEditing ? form?.education ?? [] : profile?.education ?? [];

        return (
            <section className={CARD}>
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="flex items-center gap-3 text-base font-bold text-gray-900">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: PALETTE.mint, color: INK }}>
                            <FaGraduationCap size={15} />
                        </span>
                        Education
                    </h3>
                    {isEditing && (
                        <button type="button" onClick={this.addEducation} disabled={list.length >= MAX_EDUCATION} className="btn btn-xs border-0 text-gray-800" style={{ backgroundColor: PALETTE.mint }}>
                            <FaPlus size={10} /> Add
                        </button>
                    )}
                </div>

                {/* Nothing added yet */}
                {list.length === 0 && (
                    <p className="text-sm text-gray-400">
                        {isEditing ? 'Click "Add" to enter your SSC, HSC, Bachelor results...' : 'No education details added yet.'}
                    </p>
                )}

                {/* VIEW MODE: timeline-style cards */}
                {!isEditing && list.length > 0 && (
                    <ul className="space-y-3">
                        {list.map((item, i) => (
                            <li key={`${item?.level}-${i}`} className="flex gap-3 rounded-2xl border border-gray-100 p-4">
                                <span
                                    className="mt-0.5 h-10 w-1.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }}
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="rounded-full px-3 py-0.5 text-xs font-bold" style={{ backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length], color: INK }}>
                                            {item?.level}
                                        </span>
                                        {item?.passingYear ? <span className="text-xs text-gray-500">Passed {item.passingYear}</span> : null}
                                    </div>
                                    <p className="mt-2 text-sm font-semibold text-gray-800">{item?.institute}</p>
                                    <p className="text-xs text-gray-500">
                                        {[item?.group, item?.board ? `${item.board} Board` : '', item?.gpa !== '' && item?.gpa != null ? `GPA ${item.gpa}` : '']
                                            .filter(Boolean)
                                            .join(' · ') || ' '}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {/* EDIT MODE: forms */}
                {isEditing && list.length > 0 && (
                    <div className="space-y-4">
                        {list.map((item, i) => (
                            <div key={i} className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
                                <div className="grid gap-3 md:grid-cols-2">
                                    <select value={item?.level ?? EDU_LEVELS[0]} onChange={(e) => this.updateEducation(i, 'level', e.target.value)} className={SELECT}>
                                        {EDU_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                                    </select>
                                    <input value={item?.institute ?? ''} onChange={(e) => this.updateEducation(i, 'institute', e.target.value)} placeholder="School / College / University name" className={INPUT} />
                                    <select value={item?.board ?? ''} onChange={(e) => this.updateEducation(i, 'board', e.target.value)} className={SELECT}>
                                        <option value="">Board (optional)</option>
                                        {BOARDS.map((board) => <option key={board} value={board}>{board}</option>)}
                                    </select>
                                    <select value={item?.group ?? ''} onChange={(e) => this.updateEducation(i, 'group', e.target.value)} className={SELECT}>
                                        <option value="">Group (optional)</option>
                                        {GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
                                    </select>
                                    <input type="number" step="0.01" min="0" max="5" value={item?.gpa ?? ''} onChange={(e) => this.updateEducation(i, 'gpa', e.target.value)} placeholder="GPA (0 - 5)" className={INPUT} />
                                    <input type="number" value={item?.passingYear ?? ''} onChange={(e) => this.updateEducation(i, 'passingYear', e.target.value)} placeholder="Passing year" className={INPUT} />
                                </div>
                                <button type="button" onClick={() => this.removeEducation(i)} className="btn btn-xs btn-ghost mt-3 text-red-600">
                                    <FaTrashAlt size={10} /> Remove
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {isEditing && formErrors?.education && <p className="mt-3 text-sm text-red-500">{formErrors.education}</p>}
            </section>
        );
    }

    // ---- Credits (students only) ----
    renderCredits() {
        const { profile, creditRequests, creditAmount, creditReason, requestingCredits } = this.state;
        const requests = Array.isArray(creditRequests) ? creditRequests : [];
        const hasPending = requests.some((r) => r?.status === 'pending');

        // Colour of the little status label
        const statusColor = {
            pending: PALETTE.sky,
            approved: PALETTE.mint,
            rejected: PALETTE.pink,
        };

        return (
            <section className={CARD}>
                <SectionTitle icon={FaCoins} color={PALETTE.mint}>Credits</SectionTitle>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Balance + request form */}
                    <div>
                        <div className="rounded-2xl p-4" style={{ backgroundImage: `linear-gradient(120deg, ${PALETTE.mint}, ${PALETTE.sky})`, color: INK }}>
                            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Total credits</p>
                            <p className="mt-1 text-4xl font-extrabold">{profile?.credits ?? 0}</p>
                            <p className="mt-1 text-xs opacity-70">Learning costs 5 credits · Teaching earns 10 credits</p>
                        </div>

                        <div className="mt-4 space-y-3">
                            {/* Quick amount buttons */}
                            <div className="flex flex-wrap gap-2">
                                {QUICK_AMOUNTS.map((amount) => (
                                    <button
                                        key={amount}
                                        type="button"
                                        disabled={hasPending}
                                        onClick={() => this.setState({ creditAmount: String(amount) })}
                                        className="rounded-full border px-3 py-1 text-xs font-semibold transition disabled:opacity-50"
                                        style={{
                                            borderColor: String(amount) === String(creditAmount) ? '#6366f1' : '#e5e7eb',
                                            backgroundColor: String(amount) === String(creditAmount) ? PALETTE.lavender : 'white',
                                            color: INK,
                                        }}
                                    >
                                        +{amount}
                                    </button>
                                ))}
                            </div>
                            <input
                                type="number"
                                min="1"
                                max={MAX_CREDIT_REQUEST}
                                value={creditAmount}
                                onChange={(e) => this.setState({ creditAmount: e.target.value })}
                                disabled={hasPending}
                                placeholder="How many credits?"
                                className={INPUT}
                            />
                            <textarea
                                rows={2}
                                maxLength={200}
                                value={creditReason}
                                onChange={(e) => this.setState({ creditReason: e.target.value })}
                                disabled={hasPending}
                                placeholder="Reason (optional)"
                                className={TEXTAREA}
                            />
                            <button
                                type="button"
                                onClick={this.handleCreditRequest}
                                disabled={hasPending || requestingCredits}
                                className={`${PRIMARY_BTN} w-full`}
                            >
                                {requestingCredits ? <span className="loading loading-spinner loading-xs" /> : <FaCoins size={12} />}
                                Request credits from admin
                            </button>
                            {hasPending && (
                                <p className="text-xs text-amber-600">You already have a pending request. Please wait for the admin.</p>
                            )}
                        </div>
                    </div>

                    {/* Past requests */}
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">My requests</p>
                        {requests.length === 0 ? (
                            <p className="text-sm text-gray-400">No credit requests yet.</p>
                        ) : (
                            <ul className="space-y-2">
                                {requests.slice(0, 5).map((req, i) => (
                                    <li key={req?._id ?? i} className="flex items-center justify-between rounded-2xl border border-gray-100 px-4 py-3">
                                        <div>
                                            <p className="text-sm font-semibold text-gray-800">+{req?.amount ?? 0} credits</p>
                                            <p className="text-xs text-gray-400">{formatDate(req?.createdAt)}</p>
                                        </div>
                                        <span
                                            className="rounded-full px-3 py-1 text-xs font-bold capitalize"
                                            style={{ backgroundColor: statusColor?.[req?.status] ?? PALETTE.sky, color: INK }}
                                        >
                                            {req?.status ?? 'pending'}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </section>
        );
    }

    // ---- The "Are you sure?" box (DaisyUI modal). Draws nothing when closed. ----
    renderDeleteModal() {
        const { showDeleteModal, clearing } = this.state;
        if (!showDeleteModal) return null;

        return (
            <div className="modal modal-open" role="dialog" aria-modal="true">
                <div className="modal-box bg-white">
                    <h3 className="text-lg font-bold text-gray-900">Delete profile details?</h3>
                    <p className="py-3 text-sm text-gray-600">
                        Your headline, bio, university, department, location, picture, skills, links and education
                        will be cleared. Your account and credits stay safe.
                    </p>
                    <div className="modal-action">
                        <button type="button" onClick={this.closeDeleteModal} disabled={clearing} className="btn btn-sm btn-ghost">
                            Cancel
                        </button>
                        <button type="button" onClick={this.confirmClear} disabled={clearing} className="btn btn-sm border-0 bg-red-600 text-white hover:bg-red-700">
                            {clearing && <span className="loading loading-spinner loading-xs" />} Yes, delete
                        </button>
                    </div>
                </div>
                {/* Clicking the dark area closes the box */}
                <div className="modal-backdrop bg-black/40" onClick={this.closeDeleteModal} />
            </div>
        );
    }

    // =================================================================
    //  MAIN RENDER
    // =================================================================
    render() {
        const { loading, loadError, profile } = this.state;
        const isStudent = this.props?.role === 'user';

        // 1) First load in progress
        if (loading) return <Loading message="Loading your profile..." />;

        // 2) Load failed -> friendly error with a retry button
        if (loadError || !profile) {
            return (
                <div className={`${CARD} mx-auto max-w-md text-center`}>
                    <p className="font-semibold text-gray-800">We could not load your profile</p>
                    <p className="mt-1 text-sm text-gray-500">{loadError || 'Profile not found.'}</p>
                    <button type="button" onClick={this.loadPage} className={`${PRIMARY_BTN} mt-4`}>
                        Try again
                    </button>
                </div>
            );
        }

        // 3) Normal page
        return (
            <div className="mx-auto max-w-6xl space-y-6">
                {this.renderCover()}

                {/* Credits & counters are for students only, admins do not need them */}
                {isStudent && this.renderStats()}

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left (wide) column */}
                    <div className="space-y-6 lg:col-span-2">
                        {this.renderAbout()}
                        {this.renderEducation()}
                        {isStudent && this.renderCredits()}
                    </div>

                    {/* Right (narrow) column */}
                    <div className="space-y-6">
                        {this.renderSkills()}
                        {this.renderLinks()}
                    </div>
                </div>

                {/* "Are you sure?" box (only visible after pressing Delete Details) */}
                {this.renderDeleteModal()}
            </div>
        );
    }
}

// ---------------------------------------------------------------------
// F) The exported component (a small function) — it only calls hooks
//    and gives the results to the class above as props.
// ---------------------------------------------------------------------
export default function MyProfile() {
    const axiosSecure = useAxiosSecure();
    const roleInfo = useUserRole() ?? {};

    // Wait until we know the role, so the class decides correctly from the start
    if (roleInfo?.roleLoading) return <Loading message="Loading your profile..." />;

    return (
        <MyProfileView
            axiosSecure={axiosSecure}
            role={roleInfo?.role}
            email={getLoggedInEmail(roleInfo)}
        />
    );
}