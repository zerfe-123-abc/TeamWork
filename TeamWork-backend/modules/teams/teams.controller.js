const { createTeam,
  getTeams,
  getTeam,
  updateTeam,
  createInvitation,
  getPendingInvitations,
  cancelInvitation,
  acceptInvitation,
  getTeamMembers,
  updateTeamRole,
  leaveTeam,
  deleteTeamMember,
  transferOwnership,
  deleteTeam,
  archiveTeam,
  unarchiveTeam
} = require('./teams.service');

const create = async (req, res) => {
  const userId = req.user._id;
  const teamName = req.body.name;

  const teamCreated = await createTeam(userId, teamName);

  res.status(201).json({
    success: true,
    data: teamCreated
  })
}

const list = async (req, res) => {
  const userId = req.user._id;
  const teams = await getTeams(userId);

  res.status(200).json({
    success: true,
    data: { teams }
  })
}
const team = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  const team = await getTeam(userId, teamId);

  res.status(200).json({
    success: true,
    data: { team }
  })
}
const update = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;
  const { name } = req.body;

  const updatedTeam = await updateTeam(userId, teamId, name);

  res.status(200).json({
    success: true,
    data: {
      team: updatedTeam
    }
  });
};


const archive = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  const archivedTeam = await archiveTeam(userId, teamId);

  res.status(200).json({
    success: true,
    message: "Team archived successfully",
    data: { team: archivedTeam }
  });
};

const unarchive = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  const unarchivedTeam = await unarchiveTeam(userId, teamId);

  res.status(200).json({
    success: true,
    message: "Team unarchived successfully",
    data: { team: unarchivedTeam }
  });
};


const invitation = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;
  const { email } = req.body;

  const {
    invitation: invitationCode,
    emailSent,
    message
  } = await createInvitation(userId, teamId, email);

  res.status(201).json({
    success: true,
    ...(message ? { message } : {}),
    data: {
      invitationCode,
      emailSent: Boolean(emailSent),
      ...(message ? { message } : {})
    }
  });
};

const listInvitations = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  const invitations = await getPendingInvitations(userId, teamId);

  res.status(200).json({
    success: true,
    data: { invitations }
  })
}

const cancel = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;
  const invitationId = req.params.invitationId;

  const cancelledInvitation = await cancelInvitation(userId, teamId, invitationId);

  res.status(200).json({
    success: true,
    message: "Invitation cancelled successfully",
    data: { invitation: cancelledInvitation }
  });
};

const accept = async (req, res) => {
  const code = req.params.code;
  const user = req.user;

  const acceptedInvitation = await acceptInvitation(code, user);

  res.status(201).json({
    success: true,
    data: {
      member: acceptedInvitation.newMember
    }
  })
}
const getMembers = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  const members = await getTeamMembers(userId, teamId);

  res.status(200).json({
    success: true,
    data: { members }
  })
}
const updateRole = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;
  const memberId = req.params.memberId;
  const role = req.body.role;

  const updatedMember = await updateTeamRole(userId, teamId, memberId, role);

  res.status(200).json({
    success: true,
    data: updatedMember
  })
}
const leave = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  await leaveTeam(userId, teamId);

  res.status(200).json({
    success: true,
    message: "You left the team"
  })
}

const deleteMember = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;
  const memberId = req.params.memberId;

  await deleteTeamMember(userId, teamId, memberId);

  res.status(200).json({
    success: true,
    message: "Member deleted successfully"
  })

}

const transfer = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;
  const { newOwnerId } = req.body;

  const result = await transferOwnership(userId, teamId, newOwnerId);

  res.status(200).json({
    success: true,
    message: "Team ownership transferred successfully",
    data: result
  });
};

const remove = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  await deleteTeam(userId, teamId);

  res.status(200).json({
    success: true,
    message: "Team permanently deleted"
  });
};

module.exports = {
  create,
  list,
  team,
  update,
  remove,
  archive,
  unarchive,
  invitation,
  listInvitations,
  cancel,
  accept,
  getMembers,
  updateRole,
  transfer,
  leave,
  deleteMember
};