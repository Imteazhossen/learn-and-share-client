
import React, { useContext, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaBars,
  FaTimes,
  FaTachometerAlt,
  FaSignOutAlt,
} from "react-icons/fa";

import logo from "../../../assets/logo.png";
import { AuthContext } from "../../../Contexts/AuthContext/AuthContext";

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { user, logOut, loading } = useContext(AuthContext);
  const navigate = useNavigate();

  // Public navigation links
  const publicNavItems = [
    { name: "Home", path: "/", end: true },
    { name: "Explore Skills", path: "/exploreSkills" },
    { name: "Contact Us", path: "/contactUs" },
  ];

  // Active link styling
  const getNavLinkClass = ({ isActive }) =>
    `relative px-3 py-2 text-[15px] transition-colors duration-200 ${
      isActive
        ? "font-semibold text-white"
        : "font-normal text-gray-300 hover:text-white"
    }`;

  // Close mobile menu
  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  // Firebase Logout
  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      await logOut();

      closeMobileMenu();

      // Redirect after successful logout
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Reusable navigation link
  const renderNavLink = (item, mobile = false) => (
    <NavLink
      key={item.path}
      to={item.path}
      end={item.end}
      onClick={mobile ? closeMobileMenu : undefined}
      className={({ isActive }) =>
        mobile
          ? `block rounded-lg px-4 py-3 text-sm transition-all duration-200 ${
              isActive
                ? "border-l-2 border-[#0055FF] bg-[#0055FF]/15 font-semibold text-white"
                : "text-gray-300 hover:bg-white/5 hover:text-white"
            }`
          : getNavLinkClass({ isActive })
      }
    >
      {({ isActive }) => (
        <span className="relative flex flex-col items-center">
          {item.name}

          {!mobile && isActive && (
            <motion.span
              layoutId="navbar-active-pill"
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 30,
              }}
              className="absolute -bottom-2 h-[2px] w-full rounded-full bg-[#0055FF] shadow-[0_0_8px_#0055FF]"
            />
          )}
        </span>
      )}
    </NavLink>
  );

  return (
    <motion.header
      initial={{ y: -25, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#070415]/95 text-gray-200 backdrop-blur-md"
    >
      <div className="navbar mx-auto h-20 max-w-7xl px-4 sm:px-8">

        {/* LEFT: LOGO */}
        <div className="navbar-start">
          <Link
            to="/"
            onClick={closeMobileMenu}
            className="flex items-center"
          >
            <motion.img
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 20,
              }}
              src={logo}
              alt="Learn & Share Logo"
              className="h-7 w-auto object-contain sm:h-8"
            />
          </Link>
        </div>

        {/* CENTER: DESKTOP NAVIGATION */}
        <div className="navbar-center hidden lg:flex">
          <ul className="flex items-center gap-2">

            {publicNavItems.map((item) =>
              renderNavLink(item)
            )}

            {/* Dashboard - Only for logged-in users */}
            {!loading && user && (
              <li>
                <NavLink
                  to="/dashboard"
                  className={getNavLinkClass}
                >
                  {({ isActive }) => (
                    <span className="relative flex flex-col items-center">
                      Dashboard

                      {isActive && (
                        <motion.span
                          layoutId="navbar-active-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute -bottom-2 h-[2px] w-full rounded-full bg-[#0055FF] shadow-[0_0_8px_#0055FF]"
                        />
                      )}
                    </span>
                  )}
                </NavLink>
              </li>
            )}

          </ul>
        </div>

        {/* RIGHT: AUTH BUTTONS */}
        <div className="navbar-end flex items-center gap-3">

          {/* Wait for Firebase authentication status */}
          {!loading && (
            <>
              {user ? (
                // LOGGED IN: LOGOUT BUTTON
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 17,
                  }}
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="hidden h-10 min-h-0 items-center gap-2 rounded-full border-none bg-[#0055FF] px-6 text-sm font-medium text-white shadow-[0_0_15px_rgba(0,85,255,0.3)] transition-all duration-300 hover:bg-[#0044CC] hover:shadow-[0_0_22px_rgba(0,85,255,0.55)] disabled:cursor-not-allowed disabled:opacity-60 sm:flex"
                >
                  <FaSignOutAlt size={14} />
                  {isLoggingOut ? "Logging out..." : "Logout"}
                </motion.button>
              ) : (
                // LOGGED OUT: LOGIN + REGISTER
                <div className="hidden items-center gap-3 sm:flex">

                  <Link
                    to="/login"
                    className="rounded-full px-5 py-2.5 text-sm font-medium text-gray-200 transition hover:text-[#0055FF]"
                  >
                    Login
                  </Link>

                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 17,
                    }}
                  >
                    <Link
                      to="/register"
                      className="btn h-10 min-h-0 rounded-full border-none bg-[#0055FF] px-6 text-sm font-medium text-white shadow-[0_0_15px_rgba(0,85,255,0.4)] transition-shadow duration-300 hover:bg-[#0044CC] hover:shadow-[0_0_22px_rgba(0,85,255,0.65)]"
                    >
                      Register
                    </Link>
                  </motion.div>

                </div>
              )}
            </>
          )}

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            onClick={() =>
              setIsMobileMenuOpen((prev) => !prev)
            }
            aria-label={
              isMobileMenuOpen ? "Close Menu" : "Open Menu"
            }
            aria-expanded={isMobileMenuOpen}
            className="btn btn-ghost btn-circle text-gray-200 hover:bg-white/10 lg:hidden"
          >
            {isMobileMenuOpen ? (
              <FaTimes size={20} />
            ) : (
              <FaBars size={20} />
            )}
          </button>

        </div>
      </div>

      {/* MOBILE NAVIGATION */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              duration: 0.25,
              ease: "easeInOut",
            }}
            className="overflow-hidden border-t border-white/10 bg-[#070913]/95 backdrop-blur-xl lg:hidden"
          >
            <div className="space-y-3 px-5 py-5">

              {/* Public links */}
              <ul className="flex flex-col gap-2">
                {publicNavItems.map((item, idx) => (
                  <motion.li
                    key={item.path}
                    initial={{ x: -15, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    {renderNavLink(item, true)}
                  </motion.li>
                ))}

                {/* Dashboard - Only for logged-in users */}
                {!loading && user && (
                  <li>
                    <NavLink
                      to="/dashboard"
                      onClick={closeMobileMenu}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                          isActive
                            ? "border-l-2 border-[#0055FF] bg-[#0055FF]/15 font-semibold text-white"
                            : "text-gray-300 hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      <FaTachometerAlt />
                      Dashboard
                    </NavLink>
                  </li>
                )}
              </ul>

              <div className="border-t border-white/10 pt-4">

                {!loading && (
                  user ? (
                    // MOBILE LOGOUT
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0055FF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0044CC] disabled:opacity-60"
                    >
                      <FaSignOutAlt />
                      {isLoggingOut ? "Logging out..." : "Logout"}
                    </button>
                  ) : (
                    // MOBILE LOGIN + REGISTER
                    <div className="grid grid-cols-2 gap-3">

                      <Link
                        to="/login"
                        onClick={closeMobileMenu}
                        className="rounded-full border border-white/20 px-5 py-3 text-center text-sm font-medium text-white transition hover:bg-white/10"
                      >
                        Login
                      </Link>

                      <Link
                        to="/register"
                        onClick={closeMobileMenu}
                        className="rounded-full bg-[#0055FF] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#0044CC]"
                      >
                        Register
                      </Link>

                    </div>
                  )
                )}

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Navbar;
