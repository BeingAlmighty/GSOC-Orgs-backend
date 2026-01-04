import { Router } from 'express';
import AIController from '../controllers/ai.controller.js';

const router = Router();

router.post('/analyze', AIController.analyzeOrganization);
router.post('/score', AIController.calculateAIScore);
router.post('/recommend', AIController.getRecommendations);
router.get('/batch-score', AIController.batchScoreOrganizations);

export default router;
