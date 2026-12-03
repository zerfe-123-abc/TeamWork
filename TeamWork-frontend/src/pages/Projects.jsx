import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Calendar,
  Layers,
  ArrowRight,
  Archive,
  ArchiveRestore,
  Users,
} from "lucide-react";

import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import { getInputClasses } from "../utils/uiClasses";
import StatusBadge from "../components/ui/StatusBadge";
import Avatar from "../components/ui/Avatar";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import apiClient from "../api/client";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";

import ProjectForm from "../components/ProjectForm";
import PageLoader from "../components/ui/PageLoader";

const formatDate = (date) => {
  if (!date) return "No due date";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "No due date";
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const Projects = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [projectsList, setProjectsList] = useState([]);
  const [teams, setTeams] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [selectedTeamId, setSelectedTeamId] = useState(
    localStorage.getItem("selectedTeamId") || ""
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [projectToArchive, setProjectToArchive] = useState(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [createModalError, setCreateModalError] = useState("");
  const [loading, setLoading] = useState(true);

  const [isCreating, setIsCreating] = useState(false);

  const showSuccessToast = (message) => {
    showToast({ type: "success", message });
  };

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const [teamRes, projectRes, taskRes] =
          await Promise.allSettled([
            apiClient.get("/teams"),
            apiClient.get("/projects"),
            apiClient.get("/tasks"),
          ]);

        if (!isMounted) return;

        const errors = [];

        let fetchedTeams = [];
        if (teamRes.status === "fulfilled") {
          const teamData =
            teamRes.value?.data?.teams ?? teamRes.value?.data ?? [];
          fetchedTeams = Array.isArray(teamData) ? teamData : [];
        } else {
          errors.push(teamRes.reason?.message || "Failed to load teams");
        }

        let fetchedProjects = [];
        if (projectRes.status === "fulfilled") {
          const projectData =
            projectRes.value?.data?.projects ?? projectRes.value?.data ?? [];
          fetchedProjects = Array.isArray(projectData) ? projectData : [];
        } else {
          errors.push(projectRes.reason?.message || "Failed to load projects");
        }

        let fetchedTasks = [];
        if (taskRes.status === "fulfilled") {
          const taskData =
            taskRes.value?.data?.tasks ?? taskRes.value?.data ?? [];
          fetchedTasks = Array.isArray(taskData) ? taskData : [];
        } else if (fetchedTeams.length > 0 && taskRes.reason?.status !== 403) {
          errors.push(taskRes.reason?.message || "Failed to load tasks");
        }

        setTeams(fetchedTeams);
        setProjectsList(fetchedProjects);
        setTasks(fetchedTasks);

        if (errors.length > 0) {
          setErrorMessage(errors.join(" • "));
        }

        if (fetchedTeams.length === 0) {
          setSelectedTeamId("");
          localStorage.removeItem("selectedTeamId");
        } else {
          const storedTeamId = localStorage.getItem("selectedTeamId") || "";
          const savedTeamExists = fetchedTeams.some(
            (team) => (team._id || team.id) === storedTeamId
          );

          const nextTeamId = savedTeamExists
            ? storedTeamId
            : (fetchedTeams[0]._id || fetchedTeams[0].id);

          setSelectedTeamId(nextTeamId);
          localStorage.setItem("selectedTeamId", nextTeamId);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error.message ||
            "Failed to fetch projects"
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // --------------------------------------------------
  // Selected team & permissions
  // --------------------------------------------------

  const selectedTeam = useMemo(() => {
    return teams.find(
      (team) => (team._id || team.id) === selectedTeamId
    );
  }, [teams, selectedTeamId]);

  const currentTeamRole = selectedTeam?.myRole || selectedTeam?.role || "MEMBER";
  const isTeamArchived = Boolean(selectedTeam?.archivedAt);
  const currentUserId = user?.id || user?._id;

  const canManageProject = (project) => {
    if (!selectedTeam) {
      return false;
    }

    if (["OWNER", "ADMIN"].includes(currentTeamRole)) {
      return true;
    }

    const projectOwnerId =
      typeof project.owner === "object"
        ? project.owner?._id || project.owner?.id
        : project.owner;

    return Boolean(
      currentUserId &&
      projectOwnerId?.toString() === currentUserId.toString()
    );
  };
  // --------------------------------------------------
  // Project progress
  // --------------------------------------------------

  const getProjectTasks = (projectId) => {
    return tasks.filter((task) => {
      const taskProjectId =
        typeof task.project === "object"
          ? task.project?._id
          : task.project;

      return (
        taskProjectId?.toString() === projectId?.toString() &&
        task.archivedAt === null
      );
    });
  };

  const getProjectProgress = (projectId) => {
    const projectTasks = getProjectTasks(projectId);

    if (projectTasks.length === 0) {
      return 0;
    }

    const completedTasks = projectTasks.filter(
      (task) => task.status === "COMPLETED"
    ).length;

    return Math.round(
      (completedTasks / projectTasks.length) * 100
    );
  };

  // --------------------------------------------------
  // Create Project
  // --------------------------------------------------

  const handleCreateProject = async (formData) => {
    if (!formData.name.trim()) {
      setCreateModalError("Project name is required.");
      return;
    }

    if (!selectedTeamId) {
      setCreateModalError("Please select a team first.");
      return;
    }

    if (isTeamArchived) {
      setCreateModalError("Cannot create projects in an archived team.");
      return;
    }

    try {
      setCreateModalError("");
      setIsCreating(true);

      const response = await apiClient.post("/projects", {
        name: formData.name.trim(),
        description: formData.description.trim(),
        status: formData.status,
        dueDate: formData.dueDate || null,
        teamId: selectedTeamId,
      });

      const responseData = response.data?.data ?? response.data;
      const createdProject = responseData?.project ?? responseData;

      setProjectsList((prev) => [
        createdProject,
        ...prev,
      ]);

      setIsCreateModalOpen(false);
      setCreateModalError("");

      showSuccessToast(
        `Project "${createdProject.name}" created successfully!`
      );
    } catch (error) {
      setCreateModalError(
        error.message ||
        "Failed to create project"
      );
    } finally {
      setIsCreating(false);
    }
  };

  // --------------------------------------------------
  // Archive Project
  // --------------------------------------------------

  const handleArchiveProject = async () => {
    if (!projectToArchive || isTeamArchived) {
      return;
    }

    const projectId =
      projectToArchive._id || projectToArchive.id;

    try {
      setErrorMessage("");

      await apiClient.delete(`/projects/${projectId}`);

      setProjectsList((prev) =>
        prev.map((project) =>
          (project._id || project.id) === projectId
            ? {
              ...project,
              archivedAt: new Date().toISOString(),
            }
            : project
        )
      );

      showSuccessToast(
        `Project "${projectToArchive.name}" archived.`
      );

      setProjectToArchive(null);
    } catch (error) {
      setErrorMessage(
        error.message ||
        "Failed to archive project"
      );
    }
  };

  const handleRestoreProject = async (projectId) => {
    if (isTeamArchived) {
      return;
    }

    try {
      setErrorMessage("");
      const response = await apiClient.patch(
        `/projects/${projectId}/restore`
      );

      const data = response?.data ?? response;
      const restoredProject = data?.restoredProject ?? response?.restoredProject;

      if (!restoredProject) {
        throw new Error("Project restored, but response data is missing.");
      }

      setProjectsList((prevProjects) =>
        prevProjects.map((project) =>
          (project._id || project.id) === projectId
            ? restoredProject
            : project
        )
      );

      showSuccessToast(
        response?.message || data?.message || "Project restored successfully!"
      );
    } catch (error) {
      setErrorMessage(
        error.message ||
        "Failed to restore project"
      );
    }
  };
  // --------------------------------------------------
  // Filtering
  // --------------------------------------------------

  const filteredProjects = useMemo(() => {
    return projectsList.filter((project) => {
      const projectTeamId =
        typeof project.team === "object"
          ? project.team?._id
          : project.team;

      if (
        selectedTeamId &&
        projectTeamId?.toString() !==
        selectedTeamId?.toString()
      ) {
        return false;
      }

      const name = project.name || "";
      const description = project.description || "";

      const matchesSearch =
        name
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        description
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

      const isArchived = Boolean(project.archivedAt);

      const matchesStatus =
        statusFilter === "ALL"
          ? !isArchived
          : statusFilter === "ARCHIVED"
            ? isArchived
            : project.status === statusFilter &&
            !isArchived;

      return matchesSearch && matchesStatus;
    });
  }, [
    projectsList,
    selectedTeamId,
    searchQuery,
    statusFilter,
  ]);

  // --------------------------------------------------
  // Loading
  // --------------------------------------------------

  if (loading) {
    return (
      <PageLoader message="Loading projects..." />
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Error */}
      {errorMessage && (
        <Alert
          variant="error"
          message={errorMessage}
          onDismiss={() => setErrorMessage("")}
        />
      )}

      {/* Header */}
      <PageHeader
        title="Projects"
        description={
          selectedTeam
            ? `Projects for ${selectedTeam.name}.`
            : "Plan, track, and ship high-impact deliverables with your team."
        }
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              setCreateModalError("");
              setIsCreateModalOpen(true);
            }}
            disabled={!selectedTeamId || isTeamArchived}
            title={
              isTeamArchived
                ? "Archived teams are read-only"
                : !selectedTeamId
                  ? "Select a team first"
                  : "Create Project"
            }
          >
            <Plus className="w-4 h-4" />

            <span>Create Project</span>
          </Button>
        }
      />

      {isTeamArchived && (
        <Alert variant="warning">
          This team is archived and read-only. Existing projects and tasks remain visible, but creating, archiving, or restoring projects is disabled.
        </Alert>
      )}

      {teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teams yet"
          description="Create a new team or accept a team invitation to start organizing projects."
          actionLabel="Go to Teams"
          onAction={() => navigate("/team")}
        />
      ) : (
        <>
          {/* Search + Filters */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

              <input
                type="text"
                aria-label="Search projects"
                placeholder="Search projects by name or description..."
                value={searchQuery}
                onChange={(e) =>
                  setSearchQuery(e.target.value)
                }
                className={getInputClasses({
                  className: "pl-9 pr-4",
                })}
              />
            </div>

            {/* Team Selector */}
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-400" />

              <select
                aria-label="Filter projects by team"
                value={selectedTeamId}
                onChange={(e) => {
                  const teamId = e.target.value;

                  setSelectedTeamId(teamId);

                  localStorage.setItem(
                    "selectedTeamId",
                    teamId
                  );

                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
                className={getInputClasses({
                  className: "w-auto",
                })}
              >
                {teams.map((team) => {
                  const teamId = team._id || team.id;

                  return (
                    <option key={teamId} value={teamId}>
                      {team.name}{team.archivedAt ? " (Archived)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Status Filters */}
            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl text-xs font-medium self-start sm:self-auto overflow-x-auto max-w-full shadow-xs">
              {[
                "ALL",
                "PLANNING",
                "ACTIVE",
                "COMPLETED",
                "ARCHIVED",
              ].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg transition capitalize whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${statusFilter === status
                    ? "bg-indigo-50 text-indigo-700 font-semibold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                >
                  {status === "ALL"
                    ? "All Projects"
                    : status
                      .replace("_", " ")
                      .toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Projects */}
          {filteredProjects.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No projects match your filter"
              description="Try modifying your search query or clear the status filter to see other projects."
              actionLabel="Clear Filters"
              onAction={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const projectId =
              project._id || project.id;
            const isArchived = Boolean(project.archivedAt);

            const owner =
              typeof project.owner === "object"
                ? project.owner
                : null;

            const projectTasks =
              getProjectTasks(projectId);

            const completedCount =
              projectTasks.filter(
                (task) =>
                  task.status === "COMPLETED"
              ).length;

            const progress =
              project.progress ??
              getProjectProgress(projectId);

            const ownerKey = owner?._id || owner?.id || projectId;

            return (
              <div
                key={projectId}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
              >
                {/* Card Top */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md ${isArchived
                        ? "bg-amber-50 text-amber-700"
                        : "bg-indigo-50 text-indigo-700"
                        }`}
                    >
                      {isArchived ? "Archived Project" : "Team Project"}
                    </span>

                    <StatusBadge status={project.status} />
                  </div>

                  <div>
                    <Link
                      to={`/projects/${projectId}`}
                      className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-sm"
                    >
                      {project.name}
                    </Link>

                    <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {project.description || "No description provided."}
                    </p>
                  </div>
                </div>

                {/* Progress */}
                <div className="my-4 space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-600 font-medium">
                    <span>
                      Delivery Progress
                    </span>

                    <span className="font-semibold text-slate-900">
                      {progress}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all ${progress === 100
                        ? "bg-emerald-500"
                        : "bg-indigo-600"
                        }`}
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-slate-500">
                    {completedCount} of{" "}
                    {projectTasks.length} tasks completed
                  </p>
                </div>

                {/* Bottom Meta */}
                <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar
                      name={
                        owner?.name || "Unknown"
                      }
                      colorKey={ownerKey}
                      size="xs"
                    />

                    <div className="text-xs truncate">
                      <span className="text-slate-500">
                        Owner:{" "}
                      </span>

                      <span className="font-medium text-slate-700">
                        {owner?.name || "Unknown"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-500 text-xs shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />

                    <span>
                      {isArchived
                        ? `Archived ${formatDate(project.archivedAt)}`
                        : formatDate(project.dueDate)}
                    </span>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    to={`/projects/${projectId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-sm"
                  >
                    <span>View Project</span>

                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {!isArchived && canManageProject(project) && (
                    <button
                      type="button"
                      disabled={isTeamArchived}
                      onClick={() =>
                        setProjectToArchive(
                          project
                        )
                      }
                      aria-label={`Archive ${project.name}`}
                      className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-md transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={
                        isTeamArchived
                          ? "Archived team is read-only"
                          : "Archive Project"
                      }
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isArchived && canManageProject(project) && (
                    <button
                      type="button"
                      disabled={isTeamArchived}
                      onClick={() => handleRestoreProject(projectId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 rounded-md px-1.5 py-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={
                        isTeamArchived
                          ? "Archived team is read-only"
                          : "Restore Project"
                      }
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
          )}
        </>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setCreateModalError("");
        }}
        title="Create New Project"
        description="Establish goals and target delivery dates for your team."
      >
        <ProjectForm
          onSubmit={handleCreateProject}
          onCancel={() => {
            setIsCreateModalOpen(false);
            setCreateModalError("");
          }}
          submitLabel="Create Project"
          isSubmitting={isCreating}
          error={createModalError}
        />
      </Modal>
      {/* Archive Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(projectToArchive)}
        onClose={() =>
          setProjectToArchive(null)
        }
        onConfirm={handleArchiveProject}
        title="Archive Project"
        message={`Are you sure you want to archive "${projectToArchive?.name}"?`}
        confirmText="Archive Project"
        isDestructive={true}
      />
    </div>
  );
};

export default Projects;