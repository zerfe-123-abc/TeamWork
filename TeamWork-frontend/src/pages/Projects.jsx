import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Calendar,
  Layers,
  ArrowRight,
  Archive,
  CheckCircle2,
  ArchiveRestore
} from "lucide-react";

import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import Avatar from "../components/ui/Avatar";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import apiClient from "../api/client";

import ProjectForm from "../components/ProjectForm";
import { useAuth } from "../context/AuthContext";
import RoleGuard from "../components/RoleGuard";
import PageLoader from "../components/ui/PageLoader";

const getInitials = (name = "") => {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
};

const avatarColors = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
];

const getAvatarColor = (userId = "") => {
  const index = userId
    .toString()
    .split("")
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return avatarColors[index % avatarColors.length];
};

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

  const [successToast, setSuccessToast] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const [isCreating, setIsCreating] = useState(false);

  const { user } = useAuth();
  const [successMessage, setSuccessMessage] = useState("");


  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const [teamRes, projectRes, taskRes] =
          await Promise.allSettled([
            apiClient.get("/teams"),
            apiClient.get("/projects"),
            apiClient.get("/tasks"),
          ]);

        if (!isMounted) return;

        let fetchedTeams = [];
        if (teamRes.status === "fulfilled") {
          const teamData =
            teamRes.value?.data?.teams ?? teamRes.value?.data ?? [];
          fetchedTeams = Array.isArray(teamData) ? teamData : [];
          console.log("Fetched Teams:", fetchedTeams);
        }

        let fetchedProjects = [];
        if (projectRes.status === "fulfilled") {
          const projectData =
            projectRes.value?.data?.projects ?? projectRes.value?.data ?? [];
          fetchedProjects = Array.isArray(projectData) ? projectData : [];
        }

        let fetchedTasks = [];
        if (taskRes.status === "fulfilled") {
          const taskData =
            taskRes.value?.data?.tasks ?? taskRes.value?.data ?? [];
          fetchedTasks = Array.isArray(taskData) ? taskData : [];
        }

        setTeams(fetchedTeams);
        setProjectsList(fetchedProjects);
        setTasks(fetchedTasks);

        const savedTeamExists = fetchedTeams.some(
          (team) => (team._id || team.id) === selectedTeamId
        );

        if (!savedTeamExists && fetchedTeams.length > 0) {
          const firstTeamId =
            fetchedTeams[0]._id || fetchedTeams[0].id;

          setSelectedTeamId(firstTeamId);
          localStorage.setItem("selectedTeamId", firstTeamId);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error.response?.data?.message ||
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
  }, [selectedTeamId]);

  // --------------------------------------------------
  // Selected team
  // --------------------------------------------------

  const selectedTeam = useMemo(() => {
    return teams.find(
      (team) => (team._id || team.id) === selectedTeamId
    );
  }, [teams, selectedTeamId]);


  const currentTeamRole = selectedTeam?.myRole || selectedTeam?.role || "MEMBER";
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
      return;
    }

    if (!selectedTeamId) {
      setErrorMessage("Please select a team first.");
      return;
    }

    try {
      setErrorMessage("");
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

      setSuccessToast(
        `Project "${createdProject.name}" created successfully!`
      );

      setTimeout(() => {
        setSuccessToast("");
      }, 4000);

    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Failed to create project"
      );

    }
    finally {
      setIsCreating(false);
    }
  };

  // --------------------------------------------------
  // Archive Project
  // --------------------------------------------------

  const handleArchiveProject = async () => {
    if (!projectToArchive) {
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

      setSuccessToast(
        `Project "${projectToArchive.name}" archived.`
      );

      setProjectToArchive(null);

      setTimeout(() => {
        setSuccessToast("");
      }, 4000);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Failed to archive project"
      );
    }
  };
  const handleRestoreProject = async (projectId) => {
    try {
      const response = await apiClient.patch(
        `/projects/${projectId}/restore`
      );

      const data = response?.data ?? response;
      const restoredProject = data?.restoredProject;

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

      setSuccessMessage(
        data.message || "Project restored successfully!"
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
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
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-800">
          {errorMessage}
        </div>
      )}

      {/* Toast */}
      {successToast && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm font-medium text-emerald-800 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />

          <span>{successToast}</span>
        </div>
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
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            disabled={!selectedTeamId}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-500 focus:outline-none transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />

            <span>Create Project</span>
          </button>
        }
      />
      {successMessage && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMessage}
        </div>
      )}

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />

          <input
            type="text"
            placeholder="Search projects by name or description..."
            value={searchQuery}
            onChange={(e) =>
              setSearchQuery(e.target.value)
            }
            className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
          />
        </div>

        {/* Team Selector */}
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-gray-400" />

          <select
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
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
          >
            {teams.map((team) => {
              const teamId = team._id || team.id;

              return (
                <option key={teamId} value={teamId}>
                  {team.name}
                </option>
              );
            })}
          </select>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1 bg-white border border-gray-200 p-1 rounded-xl text-xs font-medium self-start sm:self-auto overflow-x-auto max-w-full">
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
              className={`px-3 py-1.5 rounded-lg transition capitalize whitespace-nowrap cursor-pointer ${statusFilter === status
                ? "bg-indigo-50 text-indigo-700 font-semibold"
                : "text-gray-500 hover:text-gray-900"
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

            const initials = getInitials(
              owner?.name
            );

            const badgeColor = getAvatarColor(
              owner?._id || owner?.id || projectId
            );

            return (
              <div
                key={projectId}
                className="group relative flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
              >
                {/* Card Top */}
                {/* Card Top */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md ${isArchived
                        ? "bg-amber-50 text-amber-700"
                        : "bg-indigo-50 text-indigo-600"
                        }`}
                    >
                      {isArchived ? "Archived Project" : "Team Project"}
                    </span>

                    <StatusBadge status={project.status} />
                  </div>

                  <div>
                    <Link
                      to={`/projects/${projectId}`}
                      className="text-base font-bold text-gray-900 group-hover:text-indigo-600 transition"
                    >
                      {project.name}
                    </Link>

                    <p className="mt-1 text-xs text-gray-500 line-clamp-2 leading-relaxed">
                      {project.description || "No description provided."}
                    </p>
                  </div>
                </div>

                {/* Progress */}
                <div className="my-4 space-y-1.5">
                  <div className="flex justify-between text-xs text-gray-600 font-medium">
                    <span>
                      Delivery Progress
                    </span>

                    <span className="font-semibold text-gray-900">
                      {progress}%
                    </span>
                  </div>

                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all ${progress === 100
                        ? "bg-emerald-500"
                        : progress > 50
                          ? "bg-indigo-600"
                          : "bg-amber-500"
                        }`}
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  </div>

                  <p className="text-[11px] text-gray-400">
                    {completedCount} of{" "}
                    {projectTasks.length} tasks completed
                  </p>
                </div>

                {/* Bottom Meta */}
                <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Avatar
                      name={
                        owner?.name || "Unknown"
                      }
                      initials={initials}
                      badgeColor={badgeColor}
                      size="xs"
                    />

                    <div className="text-[11px]">
                      <span className="text-gray-400">
                        Owner:{" "}
                      </span>

                      <span className="font-medium text-gray-700">
                        {owner?.name || "Unknown"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
                    <Calendar className="w-3 h-3 text-gray-400" />

                    <span>
                      {isArchived
                        ? `Archived ${formatDate(project.archivedAt)}`
                        : formatDate(project.dueDate)}
                    </span>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-3 pt-2.5 border-t border-gray-50 flex items-center justify-between">
                  <Link
                    to={`/projects/${projectId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    <span>View Project</span>

                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {!isArchived && (
                    <RoleGuard
                      userRole={currentTeamRole}
                      allowedRole={["OWNER", "ADMIN"]}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setProjectToArchive(
                            project
                          )
                        }
                        className="text-gray-400 hover:text-gray-600 p-1 rounded-md transition cursor-pointer"
                        title="Archive Project"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </RoleGuard>

                  )}
                  {isArchived && (
                    <RoleGuard
                      userRole={currentTeamRole}
                      allowedRole={["OWNER", "ADMIN"]}
                    >
                      <button
                        type="button"
                        onClick={() => handleRestoreProject(projectId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition"
                        title="Restore Project"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </button>
                    </RoleGuard>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Project"
        description="Establish goals and target delivery dates for your team."
      >
        <ProjectForm
          onSubmit={handleCreateProject}
          onCancel={() => setIsCreateModalOpen(false)}
          submitLabel="Create Project"
          isSubmitting={isCreating}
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