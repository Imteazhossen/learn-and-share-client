
import React from 'react';
import { motion } from 'framer-motion';
import {
    AlertTriangle,
    Home,
    ArrowLeft,
    Search,
    Compass
} from 'lucide-react';
import { Link, useNavigate, useRouteError } from 'react-router';

const ErrorPage = () => {
    const navigate = useNavigate();
    const routeError = useRouteError();

    // Check whether the requested page actually exists.
    const isNotFound = routeError?.status === 404;

    // Get an appropriate error message.
    const errorMessage = isNotFound
        ? "The page you're looking for doesn't exist."
        : "Oops! Something unexpected happened.";

    return (
        <div className="min-h-screen bg-base-100 flex items-center justify-center px-5 py-12">

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="max-w-2xl w-full text-center"
            >

                {/* Error Icon */}
                <motion.div
                    initial={{ scale: 0.7, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="flex justify-center mb-6"
                >
                    <div className="w-24 h-24 rounded-3xl bg-blue-50 flex items-center justify-center">
                        {isNotFound ? (
                            <Compass
                                size={52}
                                className="text-primary"
                                strokeWidth={1.5}
                            />
                        ) : (
                            <AlertTriangle
                                size={52}
                                className="text-orange-500"
                                strokeWidth={1.5}
                            />
                        )}
                    </div>
                </motion.div>

                {/* Error Code */}
                <h1 className="text-8xl md:text-9xl font-extrabold text-primary tracking-tight">
                    {routeError?.status || '500'}
                </h1>

                {/* Error Heading */}
                <h2 className="text-2xl md:text-3xl font-bold text-base-content mt-4">
                    {isNotFound ? 'Page Not Found!' : 'Something Went Wrong!'}
                </h2>

                {/* Error Description */}
                <p className="text-base-content/60 max-w-md mx-auto mt-4 leading-relaxed">
                    {errorMessage}
                    {isNotFound
                        ? ' The page may have been moved, deleted, or the URL might be incorrect.'
                        : ' Please try again or return to the homepage.'}
                </p>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-9">

                    <Link
                        to="/"
                        className="btn btn-primary rounded-xl px-7 w-full sm:w-auto"
                    >
                        <Home size={18} />
                        Back to Home
                    </Link>

                    <button
                        onClick={() => navigate(-1)}
                        className="btn btn-outline rounded-xl px-7 w-full sm:w-auto"
                    >
                        <ArrowLeft size={18} />
                        Go Back
                    </button>

                </div>

                {/* Additional Help */}
                <div className="mt-12 pt-6 border-t border-base-300">

                    <p className="text-sm text-base-content/50">
                        Need help finding something?
                        <Link
                            to="/exploreSkills"
                            className="text-primary font-semibold hover:underline ml-1"
                        >
                            <Search size={14} className="inline mr-1" />
                            Explore Skills
                        </Link>
                    </p>

                </div>

                {/* Branding */}
                <p className="mt-8 text-sm font-semibold text-base-content/40 tracking-wide">
                    SkillSwap — Share Skills. Learn Together.
                </p>

            </motion.div>

        </div>
    );
};

export default ErrorPage;
