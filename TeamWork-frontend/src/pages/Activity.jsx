import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity as ActivityIcon,
  CheckCircle2,
  FolderKanban,
  UserPlus,
  MessageSquare,
  FilePlus2,
  Filter,
  Users,
} from "lucide-react";
import apiClient from "../api/client";

import PageHeader from "../components/ui/PageHeader";
import PageLoader from "../components/ui/PageLoader";
import Avatar from "../components/ui/Avatar";
import EmptyState from "../components/ui/EmptyState";

const Activity = () => {
  const [activitiesList, setActivitiesList] = useState([]);
  const [filterType, setFilterType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadActivities = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const res = await apiClient.get("/activities?limit=50");
        const payload =
          res.data?.activities?.activities ??
          res.data?.activities ??
          res.data ??
          [];

        if (isMounted) {
          setActivitiesList(Array.isArray(payload) ? payload : []);
        }
      } catch (err) {
        if (isMounted) {
          // If 403 (user has no teams), treat gracefully as empty activity
          if (err.status !== 403 && err.status !== 404) {
            setErrorMessage(err.message || "Failed to load activity.");
          }
          setActivitiesList([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadActivities();
    return () => {
      isMounted = false;
    };
  }, []);

  /*
   * --------------------------------------------------
   * Apply activity-type filter
   * --------------------------------------------------
   */
  const filteredActivities = useMemo(() => {
    if (filterType === "ALL") return activitiesList;

    return activitiesList.filter((act) => {
      if (filterType === "TASK_CREATED") return act.action === "TASK_CREATED";
      if (filterType === "TASK_UPDATED") {
        return (
          act.action === "TASK_UPDATED" ||
          act.action === "TASK_ASSIGNED" ||
          act.action === "TASK_ARCHIVED"
        );
      }
      if (filterType === "COMMENT_CREATED") return act.action === "COMMENT_CREATED";
      if (filterType === "PROJECT_UPDATED") {
        return (
          act.action === "PROJECT_CREATED" ||
          act.action === "PROJECT_UPDATED" ||
          act.action === "PROJECT_ARCHIVED"
        );
      }
      if (filterType === "MEMBER_JOINED") {
        return (
          act.action === "MEMBER_JOINED" ||
          act.action === "MEMBER_ROLE_UPDATED" ||
          act.action === "MEMBER_REMOVED" ||
          act.action === "TEAM_CREATED"
        );
      }
      return act.action === filterType;
    });
  }, [activitiesList, filterType]);

  /*
   * --------------------------------------------------
   * Group activities by team
   * --------------------------------------------------
   */
  const activitiesByTeam = useMemo(() => {
    const map = {};

    filteredActivities.forEach((activity) => {
      const teamId =
        activity.team?._id || activity.team?.id || activity.team || "team-workspace";
      const teamName =
        (typeof activity.team === "object" && activity.team?.name) ||
        "Workspace Team";

      if (!map[teamId]) {
        map[teamId] = {
          team: { id: teamId, name: teamName },
          activities: [],
        };
      }
      map[teamId].activities.push(activity);
    });

    return Object.values(map);
  }, [filteredActivities]);

  /*
   * --------------------------------------------------
   * Activity icons
   * --------------------------------------------------
   */
  const getActivityIcon = (action) => {
    switch (action) {
      case "TASK_CREATED":
        return <FilePlus2 className="w-4 h-4 text-indigo-600" />;
      case "TASK_UPDATED":
      case "TASK_ASSIGNED":
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case "COMMENT_CREATED":
        return <MessageSquare className="w-4 h-4 text-blue-600" />;
      case "PROJECT_CREATED":
      case "PROJECT_UPDATED":
      case "PROJECT_ARCHIVED":
        return <FolderKanban className="w-4 h-4 text-purple-600" />;
      case "MEMBER_JOINED":
      case "TEAM_CREATED":
      case "MEMBER_ROLE_UPDATED":
        return <UserPlus className="w-4 h-4 text-purple-600" />;
      default:
        return <ActivityIcon className="w-4 h-4 text-gray-500" />;
    }
  };

  /*
   * --------------------------------------------------
   * Format activity date
   * --------------------------------------------------
   */
  const formatDate = (date) => {
    if (!date) return "";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "";

    return parsed.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  /*
   * --------------------------------------------------
   * Activity description generator
   * --------------------------------------------------
   */
  const formatActivityDescription = (activity) => {
    const actorName = activity.actor?.name || "A team member";

    switch (activity.action) {
      case "TASK_CREATED":
        return `${actorName} created a new task`;
      case "TASK_ASSIGNED":
        return `${actorName} assigned a task`;
      case "TASK_UPDATED":
        return `${actorName} updated a task`;
      case "TASK_ARCHIVED":
        return `${actorName} archived a task`;
      case "PROJECT_CREATED":
        return `${actorName} created a new project`;
      case "PROJECT_UPDATED":
        return `${actorName} updated project details`;
      case "PROJECT_ARCHIVED":
        return `${actorName} archived a project`;
      case "TEAM_CREATED":
        return `${actorName} created the team`;
      case "MEMBER_JOINED":
        return `${actorName} joined the team`;
      case "MEMBER_ROLE_UPDATED":
        return `${actorName} updated a member's role`;
      case "MEMBER_REMOVED":
        return `${actorName} removed a member from the team`;
      case "COMMENT_CREATED":
        return `${actorName} added a comment on a task`;
      default:
        return `${actorName} performed an action (${activity.action?.toLowerCase() || ""})`;
    }
  };

  /*
   * --------------------------------------------------
   * Activity filters
   * --------------------------------------------------
   */
  const activityFilters = [
    { key: "ALL", label: "All Activities" },
    { key: "TASK_CREATED", label: "Task Created" },
    { key: "TASK_UPDATED", label: "Task Updates" },
    { key: "COMMENT_CREATED", label: "Comments" },
    { key: "PROJECT_UPDATED", label: "Project Updates" },
    { key: "MEMBER_JOINED", label: "Team Membership" },
  ];

  if (loading) {
    return (
      <PageLoader message="Loading workspace activity..." />
      
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <PageHeader
        title="Recent Team Activity"
        description="Activity across teams you are currently a member of."
      />

      {/* Error */}
      {errorMessage && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm font-medium text-rose-800 shadow-xs">
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-gray-200">
        <div className="flex items-center gap-1.5 text-xs text-gray-500 mr-2 shrink-0">
          <Filter className="w-3.5 h-3.5" />
          <span>Filter:</span>
        </div>

        {activityFilters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilterType(item.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              filterType === item.key
                ? "bg-indigo-50 text-indigo-700"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* No activity */}
      {activitiesByTeam.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activity recorded"
          description="There are no activities from your teams matching this filter."
        />
      ) : (
        <div className="space-y-10">
          {/* Each team */}
          {activitiesByTeam.map(({ team, activities }) => (
            <section key={team.id} className="space-y-4">
              {/* Team heading */}
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-50">
                  <Users className="w-4 h-4 text-indigo-600" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    {team.name}
                  </h2>
                  <p className="text-[11px] text-gray-400">
                    {activities.length}{" "}
                    {activities.length === 1 ? "activity" : "activities"}
                  </p>
                </div>
              </div>

              {/* Team activity timeline */}
              <div className="relative pl-6 sm:pl-8">
                {/* Timeline line */}
                <div className="absolute left-3 sm:left-4 top-3 bottom-3 w-0.5 bg-gray-200" />

                <div className="space-y-5">
                  {activities.map((activity) => {
                    const actId = activity._id || activity.id;
                    const actor = activity.actor;

                    return (
                      <div
                        key={actId}
                        className="relative flex items-start gap-4"
                      >
                        {/* Timeline node */}
                        <div className="absolute -left-6 sm:-left-8 flex h-7 w-7 items-center justify-center rounded-full bg-white border border-gray-200 shadow-xs z-10">
                          {getActivityIcon(activity.action)}
                        </div>

                        {/* Activity card */}
                        <div className="flex-1 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs hover:border-gray-300 transition">
                          {/* Actor + date */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <div className="flex items-center gap-2">
                              {actor && (
                                <>
                                  <Avatar name={actor.name} size="xs" />
                                  <span className="text-xs font-bold text-gray-900">
                                    {actor.name}
                                  </span>
                                </>
                              )}

                              <span className="text-xs text-gray-400">
                                &bull;
                              </span>
                              <span className="text-[11px] text-gray-400">
                                {formatDate(activity.createdAt)}
                              </span>
                            </div>
                          </div>

                          {/* Activity description */}
                          <p className="mt-2 text-xs text-gray-800 leading-relaxed">
                            {formatActivityDescription(activity)}
                          </p>

                          {/* Related entity link */}
                          {activity.entityId && (
                            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-2 flex-wrap">
                              {activity.entityType === "Task" && (
                                <Link
                                  to={`/tasks/${activity.entityId}`}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50/60 border border-indigo-100 text-indigo-700 hover:underline font-medium text-[11px]"
                                >
                                  <span>View Task</span>
                                </Link>
                              )}

                              {activity.entityType === "Project" && (
                                <Link
                                  to={`/projects/${activity.entityId}`}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200 text-gray-700 hover:text-indigo-600 hover:border-indigo-200 font-medium text-[11px]"
                                >
                                  <FolderKanban className="w-3 h-3 text-gray-400" />
                                  <span>View Project</span>
                                </Link>
                              )}

                              {activity.entityType === "Team" && (
                                <Link
                                  to="/team"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200 text-gray-700 hover:text-indigo-600 hover:border-indigo-200 font-medium text-[11px]"
                                >
                                  <Users className="w-3 h-3 text-gray-400" />
                                  <span>View Team</span>
                                </Link>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default Activity;