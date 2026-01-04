import ChatService from '../services/chat.service.js';
import OrganizationService from '../services/organization.service.js';
import ResponseHelper from '../helpers/response.helper.js';
import asyncHandler from '../utils/asyncHandler.js';

export const chatWithOrg = asyncHandler(async (req, res) => {
    const { orgName } = req.params;
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return ResponseHelper.badRequest(res, 'Messages array is required');
    }

    // Get organization data
    const orgData = await OrganizationService.getOrganizationByName(orgName);
    
    // Generate response
    const response = await ChatService.chat(orgData, messages);

    return ResponseHelper.success(res, response, 'Response generated successfully');
});

export const quickQuestion = asyncHandler(async (req, res) => {
    const { orgName } = req.params;
    const { question } = req.body;

    if (!question) {
        return ResponseHelper.badRequest(res, 'Question is required');
    }

    // Get organization data
    const orgData = await OrganizationService.getOrganizationByName(orgName);
    
    // Generate response
    const response = await ChatService.quickQuestion(orgData, question);

    return ResponseHelper.success(res, response, 'Response generated successfully');
});

export const getSuggestedQuestions = asyncHandler(async (req, res) => {
    const { orgName } = req.params;
    
    // Get organization data
    const orgData = await OrganizationService.getOrganizationByName(orgName);
    
    const suggestions = [
        `What kind of projects does ${orgData.name} typically offer for GSoC?`,
        `What technologies should I learn to contribute to ${orgData.name}?`,
        `How can I start contributing to ${orgData.name} before GSoC?`,
        `What makes a strong GSoC proposal for ${orgData.name}?`,
        `What's the mentorship experience like at ${orgData.name}?`
    ];

    return ResponseHelper.success(res, { suggestions }, 'Suggestions retrieved successfully');
});
