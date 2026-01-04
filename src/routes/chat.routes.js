import { Router } from 'express';
import { chatWithOrg, quickQuestion, getSuggestedQuestions } from '../controllers/chat.controller.js';

const router = Router();

// Chat with an organization (full conversation)
router.post('/:orgName', chatWithOrg);

// Quick single question
router.post('/:orgName/quick', quickQuestion);

// Get suggested questions for an organization
router.get('/:orgName/suggestions', getSuggestedQuestions);

export default router;
