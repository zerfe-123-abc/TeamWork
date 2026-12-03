const express = require ('express');
const authenticate = require('../../middleware/auth.middleware');
const { validateProjectIdParam, validateProject, validateProjectUpdate } = require('./projects.validator');
const { create, getProjects, getProject, update, removeProject, restore} = require('./projects.controller');
const router = express.Router();

router.post('/', authenticate, validateProject, create);
router.get('/', authenticate, getProjects);
router.get('/:projectId', authenticate, validateProjectIdParam, getProject);
router.patch('/:projectId', authenticate, validateProjectIdParam, validateProjectUpdate, update);
router.delete('/:projectId', authenticate, validateProjectIdParam, removeProject);
router.patch('/:projectId/restore', authenticate, validateProjectIdParam, restore);

module.exports = router;