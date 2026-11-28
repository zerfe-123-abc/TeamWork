const express = require('express');
const { create, 
    list, 
    team, 
    update, 
    invitation, 
    listInvitations, 
    accept, 
    getMembers, 
    updateRole, 
    leave, 
    deleteMember,
     archive,
      unarchive } = require('./teams.controller');
const authenticate = require('../../middleware/auth.middleware');
const { validateRole } = require('../teams/teams.validator');
const router = express.Router();

router.post('/', authenticate, create);
router.get('/', authenticate, list);
router.get('/:id', authenticate, team);
router.patch('/:id', authenticate, update);

router.post('/:id/invitation', authenticate, invitation);
router.get('/:id/invitations', authenticate, listInvitations);
router.post('/invitations/:code/accept', authenticate, accept);

router.get('/:id/members', authenticate, getMembers);
router.patch('/:id/members/:memberId', authenticate, validateRole, updateRole);
router.patch('/:id/archive', authenticate, archive);
router.patch('/:id/unarchive', authenticate, unarchive);
router.delete('/:id/members/me', authenticate, leave)

router.delete('/:id/members/:memberId', authenticate, deleteMember);

module.exports = router;