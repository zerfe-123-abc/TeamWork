import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Activity as ActivityIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  UserPlus,
  MessageSquare,
  FilePlus2,
  Filter,
  Users,
  X,
} from "lucide-react";
import apiClient from "../api/client";
import {
  ACTIVITY_CATEGORY_FILTERS,
  formatActivityDescription,
  getActivityTaskDestination,
} from "../utils/activityHelpers";
import { getButtonClasses } from "../utils/uiClasses";

import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import PageLoader from "../components/ui/PageLoader";
import Avatar from "../components/ui/Avatar";
import EmptyState from "../components/ui/EmptyState";

const PAGE_SIZE = 20;

const EMPTY_PAGINATION = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

const Activity = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const rawProjectId = searchParams.get("projectId");
  const projectId = typeof rawProjectId === "string" ? rawProjectId.trim() : "";

  const [activitiesList, setActivitiesList] = useState([]);
  const [filterType, setFilterType] = useState("ALL");
  const [pageState, setPageState] = useState({ projectId: "", page: 1 });
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [completedRequestKey, setCompletedRequestKey] = useState("");
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [projectContext, setProjectContext] = useState({ projectId: "", name: "" });
  const latestRequestIdRef = useRef(0);
  const projectNamesCacheRef = useRef({});

  const currentPage = pageState.projectId === projectId ? pageState.page : 1;

  const stateProjectName =
    projectId &&
    location.state?.projectId === projectId &&
    typeof location.state?.projectName === "string"
      ? location.state.projectName.trim()
      : "";

  const resolvedProjectName =
    stateProjectName ||
    (projectContext.projectId === projectId ? projectContext.name : "");

  const selectedFilter = useMemo(
    () =>
      ACTIVITY_CATEGORY_FILTERS.find((item) => item.key === filterType) ||
      ACTIVITY_CATEGORY_FILTERS[0],
    [filterType]
  );

  const activeRequestKey = `${projectId}|${filterType}|${currentPage}|${retryCount}`;
  const loading = completedRequestKey !== activeRequestKey;
  const visibleErrorMessage = loading ? "" : errorMessage;

  useEffect(() => {
    let isActive = true;
    const requestId = ++latestRequestIdRef.current;

    const loadActivities = async () => {
      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
        });

        if (projectId) {
          params.set("projectId", projectId);
        }

        if (selectedFilter.actions.length > 0) {
          params.set("actions", selectedFilter.actions.join(","));
        }

        if (projectId && stateProjectName) {
          projectNamesCacheRef.current[projectId] = stateProjectName;
        }

        const cachedProjectName = projectId
          ? projectNamesCacheRef.current[projectId]
          : "";
        const shouldLookupProject = Boolean(
          projectId && !stateProjectName && !cachedProjectName
        );

        const activityPromise = apiClient.get(`/activities?${params.toString()}`);
        const projectPromise = shouldLookupProject
          ? apiClient
              .get(`/projects/${encodeURIComponent(projectId)}`)
              .catch(() => null)
          : null;

        const [res, projectRes] = await Promise.all([
          activityPromise,
          projectPromise,
        ]);

        if (!isActive || requestId !== latestRequestIdRef.current) {
          return;
        }

        if (projectId && projectRes) {
          const projectData = projectRes.data?.data ?? projectRes.data;
          const fetchedProject = projectData?.project ?? projectData;
          const fetchedName =
            typeof fetchedProject?.name === "string"
              ? fetchedProject.name.trim()
              : "";

          if (fetchedName) {
            projectNamesCacheRef.current[projectId] = fetchedName;
            setProjectContext({ projectId, name: fetchedName });
          }
        }

        const payload =
          res.data?.activities?.activities ??
          res.data?.activities ??
          res.data ??
          [];
        const serverPagination = res.data?.pagination;
        const normalizedActivities = Array.isArray(payload) ? payload : [];
        const total =
          typeof serverPagination?.total === "number"
            ? serverPagination.total
            : normalizedActivities.length;
        const limit =
          typeof serverPagination?.limit === "number"
            ? serverPagination.limit
            : PAGE_SIZE;
        const totalPages =
          typeof serverPagination?.totalPages === "number"
            ? serverPagination.totalPages
            : total > 0
              ? Math.ceil(total / limit)
              : 0;

        if (totalPages > 0 && currentPage > totalPages) {
          setPageState({ projectId, page: totalPages });
          return;
        }

        setErrorMessage("");
        setActivitiesList(normalizedActivities);
        setPagination({
          page:
            typeof serverPagination?.page === "number"
              ? serverPagination.page
              : currentPage,
          limit,
          total,
          totalPages,
        });
        setHasLoadedOnce(true);
        setCompletedRequestKey(activeRequestKey);
      } catch (err) {
        if (!isActive || requestId !== latestRequestIdRef.current) {
          return;
        }

        if (err.status !== 403 && err.status !== 404) {
          setErrorMessage(err.message || "Failed to load activity.");
        } else {
          setErrorMessage("");
        }
        setActivitiesList([]);
        setPagination(EMPTY_PAGINATION);
        setHasLoadedOnce(true);
        setCompletedRequestKey(activeRequestKey);
      }
    };

    loadActivities();

    return () => {
      isActive = false;
    };
  }, [activeRequestKey, currentPage, projectId, selectedFilter, stateProjectName]);

  const handleFilterChange = (nextFilterKey) => {
    if (nextFilterKey === filterType) return;
    setErrorMessage("");
    setFilterType(nextFilterKey);
    setPageState({ projectId, page: 1 });
  };

  const handlePageChange = (nextPage) => {
    setErrorMessage("");
    setPageState({ projectId, page: nextPage });
  };

  const handleRetry = () => {
    setErrorMessage("");
    setRetryCount((count) => count + 1);
  };

  /*
   * --------------------------------------------------
   * Group activities by team
   * --------------------------------------------------
   */
  const activitiesByTeam = useMemo(() => {
    const map = {};

    activitiesList.forEach((activity) => {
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
  }, [activitiesList]);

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
      case "COMMENT_UPDATED":
      case "COMMENT_DELETED":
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
        return <ActivityIcon className="w-4 h-4 text-slate-500" />;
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

  const totalPages = pagination.totalPages || 0;
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const totalMatching = pagination.total || 0;

  if (loading && !hasLoadedOnce) {
    return (
      <PageLoader
        message={
          projectId
            ? "Loading project activity..."
            : "Loading workspace activity..."
        }
      />
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <PageHeader
        title={projectId ? "Project Activity" : "Recent Team Activity"}
        description={
          projectId
            ? resolvedProjectName
              ? `Showing activity history for ${resolvedProjectName}.`
              : "Showing activity history for the selected project."
            : "Activity across teams you are currently a member of."
        }
        backTo={projectId ? `/projects/${projectId}` : undefined}
        backLabel={projectId ? "Back to Project" : undefined}
        badge={
          projectId ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{resolvedProjectName || "Filtered by project"}</span>
            </span>
          ) : undefined
        }
        actions={
          projectId ? (
            <Link
              to="/activity"
              onClick={() => {
                setFilterType("ALL");
                setErrorMessage("");
              }}
              className={getButtonClasses({ variant: "secondary", size: "sm" })}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear project filter</span>
            </Link>
          ) : undefined
        }
      />

      {/* Error */}
      {visibleErrorMessage && (
        <Alert
          variant="error"
          message={visibleErrorMessage}
          action={
            <Button type="button" variant="secondary" size="sm" onClick={handleRetry}>
              Retry
            </Button>
          }
        />
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mr-2 shrink-0">
          <Filter className="w-3.5 h-3.5" />
          <span>Filter:</span>
        </div>

        {ACTIVITY_CATEGORY_FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleFilterChange(item.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
              filterType === item.key
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Loading on filter/page switch */}
      {loading ? (
        <PageLoader
          message={
            projectId
              ? "Loading project activity..."
              : "Loading workspace activity..."
          }
        />
      ) : visibleErrorMessage ? null : activitiesByTeam.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activity recorded"
          description={
            projectId
              ? "There are no activities for this project matching this filter."
              : "There are no activities from your teams matching this filter."
          }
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
                  <h2 className="text-sm font-bold text-slate-900">
                    {team.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activities.length}{" "}
                    {activities.length === 1 ? "activity" : "activities"}
                  </p>
                </div>
              </div>

              {/* Team activity timeline */}
              <div className="relative pl-6 sm:pl-8">
                {/* Timeline line */}
                <div className="absolute left-3 sm:left-4 top-3 bottom-3 w-0.5 bg-slate-200" />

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
                        <div className="absolute -left-6 sm:-left-8 flex h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 shadow-xs z-10">
                          {getActivityIcon(activity.action)}
                        </div>

                        {/* Activity card */}
                        <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-300 transition">
                          {/* Actor + date */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {actor && (
                                <>
                                  <Avatar name={actor.name} size="xs" />
                                  <span className="text-xs font-bold text-slate-900">
                                    {actor.name}
                                  </span>
                                </>
                              )}

                              <span className="text-xs text-slate-400">
                                &bull;
                              </span>
                              <span className="text-xs text-slate-500">
                                {formatDate(activity.createdAt)}
                              </span>
                            </div>
                          </div>

                          {/* Activity description */}
                          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                            {formatActivityDescription(activity)}
                          </p>

                          {/* Related entity link */}
                          {(() => {
                            const taskDestination = getActivityTaskDestination(activity);
                            const hasProjectLink =
                              activity.entityType === "Project" && Boolean(activity.entityId);
                            const hasTeamLink =
                              activity.entityType === "Team" && Boolean(activity.entityId);

                            if (!taskDestination && !hasProjectLink && !hasTeamLink) {
                              return null;
                            }

                            return (
                              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                                {taskDestination && (
                                  <Link
                                    to={taskDestination}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50/70 border border-indigo-100 text-indigo-700 hover:underline font-medium text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                                  >
                                    <span>View Task</span>
                                  </Link>
                                )}

                                {hasProjectLink && (
                                  <Link
                                    to={`/projects/${activity.entityId}`}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-200 font-medium text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                                  >
                                    <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
                                    <span>View Project</span>
                                  </Link>
                                )}

                                {hasTeamLink && (
                                  <Link
                                    to="/team"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-200 font-medium text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                                  >
                                    <Users className="w-3.5 h-3.5 text-slate-400" />
                                    <span>View Team</span>
                                  </Link>
                                )}
                              </div>
                            );
                          })()}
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

      {/* Pagination */}
      {!visibleErrorMessage && !loading && totalPages > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <p className="text-sm text-slate-500">
            Page {safePage} of {totalPages} ({totalMatching}{" "}
            {totalMatching === 1 ? "activity" : "activities"})
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || safePage <= 1}
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || safePage >= totalPages}
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Activity;