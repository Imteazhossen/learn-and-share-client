
import React, { useState, useContext } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";

import {
  FaHome,
  FaBars,
  FaChartPie,
  FaSearch,
  FaRegCalendarAlt,
  FaRegClock,
  FaWallet,
  FaRegStar,
  FaCog,
  FaRegBell,
  FaUsers,
  FaCoins,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
  FaSignOutAlt,
} from "react-icons/fa";

import { VscNewSession } from "react-icons/vsc";
import useUserRole from "../Hooks/useUserRole";

// Import AuthContext
import { AuthContext } from "../Contexts/AuthContext/AuthContext";

// =====================================================
// CONFIGURATION
// =====================================================

const APP_NAME = "LEARN&SHARE";
const DRAWER_ID = "dashboard-drawer";

const closeMobileDrawer = () => {
  const checkbox = document.getElementById(DRAWER_ID);
  if (checkbox) checkbox.checked = false;
};

// =====================================================
// SHARED LINKS (USER + ADMIN)
// =====================================================

const SHARED_LINKS = [
  {
    to: "/dashboard/myProfile",
    label: "Account Settings",
    icon: FaCog,
  },
  {
    to: "/dashboard/notifications",
    label: "Notifications",
    icon: FaRegBell,
  },
];

// =====================================================
// STUDENT LINKS
// =====================================================

const USER_LINKS = [
  {
    to: "/dashboard/userOverview",
    label: "Overview",
    icon: FaChartPie,
  },
  {
    to: "/exploreSkills",
    label: "Explore Skills",
    icon: FaSearch,
  },
  {
    to: "/dashboard/mySessions",
    label: "My Sessions",
    icon: FaRegCalendarAlt,
  },
  {
    to: "/dashboard/sessionRequest",
    label: "Session Requests",
    icon: VscNewSession,
  },
  {
    to: "/dashboard/myAvailability",
    label: "My Availability",
    icon: FaRegClock,
  },
  {
    to: "/dashboard/wallet",
    label: "Wallet",
    icon: FaWallet,
  },
  {
    to: "/dashboard/myReviews",
    label: "My Reviews",
    icon: FaRegStar,
  },
];

// =====================================================
// ADMIN LINKS
// =====================================================

const ADMIN_LINKS = [
  {
    to: "/dashboard/adminOverview",
    label: "Overview",
    icon: FaChartPie,
  },
  {
    to: "/dashboard/manageUsers",
    label: "Manage Users",
    icon: FaUsers,
  },
  {
    to: "/dashboard/creditRequests",
    label: "Credit Requests",
    icon: FaCoins,
  },
  {
    to: "/dashboard/manageSessions",
    label: "Manage Sessions",
    icon: FaRegCalendarAlt,
  },
];

// =====================================================
// GET LINKS BASED ON ROLE
// =====================================================

const getLinksByRole = (role) => {
  if (role === "admin") {
    return [...ADMIN_LINKS, ...SHARED_LINKS];
  }

  if (role === "user") {
    return [...USER_LINKS, ...SHARED_LINKS];
  }

  return [];
};

// =====================================================
// GET PAGE TITLE
// =====================================================

const getPageTitle = (pathname, links) => {
  const currentLink = links.find((link) => link.to === pathname);

  if (currentLink) return currentLink.label;

  if (pathname === "/dashboard") return "Dashboard";
  if (pathname === "/dashboard/forbidden") return "Access Denied";
  if (pathname === "/dashboard/sessionRequest") return "Session Request";

  return "Dashboard";
};

// =====================================================
// SIDEBAR BRAND
// =====================================================

function SidebarBrand({ collapsed, onToggle }) {
  return (
    <div className="px-4 pt-5 pb-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xl font-black tracking-tight text-blue-600">
          <span className={collapsed ? "lg:hidden" : ""}>
            {APP_NAME}
          </span>

          {collapsed && (
            <span className="hidden lg:inline">L&S</span>
          )}
        </span>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-50 lg:flex"
        >
          {collapsed ? (
            <FaAngleDoubleRight size={12} />
          ) : (
            <FaAngleDoubleLeft size={12} />
          )}
        </button>
      </div>

      <p
        className={`mt-5 text-xs font-medium text-gray-500 ${
          collapsed ? "lg:hidden" : ""
        }`}
      >
        Dashboard
      </p>
    </div>
  );
}

// =====================================================
// SIDEBAR LINK
// =====================================================

function SidebarLink({ link, collapsed }) {
  if (!link?.to) return null;

  const Icon = link.icon;

  return (
    <li>
      <NavLink
        to={link.to}
        end
        title={collapsed ? link.label : undefined}
        onClick={closeMobileDrawer}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors
          ${collapsed ? "lg:justify-center" : ""}
          ${
            isActive
              ? "bg-blue-50 font-semibold text-blue-600"
              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          }`
        }
      >
        {Icon && <Icon size={16} className="shrink-0" />}

        <span className={collapsed ? "lg:hidden" : ""}>
          {link.label}
        </span>
      </NavLink>
    </li>
  );
}

// =====================================================
// SIDEBAR LOADING SKELETON
// =====================================================

function SidebarSkeleton() {
  return (
    <ul className="space-y-2 px-3" aria-busy="true">
      {[1, 2, 3, 4, 5].map((item) => (
        <li
          key={item}
          className="h-9 animate-pulse rounded-lg bg-gray-100"
        />
      ))}
    </ul>
  );
}

// =====================================================
// PROFILE AVATAR
// =====================================================

function Avatar({ name, photo }) {
  const [imageFailed, setImageFailed] = useState(false);

  const firstLetter =
    name?.trim()?.charAt(0)?.toUpperCase() || "S";

  if (photo && !imageFailed) {
    return (
      <img
        src={photo}
        alt={name || "Profile"}
        onError={() => setImageFailed(true)}
        className="h-10 w-10 rounded-full object-cover"
      />
    );
  }

  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
      {firstLetter}
    </span>
  );
}

// =====================================================
// TOP BAR
// =====================================================

function TopBar({
  title,
  displayName,
  photo,
  role,
  roleLoading,
  notificationCount,
}) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-100 bg-white px-4 py-3 md:px-8">
      {/* Mobile sidebar button */}
      <label
        htmlFor={DRAWER_ID}
        aria-label="Open sidebar"
        className="btn btn-ghost btn-sm px-2 lg:hidden"
      >
        <FaBars size={18} />
      </label>

      {/* Page title */}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold text-gray-900">
          {title}
        </h1>

        <p className="truncate text-xs text-gray-500">
          Welcome back, {displayName}
        </p>
      </div>

      {/* Role badge */}
      {!roleLoading && role && (
        <span className="badge badge-outline hidden border-blue-200 font-semibold capitalize text-blue-600 sm:inline-flex">
          {role}
        </span>
      )}

      {/* Notifications */}
      <NavLink
        to="/dashboard/notifications"
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:bg-gray-50"
      >
        <FaRegBell size={16} />

        {notificationCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {notificationCount > 9 ? "9+" : notificationCount}
          </span>
        )}
      </NavLink>

      {/* Avatar */}
      <Avatar name={displayName} photo={photo} />
    </header>
  );
}

// =====================================================
// MAIN DASHBOARD LAYOUT
// =====================================================

export default function DashboardLayout() {
  // Get logged-in user's role
  const roleInfo = useUserRole() ?? {};

  const role = roleInfo?.role;
  const roleLoading = roleInfo?.roleLoading ?? false;

  // Get logout function from AuthContext
  const { logOut } = useContext(AuthContext);

  // React Router navigation
  const navigate = useNavigate();

  // Logout handler
  const handleLogout = async () => {
    try {
      await logOut();

      // Close mobile sidebar
      closeMobileDrawer();

      // Redirect to home after successful logout
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // User information
  const displayName =
    roleInfo?.dbUser?.name ??
    roleInfo?.user?.displayName ??
    roleInfo?.user?.name ??
    "Student";

  const photo =
    roleInfo?.dbUser?.photoURL ??
    roleInfo?.user?.photoURL ??
    null;

  const notificationCount =
    Number(roleInfo?.notificationCount ?? 0) || 0;

  // Get sidebar links according to role
  const links = getLinksByRole(role);

  // Current route
  const location = useLocation();

  const pageTitle = getPageTitle(location.pathname, links);

  // Sidebar collapse state
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="drawer lg:drawer-open">
      {/* Mobile drawer checkbox */}
      <input
        id={DRAWER_ID}
        type="checkbox"
        className="drawer-toggle"
      />

      {/* ================================================= */}
      {/* MAIN CONTENT */}
      {/* ================================================= */}

      <div className="drawer-content flex min-h-screen flex-col bg-[#f6f7f9]">
        {/* Top navigation */}
        <TopBar
          title={pageTitle}
          displayName={displayName}
          photo={photo}
          role={role}
          roleLoading={roleLoading}
          notificationCount={notificationCount}
        />

        {/* Nested dashboard pages */}
        <main className="flex-1 overflow-x-hidden p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      {/* ================================================= */}
      {/* SIDEBAR */}
      {/* ================================================= */}

      <div className="drawer-side z-30">
        {/* Mobile overlay */}
        <label
          htmlFor={DRAWER_ID}
          aria-label="Close sidebar"
          className="drawer-overlay"
        />

        <aside
          className={`flex min-h-full w-64 flex-col border-r border-gray-100 bg-white transition-all duration-300 ${
            collapsed ? "lg:w-20" : "lg:w-64"
          }`}
        >
          {/* Sidebar logo */}
          <SidebarBrand
            collapsed={collapsed}
            onToggle={() => setCollapsed((prev) => !prev)}
          />

          {/* Sidebar navigation */}
          <nav className="flex-1 overflow-y-auto pb-4">
            {/* Loading state */}
            {roleLoading && <SidebarSkeleton />}

            {/* Role-based navigation */}
            {!roleLoading && links.length > 0 && (
              <ul className="space-y-1 px-3">
                {links.map((link) => (
                  <SidebarLink
                    key={link.to}
                    link={link}
                    collapsed={collapsed}
                  />
                ))}
              </ul>
            )}

            {/* Unknown role */}
            {!roleLoading && links.length === 0 && (
              <p
                className={`px-6 text-xs text-gray-400 ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                No menu available for this account.
              </p>
            )}
          </nav>

          {/* Bottom actions */}
          <div className="space-y-2 border-t border-gray-100 px-3 py-3">
            {/* Back to Home */}
            <NavLink
              to="/"
              onClick={closeMobileDrawer}
              title={collapsed ? "Back to Home" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 ${
                collapsed ? "lg:justify-center" : ""
              }`}
            >
              <FaHome size={16} className="shrink-0" />

              <span className={collapsed ? "lg:hidden" : ""}>
                Back to Home
              </span>
            </NavLink>

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              title={collapsed ? "Logout" : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50 ${
                collapsed ? "lg:justify-center" : ""
              }`}
            >
              <FaSignOutAlt size={16} className="shrink-0" />

              <span className={collapsed ? "lg:hidden" : ""}>
                Logout
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
