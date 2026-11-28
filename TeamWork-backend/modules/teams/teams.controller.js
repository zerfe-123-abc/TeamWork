const { createTeam,
   getTeams, 
   getTeam, 
   updateTeam, 
   createInvitation, 
   getPendingInvitations, 
   accceptInvitation, 
   getTeamMembers, 
   updateTeamRole,
    leaveTeam, 
    deleteTeamMember,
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
  const {email} = req.body;

  const invitationCode = await createInvitation(userId, teamId, email);

  res.status(201).json({
    success: true,
    data: { invitationCode }
  })

}

const listInvitations = async (req, res) => {
  const userId = req.user._id;
  const teamId = req.params.id;

  const invitations = await getPendingInvitations(userId, teamId);

  res.status(200).json({
    success: true,
    data: { invitations }
  })
}

const accept = async (req, res) => {
  const code = req.params.code;
  const user = req.user;

  const acceptedInvitation = await accceptInvitation(code, user);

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
module.exports = {  create,
    list,
    team,
    update,
    archive,
    unarchive,
    invitation,
    listInvitations,
    accept,
    getMembers,
    updateRole,
    leave,
    deleteMember
   };