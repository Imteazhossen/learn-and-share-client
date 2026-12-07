
import React from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  FaSearch,
  FaLightbulb,
  FaUsers,
  FaArrowRight,
  FaGraduationCap,
  FaShareAlt,
  FaHandshake,
} from "react-icons/fa";
import useAuth from "../../Hooks/useAuth";

const features = [
  {
    title: "Discover New Skills",
    description:
      "Explore different skills and find students who can teach you something new.",
    icon: <FaSearch />,
    bg: "bg-blue-100",
    color: "text-blue-600",
    link: "/exploreSkills",
    buttonText: "Explore Skills",
  },
  {
    title: "Share Your Knowledge",
    description:
      "Share your expertise with others and help fellow students grow.",
    icon: <FaShareAlt />,
    bg: "bg-purple-100",
    color: "text-purple-600",
    link: "/dashboard/mySkills",
    buttonText: "Manage My Skills",
  },
  {
    title: "Learn Together",
    description:
      "Manage your learning sessions and connect with other students.",
    icon: <FaUsers />,
    bg: "bg-green-100",
    color: "text-green-600",
    link: "/dashboard/mySessions",
    buttonText: "View My Sessions",
  },
];

const DashboardHome = () => {
  const { user } = useAuth() ?? {};

  const displayName =
    user?.displayName ||
    user?.name ||
    user?.email?.split("@")[0] ||
    "Learner";

  return (
    <div className="min-h-screen bg-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-10">

        {/* Welcome Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-purple-50 p-7 shadow-sm sm:p-10"
        >
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
              <FaGraduationCap />
              SkillSwap Dashboard
            </span>

            <h1 className="mt-5 text-3xl font-bold leading-tight text-gray-800 sm:text-4xl lg:text-5xl">
              Welcome back, {displayName}!
            </h1>

            <p className="mt-4 max-w-xl text-base leading-7 text-gray-600 sm:text-lg">
              Every skill you share creates an opportunity to learn.
              Explore new possibilities, connect with others, and grow
              together with SkillSwap.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/exploreSkills"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-md transition hover:bg-blue-700"
              >
                Explore Skills
                <FaArrowRight />
              </Link>

              <Link
                to="/dashboard/myProfile"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 font-semibold text-gray-700 transition hover:border-blue-300 hover:text-blue-600"
              >
                My Profile
              </Link>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-blue-100/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 right-40 h-48 w-48 rounded-full bg-purple-100/70 blur-3xl" />

          <div className="absolute bottom-8 right-10 hidden text-8xl text-blue-100 lg:block">
            <FaGraduationCap />
          </div>
        </motion.section>

        {/* Feature Cards */}
        <section>
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              What would you like to do?
            </h2>
            <p className="mt-2 text-gray-500">
              Choose an option and continue your SkillSwap journey.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.12 }}
                whileHover={{ y: -5 }}
                className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg"
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${feature.bg} ${feature.color}`}
                >
                  {feature.icon}
                </div>

                <h3 className="mt-5 text-xl font-bold text-gray-800">
                  {feature.title}
                </h3>

                <p className="mt-3 flex-grow leading-7 text-gray-500">
                  {feature.description}
                </p>

               
              </motion.div>
            ))}
          </div>
        </section>

        {/* Bottom Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl border border-purple-100 bg-gradient-to-r from-purple-50 via-blue-50 to-green-50 p-7 text-center sm:p-10"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl text-purple-600 shadow-sm">
            <FaHandshake />
          </div>

          <h2 className="mt-5 text-2xl font-bold text-gray-800 sm:text-3xl">
            Learn, Share, and Grow Together
          </h2>

          <p className="mx-auto mt-3 max-w-2xl leading-7 text-gray-600">
            SkillSwap brings students together to exchange knowledge,
            develop new abilities, and build meaningful learning connections.
          </p>

          <Link
            to="/exploreSkills"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            Start Exploring
            <FaArrowRight />
          </Link>
        </motion.section>

        <p className="pb-4 text-center text-sm text-gray-400">
          Share your skills. Inspire others. Grow together.
        </p>
      </div>
    </div>
  );
};

export default DashboardHome;
