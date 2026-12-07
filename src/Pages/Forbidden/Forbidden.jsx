
import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Home, LayoutDashboard, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

const Forbidden = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-base-100 flex items-center justify-center px-5 py-12">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="max-w-2xl w-full text-center"
            >
                {/* Forbidden Icon */}
                <motion.div
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="flex justify-center mb-6"
                >
                    <div className="w-24 h-24 rounded-3xl bg-red-50 flex items-center justify-center">
                        <ShieldAlert
                            size={52}
                            className="text-red-500"
                            strokeWidth={1.5}
                        />
                    </div>
                </motion.div>

                {/* Error Code */}
                <h1 className="text-8xl md:text-9xl font-extrabold text-primary tracking-tight">
                    403
                </h1>

                {/* Heading */}
                <h2 className="text-2xl md:text-3xl font-bold text-base-content mt-4">
                    Access Forbidden!
                </h2>

                {/* Description */}
                <p className="text-base-content/60 max-w-md mx-auto mt-4 leading-relaxed">
                    Oops! You don't have permission to access this page.
                    It looks like you've reached a restricted area.
                    Please make sure you have the necessary access rights.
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
                        Think this is a mistake?
                        <Link
                            to="/contact"
                            className="text-primary font-semibold hover:underline ml-1"
                        >
                            Contact Support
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

export default Forbidden;
