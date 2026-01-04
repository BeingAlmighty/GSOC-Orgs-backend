import AIService from '../services/ai.service.js';
import ScoringService from '../services/scoring.service.js';
import { HTTP_STATUS } from '../config/constants.js';
import asyncHandler from '../utils/asyncHandler.js';

class AIController {
    static analyzeOrganization = asyncHandler(async (req, res) => {
        const { orgName, orgData } = req.body;
        const analysis = await AIService.analyzeOrganization(orgName, orgData);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: analysis
        });
    });

    static calculateAIScore = asyncHandler(async (req, res) => {
        const { orgData, githubData } = req.body;
        const score = await ScoringService.calculateScore(orgData, githubData);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: score
        });
    });

    static getRecommendations = asyncHandler(async (req, res) => {
        const { userPreferences, organizations } = req.body;
        const recommendations = await AIService.getRecommendations(userPreferences, organizations);
        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: recommendations
        });
    });

    static batchScoreOrganizations = asyncHandler(async (req, res) => {
        const scoredOrganizations = await ScoringService.batchScoreOrganizations();
        res.status(HTTP_STATUS.OK).json({
            success: true,
            count: scoredOrganizations.length,
            data: scoredOrganizations
        });
    });
}

export default AIController;
