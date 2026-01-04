import OrganizationService from '../services/organization.service.js';
import GithubService from '../services/github.service.js';
import { HTTP_STATUS } from '../config/constants.js';
import asyncHandler from '../utils/asyncHandler.js';

class OrganizationController {
    static getAllOrganizations = asyncHandler(async (req, res) => {
        const { years, year, category, technology, topic, newOrgYears } = req.query;
        
        // Check if any filter is applied
        const hasFilters = years || year || category || technology || topic || newOrgYears;
        
        let organizations;
        if (hasFilters) {
            organizations = await OrganizationService.getFilteredOrganizations(req.query);
        } else {
            organizations = await OrganizationService.fetchAllOrganizations();
        }
        
        res.status(HTTP_STATUS.OK).json({
            success: true,
            count: organizations.length,
            data: organizations
        });
    });

    static getSortedOrganizations = asyncHandler(async (req, res) => {
        const { sortBy, order } = req.query;
        const organizations = await OrganizationService.getSortedOrganizations(sortBy, order);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            count: organizations.length,
            data: organizations
        });
    });

    static getFilteredOrganizations = asyncHandler(async (req, res) => {
        const filters = req.query;
        const organizations = await OrganizationService.getFilteredOrganizations(filters);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            count: organizations.length,
            data: organizations
        });
    });

    static getOrganizationByName = asyncHandler(async (req, res) => {
        const { orgName } = req.params;
        const organization = await OrganizationService.getOrganizationByName(orgName);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: organization
        });
    });

    static getOrganizationGithubData = asyncHandler(async (req, res) => {
        const { orgName } = req.params;
        const githubData = await GithubService.getOrganizationData(orgName);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: githubData
        });
    });

    static getOrganizationStats = asyncHandler(async (req, res) => {
        const stats = await OrganizationService.getOrganizationStats();
        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: stats
        });
    });
}

export default OrganizationController;
