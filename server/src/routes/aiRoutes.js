/**
 * aiRoutes.js - Express API Routes for Groq AI Features
 *
 * Endpoints:
 * - POST /api/ai/summarize : Summarizes user-submitted text via Groq Chat Completions API
 */

import express from 'express';
import { summarizeTextWithGroq } from '../services/groqService.js';

const router = express.Router();

/**
 * POST /api/ai/summarize
 * Expects JSON body: { "text": "..." }
 * Returns JSON: { "success": true, "summary": "...", "model": "..." }
 */
router.post('/summarize', async (req, res) => {
  try {
    const { text } = req.body || {};
    const result = await summarizeTextWithGroq(text);

    return res.status(200).json({
      success: true,
      summary: result.summary,
      model: result.model,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    console.error(`Groq Summarization Error (${statusCode}):`, error.message);

    return res.status(statusCode).json({
      success: false,
      error: error.message || 'Failed to summarize text.',
    });
  }
});

export default router;
