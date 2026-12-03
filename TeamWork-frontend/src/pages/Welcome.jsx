import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { getButtonClasses } from "../utils/uiClasses";

const FEATURE_HIGHLIGHTS = [
  {
    icon: Users,
    title: "Teams",
    description:
      "Organize people and work in one place with clear workspaces, member roles, and invitations.",
    iconBg: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: FolderKanban,
    title: "Projects",
    description:
      "Keep projects structured and track progress with clear ownership, statuses, and due dates.",
    iconBg: "bg-sky-50 text-sky-600",
  },
  {
    icon: CheckSquare,
    title: "Tasks",
    description:
      "Assign, prioritize, and track work from backlog to completion alongside team comments.",
    iconBg: "bg-emerald-50 text-emerald-600",
  },
];

const PREVIEW_NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Projects", icon: FolderKanban },
  { label: "Tasks", icon: CheckSquare },
  { label: "Team", icon: Users },
  { label: "Notifications", icon: Bell, badge: "2" },
  { label: "Activity", icon: Activity },
];

const PREVIEW_STATS = [
  {
    title: "Total Projects",
    value: "6",
    subtitle: "Across your teams",
    icon: FolderKanban,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
  {
    title: "Active Projects",
    value: "4",
    subtitle: "Currently in progress",
    icon: PlayCircle,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    title: "Total Tasks",
    value: "24",
    subtitle: "Active work items",
    icon: CheckSquare,
    color: "text-sky-600",
    bg: "bg-sky-50",
  },
  {
    title: "Completed Tasks",
    value: "18",
    subtitle: "75% completion rate",
    icon: CheckCircle2,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
  {
    title: "Overdue Tasks",
    value: "2",
    subtitle: "Needs attention",
    icon: Clock,
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  {
    title: "My Tasks",
    value: "7",
    subtitle: "Assigned to you",
    icon: UserCheck,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
];

const PREVIEW_PROJECTS = [
  {
    name: "Customer Portal v2",
    status: "Active",
    statusClass: "bg-indigo-50 text-indigo-700",
    ownerInitials: "RG",
    ownerBg: "bg-indigo-600",
    ownerName: "Rahel Gedefaw",
    dueDate: "Jun 18",
    progress: 75,
    barClass: "bg-indigo-600",
  },
  {
    name: "Q2 Onboarding Flow",
    status: "Completed",
    statusClass: "bg-emerald-50 text-emerald-700",
    ownerInitials: "TL",
    ownerBg: "bg-emerald-600",
    ownerName: "Taylor L.",
    dueDate: "Jun 04",
    progress: 100,
    barClass: "bg-emerald-500",
  },
];

const PREVIEW_ACTIVITIES = [
  {
    initials: "TL",
    avatarBg: "bg-indigo-600",
    actor: "Taylor L.",
    action: "completed Website Launch",
    time: "12m ago",
  },
  {
    initials: "RG",
    avatarBg: "bg-sky-600",
    actor: "Rahel Gedefaw",
    action: "updated Portal API task",
    time: "1h ago",
  },
  {
    initials: "SR",
    avatarBg: "bg-emerald-600",
    actor: "Sam R.",
    action: "joined Product Team",
    time: "3h ago",
  },
];

const Welcome = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 overflow-x-hidden">
      {/* Navbar */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-xs">
        <nav
          aria-label="Primary"
          className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8"
        >
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-[#1E1B4B] text-white text-sm sm:text-base font-bold shadow-xs">
              TF
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              TeamFlow
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Log In
            </Link>

            <Link
              to="/register"
              className={getButtonClasses({
                variant: "primary",
                size: "md",
                className: "px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm",
              })}
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy & CTAs */}
            <div className="min-w-0 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                TEAM PROJECT MANAGEMENT
              </p>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Bring your team&apos;s work together.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                TeamFlow helps teams organize projects, manage tasks, and collaborate in one focused workspace without the clutter.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/register"
                  className={getButtonClasses({
                    variant: "primary",
                    size: "lg",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/login"
                  className={getButtonClasses({
                    variant: "secondary",
                    size: "lg",
                    className: "w-full sm:w-auto",
                  })}
                >
                  Log In
                </Link>
              </div>
            </div>

            {/* Right Product Preview */}
            <div className="min-w-0 lg:col-span-7" aria-hidden="true">
              <DashboardPreview />
            </div>
          </div>
        </section>

        {/* Three Feature Highlights */}
        <section className="border-t border-slate-200/80 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {FEATURE_HIGHLIGHTS.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-[#F8FAFC]/60 p-6 shadow-xs"
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${feature.iconBg}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </div>

                    <h2 className="mt-4 text-base font-semibold text-slate-900">
                      {feature.title}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E1B4B] text-xs font-bold text-white">
              TF
            </div>
            <span className="text-sm font-semibold text-slate-900">
              TeamFlow
            </span>
            <span className="hidden text-slate-300 sm:inline">&bull;</span>
            <p className="text-xs text-slate-500">
              Simple project management for focused teams.
            </p>
          </div>

          <p className="text-xs text-slate-500">
            &copy; 2026 TeamFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

const DashboardPreview = () => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden select-none">
      {/* Authenticated Top Navbar */}
      <div className="flex h-11 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-4">
        <div className="flex items-center gap-2">
          <Menu className="h-3.5 w-3.5 text-slate-500 sm:hidden" />
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-[10px] font-bold text-white shadow-xs">
            TF
          </div>
          <span className="text-xs font-bold tracking-tight text-slate-900">
            TeamFlow
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative rounded-md p-1 text-slate-600">
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute top-0 right-0 flex h-3 min-w-3 items-center justify-center rounded-full bg-indigo-600 px-0.5 text-[7px] font-bold leading-none text-white ring-1 ring-white">
              2
            </span>
          </div>

          <div className="hidden h-4 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-1.5 rounded-lg px-1 py-0.5">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-semibold text-white">
              RG
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-[10px] font-semibold leading-tight text-slate-900">
                Rahel Gedefaw
              </p>
            </div>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </div>
        </div>
      </div>

      {/* App Container: Deep Navy Sidebar + Light Dashboard Content */}
      <div className="flex min-w-0">
        {/* Deep Navy Persistent Sidebar */}
        <aside className="hidden sm:flex w-[132px] shrink-0 flex-col justify-between border-r border-indigo-950/60 bg-[#1E1B4B] text-slate-100">
          <div className="p-2 pt-3 space-y-1">
            <p className="px-2 pb-1 text-[8px] font-semibold uppercase tracking-wider text-indigo-300/80">
              Workspace
            </p>

            {PREVIEW_NAV_ITEMS.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`flex items-center justify-between rounded-md px-2 py-1.5 text-[10px] ${
                    item.active
                      ? "bg-indigo-600 font-semibold text-white shadow-xs ring-1 ring-indigo-400/30"
                      : "font-medium text-indigo-100/80"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon
                      className={`h-3 w-3 shrink-0 ${
                        item.active ? "text-white" : "text-indigo-300/80"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className="ml-1 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-500/80 px-1 text-[8px] font-semibold leading-none text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-white/10 p-2 space-y-1">
            <div className="flex items-center gap-2 rounded-md p-1">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-[8px] font-semibold text-white ring-1 ring-white/15">
                RG
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[9px] font-medium text-white">
                  Rahel Gedefaw
                </p>
                <p className="truncate text-[8px] text-indigo-200/80">
                  View profile
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-md px-2 py-1 text-[9px] font-medium text-indigo-200/85">
              <LogOut className="h-3 w-3 shrink-0 text-indigo-300/80" />
              <span>Sign out</span>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1 bg-[#F8FAFC] p-3 sm:p-4 space-y-3">
          {/* Page Header */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold tracking-tight text-slate-900">
                TeamFlow Dashboard
              </p>
              <p className="mt-0.5 text-[9px] sm:text-[10px] text-slate-600 leading-snug">
                Overview of your projects, tasks, teams, and recent activity.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[9px] font-semibold text-slate-700 shadow-2xs">
                <FolderKanban className="h-2.5 w-2.5 text-slate-500" />
                <span>All Projects</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[9px] font-semibold text-white shadow-2xs">
                <Plus className="h-2.5 w-2.5" />
                <span>Create Task</span>
              </span>
            </div>
          </div>

          {/* 6 KPI Summary Cards (3 columns x 2 rows on tablet/desktop) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PREVIEW_STATS.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-[8px] font-semibold uppercase tracking-wider text-slate-600">
                      {card.title}
                    </p>
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${card.bg}`}
                    >
                      <Icon className={`h-3 w-3 ${card.color}`} />
                    </div>
                  </div>

                  <p className="mt-1 text-sm sm:text-base font-extrabold leading-tight text-slate-900">
                    {card.value}
                  </p>
                  <p className="mt-0.5 truncate text-[8px] text-slate-600">
                    {card.subtitle}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Lower Two-Column Layout: Project Overview (Left) + Recent Activity (Right) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            {/* Project Overview */}
            <div className="sm:col-span-7 rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-900">
                    Project Overview
                  </p>
                  <p className="truncate text-[8px] text-slate-600">
                    Latest projects and their task progress
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[9px] font-semibold text-indigo-600">
                  <span>View all</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {PREVIEW_PROJECTS.map((project) => (
                  <div key={project.name} className="p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-[10px] font-semibold text-slate-900">
                          {project.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${project.statusClass}`}
                        >
                          {project.status}
                        </span>
                      </div>
                      <span className="shrink-0 text-[9px] font-semibold text-slate-900">
                        {project.progress}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${project.barClass}`}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[8px] text-slate-500">
                      <div className="flex items-center gap-1 text-slate-700">
                        <span
                          className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[6px] font-bold text-white ${project.ownerBg}`}
                        >
                          {project.ownerInitials}
                        </span>
                        <span className="font-medium">{project.ownerName}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Calendar className="h-2.5 w-2.5 text-slate-400" />
                        <span>Due {project.dueDate}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="sm:col-span-5 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="text-[11px] font-semibold text-slate-900">
                  Recent Activity
                </p>
                <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-indigo-600">
                  <span>Full Log</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </div>

              <div className="relative mt-2.5">
                <div className="absolute left-2 top-1.5 bottom-1.5 w-0.5 bg-slate-100" />

                <div className="space-y-2.5">
                  {PREVIEW_ACTIVITIES.map((item) => (
                    <div
                      key={`${item.actor}-${item.time}`}
                      className="relative flex items-start gap-2"
                    >
                      <span
                        className={`relative z-10 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[7px] font-bold text-white ${item.avatarBg}`}
                      >
                        {item.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[9px] leading-snug text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {item.actor}
                          </span>{" "}
                          {item.action}
                        </p>
                        <p className="text-[8px] text-slate-500">
                          {item.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Welcome;
