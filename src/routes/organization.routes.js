import { Router } from 'express';
import OrganizationController from '../controllers/organization.controller.js';

const router = Router();

router.get('/', OrganizationController.getAllOrganizations);
router.get('/sorted', OrganizationController.getSortedOrganizations);
router.get('/filter', OrganizationController.getFilteredOrganizations);
router.get('/stats', OrganizationController.getOrganizationStats);
router.get('/:orgName', OrganizationController.getOrganizationByName);
router.get('/:orgName/github', OrganizationController.getOrganizationGithubData);

export default router;
