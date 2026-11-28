import { Link } from "react-router-dom";
import {
    ArrowRight,
    CheckSquare,
    Users,
    FolderKanban,
    Zap,
    ShieldCheck,
    BarChart3,
    Sparkles,
} from "lucide-react";

const Welcome = () => {
    return (
        <div className="min-h-screen bg-slate-950 text-white overflow-hidden">

            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
                <div className="absolute top-1/2 -left-40 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-1/3 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl" />
            </div>

            {/* Navbar */}
            <header className="relative z-10 px-6 sm:px-10 lg:px-16 py-6">
                <nav className="max-w-7xl mx-auto flex items-center justify-between">

                    <Link
                        to="/"
                        className="flex items-center gap-2.5"
                    >
                        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600">
                            <CheckSquare className="w-5 h-5 text-white" />
                        </div>

                        <span className="text-xl font-bold tracking-tight">
                            TeamFlow
                        </span>
                    </Link>

                    <div className="flex items-center gap-3">
                        <Link
                            to="/login"
                            className="px-4 py-2 text-sm font-semibold text-slate-300
                         hover:text-white transition"
                        >
                            Login
                        </Link>

                        <Link
                            to="/register"
                            className="px-4 py-2 rounded-lg bg-white text-slate-900
                         text-sm font-semibold hover:bg-slate-100 transition"
                        >
                            Get started
                        </Link>
                    </div>

                </nav>
            </header>

            {/* Hero */}
            <main className="relative z-10">

                <section className="px-6 sm:px-10 lg:px-16 pt-16 sm:pt-24 pb-20">

                    <div className="max-w-5xl mx-auto text-center">

                        {/* Small badge */}
                        <div
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full
                         border border-indigo-400/20 bg-indigo-500/10
                         text-indigo-300 text-xs font-semibold"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Simple teamwork. Better results.</span>
                        </div>

                        {/* Heading */}
                        <h1
                            className="mt-7 text-5xl sm:text-6xl lg:text-7xl
                         font-extrabold tracking-tight leading-[1.05]"
                        >
                            Your team's work,
                            <span className="block text-indigo-400">
                                all in one flow.
                            </span>
                        </h1>

                        {/* Description */}
                        <p
                            className="mt-6 max-w-2xl mx-auto text-base sm:text-lg
                         leading-relaxed text-slate-400"
                        >
                            TeamFlow helps teams organize projects, manage tasks,
                            collaborate with members, and keep everything moving
                            in the right direction.
                        </p>

                        {/* CTA */}
                        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">

                            <Link
                                to="/register"
                                className="group inline-flex items-center justify-center gap-2
                           px-6 py-3 rounded-xl bg-indigo-600
                           text-sm font-bold text-white
                           shadow-lg shadow-indigo-600/20
                           hover:bg-indigo-500 hover:-translate-y-0.5
                           transition-all"
                            >
                                Start building with your team

                                <ArrowRight
                                    className="w-4 h-4 transition-transform
                             group-hover:translate-x-1"
                                />
                            </Link>

                            <Link
                                to="/login"
                                className="px-6 py-3 rounded-xl
                           border border-slate-700 bg-slate-900/70
                           text-sm font-semibold text-slate-300
                           hover:bg-slate-800 hover:text-white
                           transition"
                            >
                                I already have an account
                            </Link>

                        </div>

                    </div>

                </section>

                {/* Feature cards */}
                <section className="px-6 sm:px-10 lg:px-16 pb-24">

                    <div className="max-w-6xl mx-auto">

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                            <Feature
                                icon={FolderKanban}
                                title="Organize projects"
                                text="Keep projects structured with clear ownership, status, and deadlines."
                            />

                            <Feature
                                icon={CheckSquare}
                                title="Manage tasks"
                                text="Create, assign, prioritize, and track work from one place."
                            />

                            <Feature
                                icon={Users}
                                title="Work together"
                                text="Manage team members, roles, comments, activity, and collaboration."
                            />

                        </div>

                    </div>

                </section>

                {/* Bottom value section */}
                <section className="border-t border-slate-800/80 bg-slate-900/50">

                    <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16 py-16">

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">

                            <ValueItem
                                icon={Zap}
                                title="Stay focused"
                                text="Know what needs attention without digging through scattered tools."
                            />

                            <ValueItem
                                icon={ShieldCheck}
                                title="Clear responsibility"
                                text="Teams and roles make ownership and permissions easy to understand."
                            />

                            <ValueItem
                                icon={BarChart3}
                                title="See progress"
                                text="Use dashboards and activity to understand how work is moving."
                            />

                        </div>

                    </div>

                </section>

            </main>

            {/* Footer */}
            <footer className="relative z-10 border-t border-slate-800 px-6 py-6">

                <div
                    className="max-w-7xl mx-auto flex flex-col sm:flex-row
                     items-center justify-between gap-3"
                >
                    <p className="text-xs text-slate-500">
                        © 2026 TeamFlow
                    </p>

                    <p className="text-xs text-slate-600">
                        Built for better teamwork.
                    </p>
                </div>

            </footer>

        </div>
    );
};

const Feature = ({ icon: Icon, title, text }) => {
    return (
        <div
            className="group rounded-2xl border border-slate-800
                 bg-slate-900/70 backdrop-blur-sm p-6
                 hover:border-slate-700 hover:bg-slate-900
                 transition-all"
        >
            <div
                className="flex items-center justify-center w-11 h-11
                   rounded-xl bg-indigo-500/10
                   border border-indigo-500/10"
            >
                <Icon className="w-5 h-5 text-indigo-400" />
            </div>

            <h2 className="mt-5 text-base font-bold text-white">
                {title}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {text}
            </p>
        </div>
    );
};

const ValueItem = ({ icon: Icon, title, text }) => {
    return (
        <div className="flex gap-4">

            <div
                className="shrink-0 flex items-center justify-center
                   w-10 h-10 rounded-xl bg-slate-800"
            >
                <Icon className="w-4 h-4 text-indigo-400" />
            </div>

            <div>
                <h3 className="text-sm font-bold text-slate-200">
                    {title}
                </h3>

                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                    {text}
                </p>
            </div>

        </div>
    );
};

export default Welcome;