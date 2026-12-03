const express = require('express');
const { create, 
    list, 
    team, 
    update,
    remove,
    invitation, 
    listInvitations,
    cancel,
    accept, 
    getMembers, 
    updateRole,
    transfer,
    leave, 
    deleteMember,
     archive,
      unarchive } = require('./teams.controller');
const authenticate = require('../../middleware/auth.middleware');
const {
    validateCreateTeam,
    validateUpdateTeam,
    validateCreateInvitation,
    validateRole,
    validateTransferOwnership
} = require('../teams/teams.validator');
const router = express.Router();

router.post('/', authenticate, validateCreateTeam, create);
router.get('/', authenticate, list);
router.get('/:id', authenticate, team);
router.patch('/:id', authenticate, validateUpdateTeam, update);
router.delete('/:id', authenticate, remove);

router.post('/:id/invitation', authenticate, validateCreateInvitation, invitation);
router.get('/:id/invitations', authenticate, listInvitations);
router.delete('/:id/invitations/:invitationId', authenticate, cancel);
router.post('/invitations/:code/accept', authenticate, accept);

router.get('/:id/members', authenticate, getMembers);
router.patch('/:id/members/:memberId', authenticate, validateRole, updateRole);
router.post('/:id/transfer-ownership', authenticate, validateTransferOwnership, transfer);
router.patch('/:id/archive', authenticate, archive);
router.patch('/:id/unarchive', authenticate, unarchive);
router.delete('/:id/members/me', authenticate, leave)

router.delete('/:id/members/:memberId', authenticate, deleteMember);

module.exports = router;