import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Plus,
  Pencil,
  Copy,
  Check,
  Shield,
  Crown,
  Trash2,
  X,
  LogIn,
  Sparkles,
  CalendarDays,
  Mail,
  AlertTriangle,
  LogOut,
} from "lucide-react";
import apiClient from "../api/client";
import PageLoader from "../components/ui/PageLoader";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

const getAvatarColor = (name = "") => {
  const colors = [
    "bg-blue-100 text-blue-700",
    "bg-purple-100 text-purple-700",
    "bg-green-100 text-green-700",
    "bg-orange-100 text-orange-700",
    "bg-pink-100 text-pink-700",
    "bg-cyan-100 text-cyan-700",
  ];

  const index = (name || "user").length % colors.length;
  return colors[index];
};

const formatDate = (date) => {
  if (!date) return "-";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "-"
    : parsed.toLocaleDateString();
};

const formatDateTime = (date) => {
  if (!date) return "-";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "-"
    : parsed.toLocaleString();
};

const getRoleStyle = (role) => {
  switch (role) {
    case "OWNER":
      return "bg-amber-100 text-amber-700 border-amber-200";

    case "ADMIN":
      return "bg-purple-100 text-purple-700 border-purple-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
};

const Team = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [teams, setTeams] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);

  const [selectedTeamId, setSelectedTeamId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [invitationsLoading, setInvitationsLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  // Modals
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showEditTeam, setShowEditTeam] = useState(false);
  const [showInviteMember, setShowInviteMember] = useState(false);
  const [showJoinTeam, setShowJoinTeam] = useState(false);

  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isDeletingMember, setIsDeletingMember] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);


  // Form state
  const [teamName, setTeamName] = useState("");
  const [editTeamName, setEditTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [updatingMemberId, setUpdatingMemberId] = useState(null);
  const [leavingTeam, setLeavingTeam] = useState(false);

  const [copiedCode, setCopiedCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [email, setEmail] = useState("");
  // --------------------------------------------------
  // Load current user + teams
  // --------------------------------------------------

  const refreshTeams = async () => {
    try {
      const [userRes, teamsRes] = await Promise.allSettled([
        apiClient.get("/auth/me"),
        apiClient.get("/teams"),
      ]);

      if (
        userRes.status === "fulfilled" &&
        userRes.value?.data?.user
      ) {
        setCurrentUser(userRes.value.data.user);
      }

      let fetchedTeams = [];

      if (teamsRes.status === "fulfilled") {
        const teamPayload =
          teamsRes.value?.data?.teams ??
          teamsRes.value?.data ??
          [];

        fetchedTeams = Array.isArray(teamPayload)
          ? teamPayload
          : [];
      } else if (teamsRes.reason?.status !== 404) {
        setErrorMessage(
          teamsRes.reason?.message || "Failed to load teams"
        );
      }

      setTeams(fetchedTeams);

      if (fetchedTeams.length > 0) {
        setSelectedTeamId((previousId) => {
          const stillExists = fetchedTeams.some(
            (team) => (team._id || team.id) === previousId
          );

          return stillExists
            ? previousId
            : fetchedTeams[0]._id || fetchedTeams[0].id;
        });
      } else {
        setSelectedTeamId(null);
      }

      return fetchedTeams;
    } catch (error) {
      setErrorMessage(
        error.message || "An unexpected error occurred"
      );

      return [];
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      await refreshTeams();
      setLoading(false);
    };

    loadInitialData();
  }, []);

  // --------------------------------------------------
  // Load members + invitations
  // --------------------------------------------------

  const refreshMembers = async (teamId) => {
    if (!teamId) {
      setTeamMembers([]);
      return;
    }

    try {
      setMembersLoading(true);

      const response = await apiClient.get(
        `/teams/${teamId}/members`
      );

      const membersPayload =
        response.data?.members ??
        response.data ??
        [];

      setTeamMembers(
        Array.isArray(membersPayload)
          ? membersPayload
          : []
      );
    } catch (error) {
      console.error("Failed to load members:", error);
      setTeamMembers([]);
    } finally {
      setMembersLoading(false);
    }
  };

  const refreshInvitations = async (teamId) => {
    if (!teamId) {
      setInvitations([]);
      return;
    }

    try {
      setInvitationsLoading(true);

      const response = await apiClient.get(
        `/teams/${teamId}/invitations`
      );

      const invitationPayload =
        response.data?.invitations ??
        response.data ??
        [];

      setInvitations(
        Array.isArray(invitationPayload)
          ? invitationPayload
          : []
      );
    } catch (error) {
      console.error(
        "Failed to load invitations:",
        error
      );

      setInvitations([]);
    } finally {
      setInvitationsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedTeamId) {
      setTeamMembers([]);
      setInvitations([]);
      return;
    }

    refreshMembers(selectedTeamId);
    refreshInvitations(selectedTeamId);
  }, [selectedTeamId]);

  // --------------------------------------------------
  // Selected team
  // --------------------------------------------------

  const selectedTeam = useMemo(() => {
    return (
      teams.find(
        (team) =>
          (team._id || team.id) === selectedTeamId
      ) || null
    );
  }, [teams, selectedTeamId]);

  const isArchived = Boolean(selectedTeam?.archivedAt);
  const isOwner = selectedTeam?.myRole === "OWNER";
  // --------------------------------------------------
  // Current user's role
  // --------------------------------------------------

  const currentMembership = useMemo(() => {
    if (!currentUser || !teamMembers.length) {
      return null;
    }

    const currentUserId =
      currentUser.id || currentUser._id;

    return teamMembers.find((member) => {
      const memberUserId =
        member.user?._id ||
        member.user?.id ||
        member.user;

      return (
        memberUserId?.toString() ===
        currentUserId?.toString() &&
        member.leftAt === null
      );
    });
  }, [teamMembers, currentUser]);

  const currentUserRole =
    currentMembership?.role || null;

  const canManageTeam =
    currentUserRole === "OWNER" ||
    currentUserRole === "ADMIN";

  const canManageInvitations = canManageTeam;

  // --------------------------------------------------
  // Active team members
  // --------------------------------------------------

  const selectedTeamMembers = useMemo(() => {
    return teamMembers
      .filter((member) => member.leftAt === null)
      .map((member) => {
        const userObj =
          typeof member.user === "object" &&
            member.user !== null
            ? member.user
            : {
              _id: member.user,
              name: "Team Member",
              email: "",
            };

        return {
          ...member,
          id: member._id || member.id,

          userData: {
            id: userObj._id || userObj.id,
            name: userObj.name || "Team Member",
            email: userObj.email || "",
          },
        };
      });
  }, [teamMembers]);

  // --------------------------------------------------
  // Active invitations
  // --------------------------------------------------

  const selectedTeamInvitations = useMemo(() => {
    const now = new Date();

    return invitations.filter((invitation) => {
      const invitationTeamId =
        invitation.team?._id ||
        invitation.team?.id ||
        invitation.team;

      const matchesTeam =
        !invitationTeamId ||
        invitationTeamId.toString() ===
        selectedTeamId?.toString();

      const notAccepted =
        invitation.acceptedAt === null;

      const notExpired =
        !invitation.expiresAt ||
        new Date(invitation.expiresAt) > now;

      return (
        matchesTeam &&
        notAccepted &&
        notExpired
      );
    });
  }, [invitations, selectedTeamId]);

  // --------------------------------------------------
  // Create team
  // --------------------------------------------------

  const handleCreateTeam = async (event) => {
    event.preventDefault();

    const trimmedName = teamName.trim();

    if (!trimmedName) {
      setMessage("Team name is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setMessage("");
      setErrorMessage("");

      const response = await apiClient.post(
        "/teams",
        {
          name: trimmedName,
        }
      );


      const newTeam = response.data.team;
      const newTeamId = newTeam._id;

      setTeamName("");
      setShowCreateTeam(false);

      setMessage(
        `"${trimmedName}" was created successfully.`
      );

      const updatedTeams = await refreshTeams();

      if (newTeamId) {
        setSelectedTeamId(newTeamId);
      } else if (updatedTeams.length > 0) {
        setSelectedTeamId(
          updatedTeams[0]._id ||
          updatedTeams[0].id
        );
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Failed to create team."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // --------------------------------------------------
  // EDIT TEAM
  // PATCH /teams/:id
  // --------------------------------------------------

  const openEditTeam = () => {
    if (!selectedTeam) return;

    if (!canManageTeam) {
      setMessage(
        "Only the team owner or admin can edit the team."
      );
      return;
    }

    setEditTeamName(selectedTeam.name || "");
    setMessage("");
    setErrorMessage("");
    setShowEditTeam(true);
  };

  const handleUpdateTeam = async (event) => {
    event.preventDefault();

    if (!selectedTeam) return;

    const trimmedName = editTeamName.trim();

    if (!trimmedName) {
      setMessage("Team name is required.");
      return;
    }

    if (!canManageTeam) {
      setMessage(
        "Only the team owner or admin can edit the team."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setMessage("");
      setErrorMessage("");

      const teamId =
        selectedTeam._id ||
        selectedTeam.id;

      const response = await apiClient.patch(
        `/teams/${teamId}`,
        {
          name: trimmedName,
        }
      );

      const updatedTeam =
        response.data?.team ??
        response.data;

      // Update team in local state immediately
      setTeams((previousTeams) =>
        previousTeams.map((team) => {
          const id = team._id || team.id;

          if (id === teamId) {
            return {
              ...team,
              ...(updatedTeam?.team ||
                updatedTeam),
              name: trimmedName,
            };
          }

          return team;
        })
      );

      setEditTeamName("");
      setShowEditTeam(false);

      setMessage(
        `Team renamed to "${trimmedName}".`
      );
    } catch (error) {
      const status = error.response?.status;

      const backendMessage =
        error.response?.data?.message;

      if (status === 409) {
        setErrorMessage(
          backendMessage || "A team with this name already exists."
        );
      } else {
        setErrorMessage(
          backendMessage || "Failed to update team. Please try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleArchiveTeam = async () => {

    if (!selectedTeam || !isOwner) {

      return;
    }


    try {
      const response = await apiClient.patch(
        `/teams/${selectedTeam._id}/archive`
      );
      console.log(response)

      const archivedTeam = response.data.team;

      setTeams((prev) =>
        prev.map((team) =>
          team._id === archivedTeam._id ? {
            ...team,
            archivedAt: archivedTeam.archivedAt
          } : team
        )
      );

      setMessage("Team archived successfully");
    } catch (error) {

      setErrorMessage(
        error.response?.data?.message || "Failed to archive team"
      );
    }
  };

  const handleUnarchiveTeam = async () => {
    if (!selectedTeam || !isOwner) return;

    try {
      const response = await apiClient.patch(
        `/teams/${selectedTeam._id}/unarchive`
      );

      const unarchivedTeam = response.data.team;

      setTeams((prev) =>
        prev.map((team) =>
          team._id === unarchivedTeam._id ? {
            ...team,
            archivedAt: unarchivedTeam.archivedAt
          } : team
        )
      );

      setMessage("Team unarchived successfully");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to unarchive team"
      );
    }
  };

  // --------------------------------------------------
  // Invite member
  // --------------------------------------------------

  const handleInviteMember = async (event) => {
    event.preventDefault();

    if (!selectedTeam) {
      setMessage("Select a team first.");
      return;
    }

    if (!canManageInvitations) {
      setMessage(
        "You are not allowed to invite members."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setMessage("");
      setErrorMessage("");

      const response = await apiClient.post(
        `/teams/${selectedTeamId}/invitation`,
        { email: email }
      );

      const invitationData =
        response.data?.invitationCode ??
        response.data;

      const code =
        typeof invitationData === "object"
          ? invitationData.code
          : invitationData;

      setShowInviteMember(false);

      await refreshInvitations(
        selectedTeamId
      );

      setMessage(
        `Invitation created successfully. Share this code: ${code}`
      );
    } catch (error) {
      setMessage(
        error.message ||
        "Failed to generate invitation."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Join team
  // --------------------------------------------------

  const handleJoinTeam = async (event) => {
    event.preventDefault();

    const trimmedCode = joinCode.trim();

    if (!trimmedCode) {
      setMessage(
        "Invitation code is required."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setMessage("");
      setErrorMessage("");

      const response = await apiClient.post(
        `/teams/invitations/${encodeURIComponent(
          trimmedCode
        )}/accept`
      );

      const memberData =
        response.data?.member ??
        response.data;

      const joinedTeamId =
        memberData?.team?._id ||
        memberData?.team?.id ||
        memberData?.team;

      setJoinCode("");
      setShowJoinTeam(false);

      setMessage(
        "You have successfully joined the team!"
      );

      const updatedTeams =
        await refreshTeams();

      if (joinedTeamId) {
        setSelectedTeamId(
          joinedTeamId
        );
      } else if (updatedTeams.length > 0) {
        setSelectedTeamId(
          updatedTeams[0]._id ||
          updatedTeams[0].id
        );
      }
    } catch (error) {
      setMessage(
        error.message ||
        "Failed to join team. The code may be invalid or expired."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Copy invitation code
  // --------------------------------------------------

  const handleCopyCode = async (code) => {
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);

      setCopiedCode(code);

      setTimeout(() => {
        setCopiedCode("");
      }, 2000);
    } catch {
      setCopiedCode(code);

      setTimeout(() => {
        setCopiedCode("");
      }, 2000);
    }
  };

  // --------------------------------------------------
  // Remove member
  // --------------------------------------------------


  const initiateRemoveMember = (member) => {
    if (!selectedTeam) return;

    if (member.role === "OWNER") {
      setMessage("The team owner cannot be removed.");
      return;
    }

    if (currentUserRole === "ADMIN" && member.role !== "MEMBER") {
      setMessage("Admins can only remove members.");
      return;
    }

    if (currentUserRole !== "OWNER" && currentUserRole !== "ADMIN") {
      setMessage("You are not allowed to remove members.");
      return;
    }
    setMemberToRemove(member);
  }

  const executeRemoveMember = async () => {
    if (!memberToRemove || !selectedTeamId) return;

    const memberUserId =
      memberToRemove.userData?.id ||
      memberToRemove.user?._id ||
      memberToRemove.user?.id ||
      memberToRemove.user;

    try {
      setMessage("");
      setErrorMessage("");

      setIsDeletingMember(true);

      await apiClient.delete(`/teams/${selectedTeamId}/members/${memberUserId}`);

      setMessage(`${memberToRemove.userData?.name || "Member"} was removed from the team.`);
      await refreshMembers(selectedTeamId);

    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || error.message || "Failed to remove member."
      );
    } finally {
      // Always close the modal when done, whether it succeeded or failed
      setMemberToRemove(null);
      setIsDeletingMember(false);
    }
  }
  const handleUpdateMemberRole = async (member, role) => {
    if (!selectedTeam || !role || role === member.role) {
      return;
    }

    if (!canManageTeam || member.role === "OWNER") {
      setMessage(
        "You are not allowed to change this member's role."
      );
      return;
    }

    const memberUserId =
      member.userData?.id ||
      member.user?._id ||
      member.user?.id ||
      member.user;

    if (!memberUserId) {
      setErrorMessage("Could not identify this team member.");
      return;
    }

    try {
      setUpdatingMemberId(memberUserId);
      setMessage("");
      setErrorMessage("");

      await apiClient.patch(
        `/teams/${selectedTeamId}/members/${memberUserId}`,
        { role }
      );

      setMessage(
        `${member.userData?.name || "Member"}'s role was updated to ${role}.`
      );

      await refreshMembers(selectedTeamId);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Failed to update member role."
      );

      await refreshMembers(selectedTeamId);
    } finally {
      setUpdatingMemberId(null);
    }
  };


  const initiateLeaveTeam = () => {
    if (!selectedTeam || !currentUserRole) return;

    if (currentUserRole === "OWNER") {
      setMessage("The team owner cannot leave the team.");
      return;
    }

    setShowLeaveModal(true);
  };

  const executeLeaveTeam = async () => {

    try {
      setLeavingTeam(true);
      setMessage("");
      setErrorMessage("");

      await apiClient.delete(
        `/teams/${selectedTeamId}/members/me`
      );

      setMessage(`You left ${selectedTeam.name}.`);

      setTeamMembers([]);
      setInvitations([]);

      const updatedTeams = await refreshTeams();

      const nextTeam = updatedTeams.find(
        (team) => (team._id || team.id) !== selectedTeamId
      );

      setSelectedTeamId(
        nextTeam ? nextTeam._id || nextTeam.id : null
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Failed to leave the team."
      );
    } finally {
      setLeavingTeam(false);
      setShowLeaveModal(false);
    }

  };



  // --------------------------------------------------
  // Select team
  // --------------------------------------------------

  const handleSelectTeam = (teamId) => {
    setSelectedTeamId(teamId);
    setMessage("");
    setErrorMessage("");
  };

  // --------------------------------------------------
  // Loading
  // --------------------------------------------------

  if (loading) {
    return (
      <PageLoader message="Loading teams..." />
    );
  }

  return (
    <div className="space-y-8 pb-10">

      {/* ==================================================
          PAGE HEADER
      ================================================== */}

      <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-white shadow-sm sm:p-8">
        <div className="relative z-10">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Users size={22} />
          </div>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-1 text-sm font-medium text-blue-100">
                Workspace management
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Your Teams
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
                Create teams, invite members, and manage
                collaboration from one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowJoinTeam(true);
                  setJoinCode("");
                  setMessage("");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <LogIn size={17} />
                Join Team
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowCreateTeam(true);
                  setTeamName("");
                  setMessage("");
                  setErrorMessage("");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                <Plus size={17} />
                Create Team
              </button>
            </div>
          </div>
        </div>

        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 right-24 h-72 w-72 rounded-full bg-indigo-400/10" />
      </div>

      {/* ==================================================
          SUCCESS / INFO MESSAGE
      ================================================== */}

      {message && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          <Sparkles
            size={18}
            className="mt-0.5 shrink-0"
          />

          <p>{message}</p>
        </div>
      )}

      {/* ==================================================
          ERROR MESSAGE
      ================================================== */}

      {errorMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <p>{errorMessage}</p>

          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="ml-auto rounded-md p-1 hover:bg-rose-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ==================================================
          TEAM LIST
      ================================================== */}

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Your teams
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Select a team to manage its members and invitations.
            </p>
          </div>

          {teams.length > 0 && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
              {teams.length}{" "}
              {teams.length === 1
                ? "team"
                : "teams"}
            </span>
          )}
        </div>

        {teams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Users size={26} />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-gray-900">
              No teams yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              Create your first team or join an existing
              team using an invitation code.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowJoinTeam(true);
                  setJoinCode("");
                  setMessage("");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <LogIn size={17} />
                Join with Code
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowCreateTeam(true);
                  setTeamName("");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus size={17} />
                Create your first team
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {teams.map((team) => {
              const teamId =
                team._id || team.id;

              const isSelected =
                teamId === selectedTeamId;

              return (
                <button
                  key={teamId}
                  type="button"
                  onClick={() =>
                    handleSelectTeam(teamId)
                  }
                  className={`group relative overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-sm transition-all duration-200 ${isSelected
                    ? "border-blue-500 ring-2 ring-blue-100"
                    : "border-gray-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                    }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${isSelected
                        ? "bg-blue-600 text-white"
                        : "bg-blue-50 text-blue-700"
                        }`}
                    >
                      {getInitials(team.name)}
                    </div>

                    {isSelected && (
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
                        Selected
                      </span>
                    )}
                  </div>

                  <h3 className="mt-5 truncate text-base font-bold text-gray-900">
                    {team.name}
                  </h3>

                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                    <CalendarDays size={14} />

                    <span>
                      Created{" "}
                      {formatDate(
                        team.createdAt
                      )}
                    </span>
                  </div>

                  <div
                    className={`absolute bottom-0 left-0 h-1 w-full transition ${isSelected
                      ? "bg-blue-600"
                      : "bg-transparent group-hover:bg-blue-200"
                      }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================================================
          SELECTED TEAM
      ================================================== */}

      {selectedTeam && (
        <>
          {/* Team overview */}
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 bg-gray-50/70 p-6 sm:p-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-lg font-bold text-white shadow-sm">
                    {getInitials(
                      selectedTeam.name
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                      Selected team
                    </p>

                    <h2 className="mt-1 truncate text-2xl font-bold text-gray-900">
                      {selectedTeam.name}
                      
                    </h2>
                    {isArchived && (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                          Archived
                        </span>
                      )}

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
                      <span>Your role:</span>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-bold ${getRoleStyle(
                          currentUserRole
                        )}`}
                      >
                        {currentUserRole ||
                          "MEMBER"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {canManageTeam && (
                    <button
                      type="button"
                      onClick={openEditTeam}
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Pencil size={16} />
                      Edit Team
                    </button>
                  )}

                  {canManageInvitations && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowInviteMember(true);
                        setMessage("");
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                      <UserPlus size={17} />
                      Invite Member
                    </button>
                  )}

                  {isOwner && (
                    isArchived ? (
                      <button onClick={handleUnarchiveTeam}>
                        Unarchive Team
                      </button>
                    ) : (
                      <button onClick={handleArchiveTeam}>
                        Archive Team
                      </button>
                    )
                  )}

                  {currentUserRole && currentUserRole !== "OWNER" && (
                    <button
                      type="button"
                      onClick={initiateLeaveTeam}
                      disabled={leavingTeam}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LogIn size={16} className="rotate-180" />
                      {leavingTeam ? "Leaving..." : "Leave Team"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-gray-100 sm:grid-cols-3">
              <div className="p-5">
                <p className="text-xs font-medium text-gray-500">
                  Members
                </p>

                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {selectedTeamMembers.length}
                </p>
              </div>

              <div className="p-5">
                <p className="text-xs font-medium text-gray-500">
                  Invitations
                </p>

                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {selectedTeamInvitations.length}
                </p>
              </div>

              <div className="hidden p-5 sm:block">
                <p className="text-xs font-medium text-gray-500">
                  Created
                </p>

                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatDate(
                    selectedTeam.createdAt
                  )}
                </p>
              </div>
            </div>
          </section>

          {/* ==================================================
              MEMBERS
          ================================================== */}

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Team Members
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  People who currently belong to{" "}
                  <span className="font-medium text-gray-700">
                    {selectedTeam.name}
                  </span>
                  .
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                <Users size={18} />
              </div>
            </div>

            {membersLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="animate-pulse rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-gray-200" />

                      <div className="flex-1">
                        <div className="h-3 w-32 rounded bg-gray-200" />
                        <div className="mt-2 h-3 w-48 rounded bg-gray-100" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : selectedTeamMembers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 py-10 text-center">
                <Users
                  size={24}
                  className="mx-auto text-gray-400"
                />

                <p className="mt-3 text-sm font-medium text-gray-700">
                  No active members
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedTeamMembers.map(
                  (member) => {
                    const user =
                      member.userData;

                    const canRemove =
                      member.role !== "OWNER" &&
                      (currentUserRole ===
                        "OWNER" ||
                        (currentUserRole ===
                          "ADMIN" &&
                          member.role ===
                          "MEMBER"));

                    return (
                      <div
                        key={member.id}
                        className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-gray-200 hover:bg-gray-50/60 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${getAvatarColor(
                              user.name
                            )}`}
                          >
                            {getInitials(
                              user.name
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-semibold text-gray-900">
                                {user.name}
                              </p>

                              {member.role ===
                                "OWNER" && (
                                  <Crown
                                    size={14}
                                    className="text-amber-500"
                                  />
                                )}
                            </div>

                            <p className="truncate text-sm text-gray-500">
                              {user.email}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${getRoleStyle(
                              member.role
                            )}`}
                          >
                            {member.role}
                          </span>

                          {canRemove && (
                            <button
                              type="button"
                              onClick={() =>
                                initiateRemoveMember(
                                  member
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                            >
                              <Trash2
                                size={14}
                              />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </section>

          {/* ==================================================
              INVITATIONS
          ================================================== */}

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Pending Invitations
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Active invitation codes for{" "}
                  <span className="font-medium text-gray-700">
                    {selectedTeam.name}
                  </span>
                  .
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <UserPlus size={18} />
              </div>
            </div>

            {invitationsLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-20 rounded-xl bg-gray-100" />
                <div className="h-20 rounded-xl bg-gray-100" />
              </div>
            ) : selectedTeamInvitations.length ===
              0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 py-10 text-center">
                <UserPlus
                  size={24}
                  className="mx-auto text-gray-400"
                />

                <p className="mt-3 text-sm font-medium text-gray-700">
                  No active invitations
                </p>

                {canManageInvitations && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowInviteMember(true)
                    }
                    className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Generate an invitation
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {selectedTeamInvitations.map(
                  (invitation) => {
                    const invitationId =
                      invitation._id ||
                      invitation.id;

                    const isCopied =
                      copiedCode ===
                      invitation.code;

                    return (
                      <div
                        key={invitationId}
                        className="rounded-xl border border-gray-100 bg-gray-50/70 p-4"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-sm font-bold tracking-wide text-gray-900">
                                {invitation.code}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCode(
                                    invitation.code
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100"
                              >
                                {isCopied ? (
                                  <>
                                    <Check
                                      size={14}
                                    />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy
                                      size={14}
                                    />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>

                            <p className="mt-2 text-xs text-gray-500">
                              Grants{" "}
                              <span className="font-semibold text-gray-700">
                                Member
                              </span>{" "}
                              role upon acceptance.
                            </p>
                          </div>

                          <div className="text-left lg:text-right">
                            <p className="text-xs text-gray-500">
                              Expires
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-700">
                              {formatDateTime(
                                invitation.expiresAt
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* ==================================================
          JOIN TEAM MODAL
      ================================================== */}

      {showJoinTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-100 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <LogIn size={19} />
                  </div>

                  <h2 className="text-xl font-bold text-gray-900">
                    Join a Team
                  </h2>

                  <p className="mt-1 text-sm leading-5 text-gray-500">
                    Enter the invitation code shared
                    by a team owner or admin.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowJoinTeam(false);
                    setJoinCode("");
                  }}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleJoinTeam}
              className="space-y-5 p-6"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Invitation Code
                </label>

                <input
                  type="text"
                  value={joinCode}
                  onChange={(event) =>
                    setJoinCode(
                      event.target.value
                    )
                  }
                  placeholder="Paste your invitation code"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 font-mono text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  autoFocus
                  required
                />

                <p className="mt-2 text-xs text-gray-500">
                  Invitation codes expire 24 hours after
                  they are created.
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setShowJoinTeam(false);
                    setJoinCode("");
                  }}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !joinCode.trim()
                  }
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Joining..."
                    : "Join Team"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          CREATE TEAM MODAL
      ================================================== */}

      {showCreateTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-100 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Plus size={19} />
                  </div>

                  <h2 className="text-xl font-bold text-gray-900">
                    Create Team
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Create a new team for your projects
                    and collaboration.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowCreateTeam(false);
                    setTeamName("");
                    setErrorMessage("");
                    setMessage("");
                  }}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleCreateTeam}
              className="space-y-5 p-6"
            >

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Team name
                </label>

                <input
                  type="text"
                  value={teamName}
                  onChange={(event) => {
                    setTeamName(
                      event.target.value
                    );
                    setErrorMessage("");
                  }
                  }
                  placeholder="e.g. Marketing Team"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  autoFocus
                  required
                />
                {errorMessage && (
                  <p className="mt-2 text-sm text-red-600">
                    {errorMessage}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setShowCreateTeam(false);
                    setTeamName("");
                    setErrorMessage("");
                    setMessage("");
                  }}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Creating..."
                    : "Create Team"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          EDIT TEAM MODAL
      ================================================== */}

      {showEditTeam && selectedTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-100 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Pencil size={18} />
                  </div>

                  <h2 className="text-xl font-bold text-gray-900">
                    Edit Team
                  </h2>

                  <p className="mt-1 text-sm leading-5 text-gray-500">
                    Update the name of your team.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setShowEditTeam(false);
                    setEditTeamName("");
                    setErrorMessage("");
                  }}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleUpdateTeam}
              className="space-y-5 p-6"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Team name
                </label>

                <input
                  type="text"
                  value={editTeamName}
                  onChange={(event) =>
                    setEditTeamName(
                      event.target.value
                    )
                  }
                  placeholder="Enter team name"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  autoFocus
                  required
                />

                {errorMessage && (
                  <p className="p-3 text-sm text-red-700">
                    {errorMessage}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <div className="flex gap-3">
                  <Shield
                    size={18}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />

                  <p className="text-xs leading-5 text-blue-700">
                    Only team owners and administrators
                    can change the team name.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setShowEditTeam(false);
                    setEditTeamName("");
                    setErrorMessage("");
                  }}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !editTeamName.trim()
                  }
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          INVITE MEMBER MODAL
      ================================================== */}

      {showInviteMember && selectedTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-100 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <UserPlus size={18} />
                  </div>

                  <h2 className="text-xl font-bold text-gray-900">
                    Invite Member
                  </h2>

                  <p className="mt-1 text-sm leading-5 text-gray-500">
                    Send invitaion link via email for{" "}
                    <span className="font-medium text-gray-700">
                      {selectedTeam.name}
                    </span>
                    .
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    setShowInviteMember(false)
                  }
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleInviteMember}
              className="space-y-5 p-6"
            >
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <div className="flex gap-3">
                  <UserPlus
                    size={18}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />

                  <div>
                    <p className="text-sm font-semibold text-blue-900">
                      How invitations work
                    </p>

                    <ul className="mt-2 space-y-1.5 text-xs leading-5 text-blue-700">
                      <li>
                        • Email address is required.
                      </li>
                      <li>
                        • The link expires after 24 hours.
                      </li>
                      <li>
                        • Anyone with the code can join
                        as a Member.
                      </li>

                    </ul>
                  </div>
                </div>
              </div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="colleague@example.com"
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  required
                />
              </div>

              <div className="flex justify-end gap-3">

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    setShowInviteMember(false)
                  }
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Sending..."
                    : "Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* You might need to import { AlertTriangle } from 'lucide-react' at the top */}
      {memberToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Remove Team Member</h2>
            </div>

            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to remove <span className="font-semibold text-gray-900">{memberToRemove.userData?.name || "this member"}</span> from <span className="font-semibold text-gray-900">{selectedTeam?.name}</span>? They will immediately lose access to all team projects and data. This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setMemberToRemove(null)}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={executeRemoveMember}
                disabled={isDeletingMember}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                {isDeletingMember ? "Removing..." : "Yes, Remove Member"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* You may need to import { LogOut } from 'lucide-react' */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100">
                <LogOut className="h-5 w-5 text-orange-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Leave Team</h2>
            </div>

            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to leave <span className="font-semibold text-gray-900">{selectedTeam?.name}</span>? You will immediately lose access to all team projects, tasks, and data.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowLeaveModal(false)}
                disabled={leavingTeam}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={executeLeaveTeam}
                disabled={leavingTeam}
                className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50 flex items-center gap-2"
              >
                {leavingTeam ? "Leaving..." : "Yes, Leave Team"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Team;