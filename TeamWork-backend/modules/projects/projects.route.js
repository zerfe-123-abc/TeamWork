const express = require ('express');
const authenticate = require('../../middleware/auth.middleware');
const { validateProject, validateProjectUpdate } = require('./projects.validator');
const { create, getProjects, getProject, update, removeProject, restore} = require('./projects.controller');
const router = express.Router();

router.post('/', authenticate, validateProject, create);
router.get('/', authenticate, getProjects);
router.get('/:projectId', authenticate, getProject);
router.patch('/:projectId', authenticate, validateProjectUpdate, update);
router.delete('/:projectId', authenticate, removeProject);
router.patch('/:projectId/restore', authenticate, restore);

module.exports = router;