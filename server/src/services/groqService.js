/**
 * groqService.js - Groq AI Text Summarization Service
 *
 * Uses the official `groq-sdk` and Groq Chat Completions API
 * to generate concise, readable summaries of user-submitted text.
 */

import Groq from 'groq-sdk';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from server/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Supported Groq model and input length boundaries
export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';
export const MIN_TEXT_LENGTH = 10;
export const MAX_TEXT_LENGTH = 10000;

/**
 * Custom error class that preserves HTTP status codes for the Express route
 */
export class GroqServiceError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'GroqServiceError';
    this.statusCode = statusCode;
  }
}

/**
 * Validates raw user input before sending it to the Groq API
 *
 * @param {string} text - Input text to summarize
 * @returns {string} Trimmed valid text
 */
export const validateSummarizationInput = (text) => {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new GroqServiceError('Please enter some text to summarize.', 400);
  }

  const trimmedText = text.trim();

  if (trimmedText.length < MIN_TEXT_LENGTH) {
    throw new GroqServiceError(
      `Text is too short. Please enter at least ${MIN_TEXT_LENGTH} characters.`,
      400
    );
  }

  if (trimmedText.length > MAX_TEXT_LENGTH) {
    throw new GroqServiceError(
      `Text is too long. Maximum allowed length is ${MAX_TEXT_LENGTH} characters.`,
      400
    );
  }

  return trimmedText;
};

/**
 * Summarizes user-provided text using the Groq Chat Completions API
 *
 * @param {string} text - Raw text submitted by the user
 * @param {Object} [options] - Optional overrides (useful for unit testing)
 * @param {Object} [options.client] - Optional mock Groq client
 * @param {string} [options.apiKey] - Optional API key override
 * @returns {Promise<{ summary: string, model: string }>}
 */
export const summarizeTextWithGroq = async (text, options = {}) => {
  // 1. Validate input length and format
  const cleanText = validateSummarizationInput(text);

  // 2. Check that GROQ_API_KEY is configured on the backend
  const apiKey = (options.apiKey ?? process.env.GROQ_API_KEY ?? '').trim();
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    throw new GroqServiceError(
      'Groq API key is missing. Please add GROQ_API_KEY to your server/.env file.',
      500
    );
  }

  // 3. Initialize official Groq SDK client (or use injected test client)
  const groq = options.client || new Groq({ apiKey });
  const model = (process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL).trim();

  try {
    // 4. Call Groq Chat Completions API
    const completion = await groq.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful assistant that summarizes text clearly and concisely in 2-4 sentences. Capture the key points accurately without adding extra commentary.',
        },
        {
          role: 'user',
          content: `Please summarize the following text:\n\n${cleanText}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 300,
    });

    const summary = completion?.choices?.[0]?.message?.content?.trim();
    if (!summary) {
      throw new GroqServiceError('Groq API returned an empty summary.', 502);
    }

    return {
      summary,
      model: completion.model || model,
    };
  } catch (error) {
    // Re-throw our own validation/empty-response errors directly
    if (error instanceof GroqServiceError) {
      throw error;
    }

    // Handle specific Groq API HTTP error codes
    const status = error.status || error.statusCode;

    if (status === 401 || status === 403) {
      throw new GroqServiceError(
        'Invalid Groq API key. Please check GROQ_API_KEY in server/.env.',
        401
      );
    }

    if (status === 429) {
      throw new GroqServiceError(
        'Groq API rate limit reached. Please wait a moment and try again.',
        429
      );
    }

    if (status === 400) {
      throw new GroqServiceError(
        `Groq API rejected the request: ${error.message || 'Bad request'}`,
        400
      );
    }

    throw new GroqServiceError(
      `Groq API error: ${error.message || 'Failed to generate summary.'}`,
      502
    );
  }
};

export default summarizeTextWithGroq;
