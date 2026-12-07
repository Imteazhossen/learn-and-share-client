
// src/Routes/router.jsx
// =====================================================================
//  LEARN&SHARE (SkillSwap) — ALL PAGE ROUTES
// =====================================================================
//  Think of this file as the MAP of the website:
//
//  1) PUBLIC AREA    -> Anyone can visit.
//  2) DASHBOARD AREA -> Only logged-in users.
//       - Student pages -> Logged-in students.
//       - Admin pages   -> Admin only.
//
//  ERROR HANDLING:
//  - Forbidden (403) -> User doesn't have permission.
//  - ErrorPage       -> Page doesn't exist or unexpected route error.
// =====================================================================

import { createBrowserRouter } from "react-router";

// ---------- Layouts & route guards ----------
import RootLayout from "../Layouts/RootLayout";
import DashboardLayout from "../Layouts/DashboardLayout";
import PrivateRoute from "../Routes/PrivetRoute";
import AdminRoute from "../Routes/AdminRoute";

// ---------- Error pages ----------
import Forbidden from "../Pages/Forbidden/Forbidden";
import ErrorPage from "../Pages/ErrorPage/ErrorPage";

// ---------- Public pages ----------
import Home from "../Pages/Home/Home";
import ExploreSkills from "../Pages/ExploreSkills/ExploreSkills";
import Login from "../Pages/Login/Login";
import Register from "../Pages/Register/Register";
import PrivacyPolicy from "../Pages/PrivacyPolicy/PrivacyPolicy";
import TermsAndConditions from "../Pages/TermsAndConditions/TermsAndConditions";
import ContactUs from "../Pages/ContactUs/ContactUs";

// ---------- Dashboard: shared pages ----------
import DashboardHome from "../Pages/DashboardHome/DashboardHome";
import MyProfile from "../Pages/DashBoard/MyProfile/MyProfile";
import Notifications from "../Pages/DashBoard/Notifications/Notifications";

// ---------- Dashboard: student (user) pages ----------
import UserOverview from "../Pages/DashBoard/User/UserOverview";
import MySkills from "../Pages/DashBoard/User/MySkills";
import MySessions from "../Pages/DashBoard/User/MySessions";
import MyAvailability from "../Pages/DashBoard/User/MyAvailability";
import Wallet from "../Pages/DashBoard/User/Wallet";
import MyReviews from "../Pages/DashBoard/User/MyReviews";
import SessionRequest from "../Pages/DashBoard/User/SessionRequest";

// ---------- Dashboard: admin pages ----------
import AdminOverview from "../Pages/DashBoard/Admin/AdminOverview";
import ManageUsers from "../Pages/DashBoard/Admin/ManageUsers";
import CreditRequests from "../Pages/DashBoard/Admin/CreditRequests";
import ManageSessions from "../Pages/DashBoard/Admin/ManageSessions";


export const router = createBrowserRouter([

    // =================================================================
    //  1) PUBLIC AREA
    //     RootLayout = Navbar + Footer
    // =================================================================

    {
        path: "/",
        Component: RootLayout,

        // If an unexpected error occurs or a route is not found,
        // React Router displays the ErrorPage component.
        errorElement: <ErrorPage />,

        children: [

            { index: true, Component: Home },

            { path: "exploreSkills", Component: ExploreSkills },

            { path: "login", Component: Login },

            { path: "register", Component: Register },

            { path: "privacyPolicy", Component: PrivacyPolicy },

            { path: "termsAndConditions", Component: TermsAndConditions },

            { path: "contactUs", Component: ContactUs },

        ],
    },


    // =================================================================
    //  2) DASHBOARD AREA
    //     PrivateRoute = Only authenticated users can enter.
    // =================================================================

    {
        path: "/dashboard",

        element: (
            <PrivateRoute>
                <DashboardLayout />
            </PrivateRoute>
        ),

        children: [

            // ---------- Dashboard Home ----------
            { index: true, element: <DashboardHome /> },


            // ---------- Forbidden Page (403) ----------
            // Displayed when a user tries to access a restricted page.
            { path: "forbidden", element: <Forbidden /> },


            // ---------- Shared by user AND admin ----------

            { path: "myProfile", element: <MyProfile /> },

            { path: "notifications", element: <Notifications /> },


            // ---------- STUDENT pages ----------

            { path: "userOverview", element: <UserOverview /> },

            { path: "mySkills", element: <MySkills /> },

            { path: "mySessions", element: <MySessions /> },

            { path: "myAvailability", element: <MyAvailability /> },

            { path: "wallet", element: <Wallet /> },

            { path: "myReviews", element: <MyReviews /> },

            { path: "sessionRequest", element: <SessionRequest /> },


            // ---------- ADMIN pages ----------
            // AdminRoute = Only admin users can access these pages.

            {
                path: "adminOverview",
                element: (
                    <AdminRoute>
                        <AdminOverview />
                    </AdminRoute>
                ),
            },

            {
                path: "manageUsers",
                element: (
                    <AdminRoute>
                        <ManageUsers />
                    </AdminRoute>
                ),
            },

            {
                path: "creditRequests",
                element: (
                    <AdminRoute>
                        <CreditRequests />
                    </AdminRoute>
                ),
            },

            {
                path: "manageSessions",
                element: (
                    <AdminRoute>
                        <ManageSessions />
                    </AdminRoute>
                ),
            },

        ],
    },

]);
