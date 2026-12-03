import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  CalendarDays,
  Lock,
  LogIn,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import apiClient from "../api/client";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import PageHeader from "../components/ui/PageHeader";
import PageLoader from "../components/ui/PageLoader";
import RoleBadge from "../components/ui/RoleBadge";
import StatusBadge from "../components/ui/StatusBadge";
import TeamInvitationsSection from "../components/teams/TeamInvitationsSection";
import TeamMembersSection from "../components/teams/TeamMembersSection";
import {
  CreateTeamModal,
  DeleteTeamModal,
  EditTeamModal,
  InviteMemberModal,
  JoinTeamModal,
  TransferOwnershipModal,
} from "../components/teams/TeamModals";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { getInitials } from "../utils/avatarHelpers";

const SELECTED_TEAM_KEY = "selectedTeamId";

const formatDate = (date) => {
  if (!date) return "-";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleDateString();
};

const persistSelectedTeamId = (teamId) => {
  if (teamId) {
    localStorage.setItem(SELECTED_TEAM_KEY, teamId);
  } else {
    localStorage.removeItem(SELECTED_TEAM_KEY);
  }
};

const Team = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const currentUserId = currentUser?.id || currentUser?._id || null;

  const [teams, setTeams] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);

  const [selectedTeamId, setSelectedTeamId] = useState(
    () => localStorage.getItem(SELECTED_TEAM_KEY) || null
  );

  const [loading, setLoading] = useState(true);
  const [loadedMembersTeamId, setLoadedMembersTeamId] = useState(null);
  const [loadedInvitationsTeamId, setLoadedInvitationsTeamId] = useState(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [modalError, setModalError] = useState("");

  // Modals & confirmations
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showEditTeam, setShowEditTeam] = useState(false);
  const [showInviteMember, setShowInviteMember] = useState(false);
  const [showJoinTeam, setShowJoinTeam] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [showUnarchiveConfirm, setShowUnarchiveConfirm] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  const [memberToRemove, setMemberToRemove] = useState(null);
  const [invitationToCancel, setInvitationToCancel] = useState(null);

  // Form & action state
  const [teamName, setTeamName] = useState("");
  const [editTeamName, setEditTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");

  const [updatingMemberId, setUpdatingMemberId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [copiedInvitationId, setCopiedInvitationId] = useState("");
  const [copiedCodeInvitationId, setCopiedCodeInvitationId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectTeam = useCallback((teamId) => {
    setSelectedTeamId(teamId || null);
    persistSelectedTeamId(teamId || null);
  }, []);

  const refreshTeams = useCallback(
    async (preferredTeamId = null) => {
      try {
        const res = await apiClient.get("/teams");
        const teamPayload = res?.data?.teams ?? res?.data ?? [];
        const fetchedTeams = Array.isArray(teamPayload) ? teamPayload : [];

        setTeams(fetchedTeams);

        if (fetchedTeams.length === 0) {
          selectTeam(null);
          return fetchedTeams;
        }

        const candidateId = preferredTeamId || localStorage.getItem(SELECTED_TEAM_KEY);
        const match = fetchedTeams.find((t) => (t._id || t.id) === candidateId);
        const nextId = match
          ? match._id || match.id
          : fetchedTeams[0]._id || fetchedTeams[0].id;
        selectTeam(nextId);

        return fetchedTeams;
      } catch (error) {
        setErrorMessage(error.message || "Failed to load teams.");
        return [];
      }
    },
    [selectTeam]
  );

  useEffect(() => {
    let isMounted = true;
    const loadInitialData = async () => {
      setLoading(true);
      await refreshTeams();
      if (isMounted) setLoading(false);
    };
    loadInitialData();
    return () => {
      isMounted = false;
    };
  }, [refreshTeams]);

  const selectedTeam = useMemo(() => {
    return teams.find((team) => (team._id || team.id) === selectedTeamId) || null;
  }, [teams, selectedTeamId]);

  const selectedTeamRoleFromList = selectedTeam?.myRole || null;

  const refreshMembers = useCallback(async (teamId) => {
    if (!teamId) return;
    try {
      const response = await apiClient.get(`/teams/${teamId}/members`);
      const membersPayload = response.data?.members ?? response.data ?? [];
      setTeamMembers(Array.isArray(membersPayload) ? membersPayload : []);
    } catch (error) {
      setErrorMessage(error.message || "Failed to load team members.");
      setTeamMembers([]);
    } finally {
      setLoadedMembersTeamId(teamId);
    }
  }, []);

  const refreshInvitations = useCallback(async (teamId, allowed) => {
    if (!teamId || !allowed) return;
    try {
      const response = await apiClient.get(`/teams/${teamId}/invitations`);
      const invitationPayload = response.data?.invitations ?? response.data ?? [];
      setInvitations(Array.isArray(invitationPayload) ? invitationPayload : []);
    } catch (error) {
      if (error.status !== 403) {
        setErrorMessage(error.message || "Failed to load invitations.");
      }
      setInvitations([]);
    } finally {
      setLoadedInvitationsTeamId(teamId);
    }
  }, []);

  const membersLoading = Boolean(selectedTeamId && loadedMembersTeamId !== selectedTeamId);
  const invitationsLoading = Boolean(
    selectedTeamId &&
      (selectedTeamRoleFromList === "OWNER" || selectedTeamRoleFromList === "ADMIN") &&
      loadedInvitationsTeamId !== selectedTeamId
  );

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    let cancelled = false;
    const canViewInvites =
      selectedTeamRoleFromList === "OWNER" || selectedTeamRoleFromList === "ADMIN";

    Promise.resolve().then(() => {
      if (cancelled) return;
      refreshMembers(selectedTeamId);
      if (canViewInvites) {
        refreshInvitations(selectedTeamId, true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedTeamId, selectedTeamRoleFromList, refreshMembers, refreshInvitations]);

  const visibleMembers = useMemo(
    () => (selectedTeamId ? teamMembers : []),
    [selectedTeamId, teamMembers]
  );

  const currentMembership = useMemo(() => {
    if (!currentUserId || !visibleMembers.length) return null;

    return visibleMembers.find((member) => {
      const memberUserId = member.user?._id || member.user?.id || member.user;
      return (
        memberUserId?.toString() === currentUserId.toString() && member.leftAt === null
      );
    });
  }, [visibleMembers, currentUserId]);

  const currentUserRole = currentMembership?.role || selectedTeamRoleFromList || null;
  const isOwner = currentUserRole === "OWNER";
  const canManageTeam = currentUserRole === "OWNER" || currentUserRole === "ADMIN";
  const canManageInvitations = canManageTeam;
  const isArchived = Boolean(selectedTeam?.archivedAt);

  const selectedTeamMembers = useMemo(() => {
    return visibleMembers
      .filter((member) => member.leftAt === null)
      .map((member) => {
        const userObj =
          typeof member.user === "object" && member.user !== null
            ? member.user
            : { _id: member.user, name: "Team Member", email: "" };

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
  }, [visibleMembers]);

  const transferEligibleMembers = useMemo(() => {
    return selectedTeamMembers.filter(
      (member) =>
        member.role !== "OWNER" &&
        member.userData.id?.toString() !== currentUserId?.toString()
    );
  }, [selectedTeamMembers, currentUserId]);

  const selectedTeamInvitations = useMemo(() => {
    if (!selectedTeamId || !canManageInvitations) return [];
    const now = new Date();

    return invitations.filter((invitation) => {
      const invitationTeamId =
        invitation.team?._id || invitation.team?.id || invitation.team;
      const matchesTeam =
        !invitationTeamId || invitationTeamId.toString() === selectedTeamId.toString();
      const isPending =
        (invitation.status ? invitation.status === "PENDING" : true) &&
        invitation.acceptedAt === null &&
        !invitation.cancelledAt;
      const notExpired = !invitation.expiresAt || new Date(invitation.expiresAt) > now;
      return matchesTeam && isPending && notExpired;
    });
  }, [invitations, selectedTeamId, canManageInvitations]);

  // --------------------------------------------------
  // Handlers
  // --------------------------------------------------

  const handleCreateTeam = async (event) => {
    event.preventDefault();
    const trimmedName = teamName.trim();
    if (!trimmedName) {
      setModalError("Team name is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");
      setErrorMessage("");

      const response = await apiClient.post("/teams", { name: trimmedName });
      const newTeam = response.data?.team;
      const newTeamId = newTeam?._id || newTeam?.id;

      setTeamName("");
      setShowCreateTeam(false);
      showToast({ type: "success", message: `"${trimmedName}" was created successfully.` });
      await refreshTeams(newTeamId);
    } catch (error) {
      setModalError(error.message || "Failed to create team.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditTeam = () => {
    if (!selectedTeam || isArchived) return;
    if (!canManageTeam) {
      setErrorMessage("Only the team owner or admin can edit the team.");
      return;
    }
    setEditTeamName(selectedTeam.name || "");
    setModalError("");
    setErrorMessage("");
    setShowEditTeam(true);
  };

  const handleUpdateTeam = async (event) => {
    event.preventDefault();
    if (!selectedTeam || isArchived) return;

    const trimmedName = editTeamName.trim();
    if (!trimmedName) {
      setModalError("Team name is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");
      setErrorMessage("");

      const teamId = selectedTeam._id || selectedTeam.id;
      const response = await apiClient.patch(`/teams/${teamId}`, { name: trimmedName });
      const updatedTeam = response.data?.team ?? response.data;

      setTeams((prev) =>
        prev.map((team) =>
          (team._id || team.id) === teamId
            ? { ...team, ...(updatedTeam?.team || updatedTeam), name: trimmedName }
            : team
        )
      );

      setEditTeamName("");
      setShowEditTeam(false);
      showToast({ type: "success", message: `Team renamed to "${trimmedName}".` });
    } catch (error) {
      setModalError(error.message || "Failed to update team. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeArchiveTeam = async () => {
    if (!selectedTeam || !isOwner) return;
    try {
      setErrorMessage("");
      const teamId = selectedTeam._id || selectedTeam.id;
      const response = await apiClient.patch(`/teams/${teamId}/archive`);
      const archivedTeam = response.data?.team;

      setTeams((prev) =>
        prev.map((team) =>
          (team._id || team.id) === (archivedTeam._id || teamId)
            ? { ...team, archivedAt: archivedTeam.archivedAt }
            : team
        )
      );
      showToast({
        type: "success",
        message: `"${selectedTeam.name}" has been archived and is now read-only.`,
      });
    } catch (error) {
      setErrorMessage(error.message || "Failed to archive team.");
    }
  };

  const executeUnarchiveTeam = async () => {
    if (!selectedTeam || !isOwner) return;
    try {
      setErrorMessage("");
      const teamId = selectedTeam._id || selectedTeam.id;
      const response = await apiClient.patch(`/teams/${teamId}/unarchive`);
      const unarchivedTeam = response.data?.team;

      setTeams((prev) =>
        prev.map((team) =>
          (team._id || team.id) === (unarchivedTeam._id || teamId)
            ? { ...team, archivedAt: null }
            : team
        )
      );
      showToast({ type: "success", message: `"${selectedTeam.name}" has been unarchived.` });
    } catch (error) {
      setErrorMessage(error.message || "Failed to unarchive team.");
    }
  };

  const handleInviteMember = async (event) => {
    event.preventDefault();
    if (!selectedTeam || !canManageInvitations || isArchived) return;

    const normalizedEmail = inviteEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setModalError("Email address is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");
      setErrorMessage("");

      const response = await apiClient.post(`/teams/${selectedTeamId}/invitation`, {
        email: normalizedEmail,
      });

      const emailSent = response?.data?.emailSent === true;
      const fallbackMessage = response?.data?.message || response?.message;

      setInviteEmail("");
      setShowInviteMember(false);
      await refreshInvitations(selectedTeamId, true);

      if (emailSent) {
        showToast({ type: "success", message: `Invitation sent to ${normalizedEmail}.` });
      } else {
        showToast({
          type: "warning",
          message:
            fallbackMessage ||
            `Invitation saved for ${normalizedEmail}, but email could not be sent. Share the invite link or code manually.`,
        });
      }
    } catch (error) {
      setModalError(error.message || "Failed to send invitation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeCancelInvitation = async () => {
    if (!invitationToCancel || !selectedTeamId || isArchived) return;
    const invitationId = invitationToCancel._id || invitationToCancel.id;

    try {
      setCancellingId(invitationId);
      setErrorMessage("");

      await apiClient.delete(`/teams/${selectedTeamId}/invitations/${invitationId}`);
      showToast({
        type: "success",
        message: `Invitation for ${invitationToCancel.email} was cancelled.`,
      });
      await refreshInvitations(selectedTeamId, true);
    } catch (error) {
      setErrorMessage(error.message || "Failed to cancel invitation.");
    } finally {
      setCancellingId(null);
      setInvitationToCancel(null);
    }
  };

  const handleCopyInviteLink = async (invitation) => {
    const invitationId = invitation._id || invitation.id;
    if (!invitation?.code) return;

    const inviteUrl = `${window.location.origin}/join?code=${encodeURIComponent(
      invitation.code
    )}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Clipboard API may fail in restricted contexts; still provide visual feedback
    }
    setCopiedInvitationId(invitationId);
    setTimeout(() => setCopiedInvitationId(""), 2000);
  };

  const handleCopyInviteCode = async (invitation) => {
    const invitationId = invitation._id || invitation.id;
    if (!invitation?.code) return;

    try {
      await navigator.clipboard.writeText(invitation.code);
    } catch {
      // Clipboard API may fail in restricted contexts; still provide visual feedback
    }
    setCopiedCodeInvitationId(invitationId);
    setTimeout(() => setCopiedCodeInvitationId(""), 2000);
  };

  const handleJoinTeam = async (event) => {
    event.preventDefault();
    const trimmedCode = joinCode.trim();
    if (!trimmedCode) {
      setModalError("Invitation code is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");
      setErrorMessage("");

      const response = await apiClient.post(
        `/teams/invitations/${encodeURIComponent(trimmedCode)}/accept`
      );
      const memberData = response.data?.member ?? response.data;
      const joinedTeamId =
        memberData?.team?._id || memberData?.team?.id || memberData?.team;

      setJoinCode("");
      setShowJoinTeam(false);
      showToast({ type: "success", message: "You have successfully joined the team!" });
      await refreshTeams(joinedTeamId);
    } catch (error) {
      setModalError(
        error.message || "Failed to join team. The code may be invalid or expired."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateMemberRole = async (member, role) => {
    if (!selectedTeam || isArchived || !role || role === member.role) return;

    if (!isOwner || member.role === "OWNER") {
      setErrorMessage("Only the team owner can change member roles.");
      return;
    }

    const memberUserId =
      member.userData?.id || member.user?._id || member.user?.id || member.user;
    if (!memberUserId) {
      setErrorMessage("Could not identify this team member.");
      return;
    }

    try {
      setUpdatingMemberId(memberUserId);
      setErrorMessage("");

      await apiClient.patch(`/teams/${selectedTeamId}/members/${memberUserId}`, { role });
      showToast({
        type: "success",
        message: `${member.userData?.name || "Member"}'s role was updated to ${role}.`,
      });
      await refreshMembers(selectedTeamId);
    } catch (error) {
      setErrorMessage(error.message || "Failed to update member role.");
      await refreshMembers(selectedTeamId);
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const initiateRemoveMember = (member) => {
    if (!selectedTeam || isArchived) return;
    if (member.role === "OWNER") {
      setErrorMessage("The team owner cannot be removed.");
      return;
    }
    if (currentUserRole === "ADMIN" && member.role !== "MEMBER") {
      setErrorMessage("Admins can only remove ordinary members.");
      return;
    }
    if (!canManageTeam) {
      setErrorMessage("You are not allowed to remove members.");
      return;
    }
    setMemberToRemove(member);
  };

  const executeRemoveMember = async () => {
    if (!memberToRemove || !selectedTeamId) return;
    const memberUserId =
      memberToRemove.userData?.id ||
      memberToRemove.user?._id ||
      memberToRemove.user?.id ||
      memberToRemove.user;

    try {
      setErrorMessage("");
      await apiClient.delete(`/teams/${selectedTeamId}/members/${memberUserId}`);
      showToast({
        type: "success",
        message: `${memberToRemove.userData?.name || "Member"} was removed from the team.`,
      });
      await refreshMembers(selectedTeamId);
    } catch (error) {
      setErrorMessage(error.message || "Failed to remove member.");
    } finally {
      setMemberToRemove(null);
    }
  };

  const initiateLeaveTeam = () => {
    if (!selectedTeam || !currentUserRole || isArchived) return;
    if (currentUserRole === "OWNER") {
      setErrorMessage("As the owner, transfer ownership to another member before leaving.");
      return;
    }
    setShowLeaveModal(true);
  };

  const executeLeaveTeam = async () => {
    if (!selectedTeamId) return;
    try {
      setErrorMessage("");
      const departedName = selectedTeam?.name || "the team";
      const departedId = selectedTeamId;

      await apiClient.delete(`/teams/${departedId}/members/me`);

      setTeamMembers([]);
      setInvitations([]);
      persistSelectedTeamId(null);
      await refreshTeams();
      showToast({ type: "success", message: `You left ${departedName}.` });
    } catch (error) {
      setErrorMessage(error.message || "Failed to leave the team.");
    } finally {
      setShowLeaveModal(false);
    }
  };

  const handleTransferOwnership = async (event) => {
    event.preventDefault();
    if (!selectedTeam || !isOwner || isArchived || !transferTargetId || !transferConfirmed) {
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");
      setErrorMessage("");

      const teamId = selectedTeam._id || selectedTeam.id;
      await apiClient.post(`/teams/${teamId}/transfer-ownership`, {
        newOwnerId: transferTargetId,
      });

      const targetMember = transferEligibleMembers.find(
        (m) => m.userData.id?.toString() === transferTargetId.toString()
      );

      setShowTransferModal(false);
      setTransferTargetId("");
      setTransferConfirmed(false);
      setInvitations([]);

      await refreshTeams(teamId);
      await refreshMembers(teamId);

      showToast({
        type: "success",
        message: `Ownership transferred to ${targetMember?.userData?.name || "the selected member"}. Your role is now ADMIN.`,
      });
    } catch (error) {
      setModalError(error.message || "Failed to transfer ownership.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTeam = async (event) => {
    event.preventDefault();
    if (!selectedTeam || !isOwner) return;
    if (deleteConfirmName.trim() !== selectedTeam.name) {
      setModalError("Please type the exact team name to confirm permanent deletion.");
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");
      setErrorMessage("");

      const deletedTeamId = selectedTeam._id || selectedTeam.id;
      const deletedTeamName = selectedTeam.name;

      await apiClient.delete(`/teams/${deletedTeamId}`);

      setShowDeleteModal(false);
      setDeleteConfirmName("");
      setTeamMembers([]);
      setInvitations([]);
      persistSelectedTeamId(null);

      await refreshTeams();
      showToast({
        type: "success",
        message: `Team "${deletedTeamName}" was permanently deleted.`,
      });
    } catch (error) {
      setModalError(error.message || "Failed to delete team.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectTeam = (teamId) => {
    selectTeam(teamId);
    setErrorMessage("");
  };

  if (loading) {
    return <PageLoader message="Loading teams..." />;
  }

  return (
    <div className="space-y-6 pb-8">
      {/* PAGE HEADER */}
      <PageHeader
        title="Your Teams"
        description="Create teams, invite members, manage roles, and collaborate from one place."
        className="mb-2"
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                setJoinCode("");
                setModalError("");
                setShowJoinTeam(true);
              }}
            >
              <span className="inline-flex items-center gap-2">
                <LogIn className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Join Team</span>
              </span>
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => {
                setTeamName("");
                setModalError("");
                setShowCreateTeam(true);
              }}
            >
              <span className="inline-flex items-center gap-2">
                <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Create Team</span>
              </span>
            </Button>
          </>
        }
      />

      {/* ERROR BANNER */}
      {errorMessage && (
        <Alert
          variant="error"
          message={errorMessage}
          onDismiss={() => setErrorMessage("")}
        />
      )}

      {/* TEAM LIST */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Your teams</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a team to manage its members, roles, and settings.
            </p>
          </div>

          {teams.length > 0 && (
            <span className="shrink-0 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {teams.length} {teams.length === 1 ? "team" : "teams"}
            </span>
          )}
        </div>

        {teams.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
              <Users className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </div>

            <h3 className="mt-4 text-base font-semibold text-slate-900">No teams yet</h3>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-600">
              Create your first team or join an existing team using an invitation code.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  setJoinCode("");
                  setModalError("");
                  setShowJoinTeam(true);
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <LogIn className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Join with Code</span>
                </span>
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => {
                  setTeamName("");
                  setModalError("");
                  setShowCreateTeam(true);
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Create your first team</span>
                </span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {teams.map((team) => {
              const teamId = team._id || team.id;
              const isSelected = teamId === selectedTeamId;
              const teamArchived = Boolean(team.archivedAt);

              return (
                <button
                  key={teamId}
                  type="button"
                  onClick={() => handleSelectTeam(teamId)}
                  aria-pressed={isSelected}
                  className={`group relative overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-xs transition-all duration-200 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer ${
                    isSelected
                      ? "border-indigo-600 ring-2 ring-indigo-600/15 shadow-sm"
                      : "border-slate-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                        isSelected
                          ? "bg-indigo-600 text-white"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {getInitials(team.name)}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {teamArchived && <StatusBadge status="ARCHIVED" />}
                      {isSelected && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                          Selected
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-4 truncate text-base font-semibold text-slate-900">
                    {team.name}
                  </h3>

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden="true" />
                      <span>Created {formatDate(team.createdAt)}</span>
                    </div>
                    {team.myRole && <RoleBadge role={team.myRole} />}
                  </div>

                  <div
                    className={`absolute bottom-0 left-0 h-1 w-full transition ${
                      isSelected ? "bg-indigo-600" : "bg-transparent group-hover:bg-indigo-200"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* SELECTED TEAM */}
      {selectedTeam && (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 bg-slate-50/70 p-5 sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-xs">
                    {getInitials(selectedTeam.name)}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Selected team
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                      <h2 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
                        {selectedTeam.name}
                      </h2>
                      {isArchived && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          <Lock className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                          <span>Archived (Read-Only)</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span>Your role:</span>
                      <RoleBadge role={currentUserRole || "MEMBER"} />
                      {isOwner && !isArchived && (
                        <span className="text-xs text-slate-500">
                          • Transfer ownership before leaving
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {canManageTeam && !isArchived && (
                    <Button type="button" variant="secondary" size="sm" onClick={openEditTeam}>
                      <span className="inline-flex items-center gap-1.5">
                        <Pencil className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Edit Team</span>
                      </span>
                    </Button>
                  )}

                  {canManageInvitations && !isArchived && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setInviteEmail("");
                        setModalError("");
                        setShowInviteMember(true);
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <UserPlus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Invite Member</span>
                      </span>
                    </Button>
                  )}

                  {isOwner && !isArchived && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={transferEligibleMembers.length === 0}
                      title={
                        transferEligibleMembers.length === 0
                          ? "Invite at least one other active member before transferring ownership"
                          : "Transfer team ownership"
                      }
                      onClick={() => {
                        setTransferTargetId("");
                        setTransferConfirmed(false);
                        setModalError("");
                        setShowTransferModal(true);
                      }}
                      className="border-amber-200 text-amber-700 hover:bg-amber-50"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Transfer Ownership</span>
                      </span>
                    </Button>
                  )}

                  {isOwner &&
                    (isArchived ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowUnarchiveConfirm(true)}
                        className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <ArchiveRestore className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Unarchive Team</span>
                        </span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowArchiveConfirm(true)}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Archive className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Archive Team</span>
                        </span>
                      </Button>
                    ))}

                  {isOwner && (
                    <Button
                      type="button"
                      variant="destructiveOutline"
                      size="sm"
                      onClick={() => {
                        setDeleteConfirmName("");
                        setModalError("");
                        setShowDeleteModal(true);
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Delete Team</span>
                      </span>
                    </Button>
                  )}

                  {currentUserRole && currentUserRole !== "OWNER" && !isArchived && (
                    <Button
                      type="button"
                      variant="destructiveOutline"
                      size="sm"
                      onClick={initiateLeaveTeam}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <LogIn className="h-3.5 w-3.5 rotate-180" strokeWidth={2} aria-hidden="true" />
                        <span>Leave Team</span>
                      </span>
                    </Button>
                  )}
                </div>
              </div>

              {isArchived && (
                <Alert variant="warning" className="mt-4">
                  This team is archived and read-only. Team editing, invitations, role updates,
                  member removals, leaving, ownership transfer, and project/task/comment
                  mutations are disabled{" "}
                  {isOwner
                    ? "until you unarchive the team."
                    : "until the team owner unarchives the team."}
                </Alert>
              )}
            </div>

            <div
              className={`grid divide-y divide-slate-100 sm:divide-y-0 sm:divide-x ${
                canManageInvitations ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">Members</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {selectedTeamMembers.length}
                </p>
              </div>

              {canManageInvitations && (
                <div className="p-5">
                  <p className="text-xs font-medium text-slate-500">Pending Invitations</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {selectedTeamInvitations.length}
                  </p>
                </div>
              )}

              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">Created</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDate(selectedTeam.createdAt)}
                </p>
              </div>
            </div>
          </section>

          <TeamMembersSection
            selectedTeam={selectedTeam}
            members={selectedTeamMembers}
            membersLoading={membersLoading}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            isArchived={isArchived}
            updatingMemberId={updatingMemberId}
            onRoleChange={handleUpdateMemberRole}
            onRequestRemove={initiateRemoveMember}
          />

          {canManageInvitations && (
            <TeamInvitationsSection
              selectedTeam={selectedTeam}
              invitations={selectedTeamInvitations}
              invitationsLoading={invitationsLoading}
              isArchived={isArchived}
              copiedInvitationId={copiedInvitationId}
              copiedCodeInvitationId={copiedCodeInvitationId}
              cancellingId={cancellingId}
              onCopyInviteLink={handleCopyInviteLink}
              onCopyInviteCode={handleCopyInviteCode}
              onOpenInviteModal={() => {
                setInviteEmail("");
                setModalError("");
                setShowInviteMember(true);
              }}
              onRequestCancel={(inv) => setInvitationToCancel(inv)}
            />
          )}
        </>
      )}

      {/* MODALS */}
      <JoinTeamModal
        isOpen={showJoinTeam}
        joinCode={joinCode}
        onChangeJoinCode={(val) => {
          setJoinCode(val);
          setModalError("");
        }}
        error={modalError}
        isSubmitting={isSubmitting}
        onSubmit={handleJoinTeam}
        onClose={() => {
          setShowJoinTeam(false);
          setJoinCode("");
          setModalError("");
        }}
      />

      <CreateTeamModal
        isOpen={showCreateTeam}
        teamName={teamName}
        onChangeTeamName={(val) => {
          setTeamName(val);
          setModalError("");
        }}
        error={modalError}
        isSubmitting={isSubmitting}
        onSubmit={handleCreateTeam}
        onClose={() => {
          setShowCreateTeam(false);
          setTeamName("");
          setModalError("");
        }}
      />

      {selectedTeam && (
        <>
          <EditTeamModal
            isOpen={showEditTeam}
            teamName={editTeamName}
            onChangeTeamName={(val) => {
              setEditTeamName(val);
              setModalError("");
            }}
            error={modalError}
            isSubmitting={isSubmitting}
            onSubmit={handleUpdateTeam}
            onClose={() => {
              setShowEditTeam(false);
              setEditTeamName("");
              setModalError("");
            }}
          />

          <InviteMemberModal
            isOpen={showInviteMember}
            teamName={selectedTeam.name}
            email={inviteEmail}
            onChangeEmail={(val) => {
              setInviteEmail(val);
              setModalError("");
            }}
            error={modalError}
            isSubmitting={isSubmitting}
            onSubmit={handleInviteMember}
            onClose={() => {
              setShowInviteMember(false);
              setInviteEmail("");
              setModalError("");
            }}
          />

          <TransferOwnershipModal
            isOpen={showTransferModal}
            teamName={selectedTeam.name}
            eligibleMembers={transferEligibleMembers}
            selectedUserId={transferTargetId}
            onSelectUserId={(val) => {
              setTransferTargetId(val);
              setModalError("");
            }}
            confirmed={transferConfirmed}
            onToggleConfirmed={setTransferConfirmed}
            error={modalError}
            isSubmitting={isSubmitting}
            onSubmit={handleTransferOwnership}
            onClose={() => {
              setShowTransferModal(false);
              setTransferTargetId("");
              setTransferConfirmed(false);
              setModalError("");
            }}
          />

          <DeleteTeamModal
            isOpen={showDeleteModal}
            teamName={selectedTeam.name}
            confirmName={deleteConfirmName}
            onChangeConfirmName={(val) => {
              setDeleteConfirmName(val);
              setModalError("");
            }}
            error={modalError}
            isSubmitting={isSubmitting}
            onSubmit={handleDeleteTeam}
            onClose={() => {
              setShowDeleteModal(false);
              setDeleteConfirmName("");
              setModalError("");
            }}
          />
        </>
      )}

      {/* CONFIRMATION DIALOGS */}
      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={executeRemoveMember}
        title="Remove Team Member"
        message={`Remove ${memberToRemove?.userData?.name || "this member"} from ${
          selectedTeam?.name || "the team"
        }? Their incomplete tasks in this team will be unassigned, while completed tasks and history are preserved.`}
        confirmText="Remove Member"
        isDestructive={true}
      />

      <ConfirmDialog
        isOpen={showLeaveModal}
        onClose={() => setShowLeaveModal(false)}
        onConfirm={executeLeaveTeam}
        title="Leave Team"
        message={`Are you sure you want to leave ${
          selectedTeam?.name || "this team"
        }? You will lose access to its projects and tasks, and your incomplete tasks will be unassigned.`}
        confirmText="Leave Team"
        isDestructive={true}
      />

      <ConfirmDialog
        isOpen={Boolean(invitationToCancel)}
        onClose={() => setInvitationToCancel(null)}
        onConfirm={executeCancelInvitation}
        title="Cancel Invitation"
        message={`Cancel the pending invitation for ${invitationToCancel?.email || "this user"}? They will no longer be able to use that link to join.`}
        confirmText="Cancel Invitation"
        isDestructive={true}
      />

      <ConfirmDialog
        isOpen={showArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        onConfirm={executeArchiveTeam}
        title="Archive Team"
        message={`Archive "${selectedTeam?.name}"? The team will remain visible to members, but projects, tasks, comments, invitations, and membership changes will become read-only.`}
        confirmText="Archive Team"
        isDestructive={false}
      />

      <ConfirmDialog
        isOpen={showUnarchiveConfirm}
        onClose={() => setShowUnarchiveConfirm(false)}
        onConfirm={executeUnarchiveTeam}
        title="Unarchive Team"
        message={`Unarchive "${selectedTeam?.name}"? Team members will regain normal editing and collaboration access.`}
        confirmText="Unarchive Team"
        isDestructive={false}
      />
    </div>
  );
};

export default Team;
