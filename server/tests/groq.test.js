/**
 * groq.test.js - Automated Tests for Groq AI Text Summarization Service
 *
 * Tests:
 * 1. Successful text summarization via Groq Chat Completions API
 * 2. Empty input and length validation (too short / too long)
 * 3. Missing API key handling
 * 4. Invalid API key (401) handling
 * 5. Rate limit (429) and general API failure (502) handling
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  summarizeTextWithGroq,
  GroqServiceError,
  MAX_TEXT_LENGTH,
} from '../src/services/groqService.js';

describe('Groq AI Text Summarization Service', () => {
  it('should return a clean summary when given valid text and a working Groq client', async () => {
    const mockClient = {
      chat: {
        completions: {
          create: async () => ({
            model: 'llama-3.3-70b-versatile',
            choices: [
              {
                message: {
                  content: 'The customer praised the fast delivery and sturdy build quality.',
                },
              },
            ],
          }),
        },
      },
    };

    const result = await summarizeTextWithGroq(
      'I ordered these headphones last week and they arrived in two days. Build quality is very sturdy and audio is crisp.',
      { client: mockClient, apiKey: 'gsk_test_valid_key' }
    );

    assert.equal(
      result.summary,
      'The customer praised the fast delivery and sturdy build quality.'
    );
    assert.equal(result.model, 'llama-3.3-70b-versatile');
  });

  it('should reject empty or whitespace-only input with 400 status', async () => {
    await assert.rejects(
      () => summarizeTextWithGroq('   ', { apiKey: 'gsk_test_key' }),
      (err) => err instanceof GroqServiceError && err.statusCode === 400
    );
  });

  it('should reject text shorter than 10 characters or longer than MAX_TEXT_LENGTH', async () => {
    await assert.rejects(
      () => summarizeTextWithGroq('Too short', { apiKey: 'gsk_test_key' }),
      (err) => err instanceof GroqServiceError && err.statusCode === 400
    );

    const oversized = 'a'.repeat(MAX_TEXT_LENGTH + 1);
    await assert.rejects(
      () => summarizeTextWithGroq(oversized, { apiKey: 'gsk_test_key' }),
      (err) => err instanceof GroqServiceError && err.statusCode === 400
    );
  });

  it('should throw 500 error when GROQ_API_KEY is missing', async () => {
    await assert.rejects(
      () =>
        summarizeTextWithGroq('This is a valid paragraph of text for summarization.', {
          apiKey: '',
        }),
      (err) =>
        err instanceof GroqServiceError &&
        err.statusCode === 500 &&
        err.message.includes('missing')
    );
  });

  it('should return 401 when Groq API rejects an invalid API key', async () => {
    const invalidKeyClient = {
      chat: {
        completions: {
          create: async () => {
            const err = new Error('Invalid API Key');
            err.status = 401;
            throw err;
          },
        },
      },
    };

    await assert.rejects(
      () =>
        summarizeTextWithGroq('This is a valid paragraph of text for summarization.', {
          client: invalidKeyClient,
          apiKey: 'gsk_invalid',
        }),
      (err) => err instanceof GroqServiceError && err.statusCode === 401
    );
  });

  it('should return 429 on rate limits and 502 on unexpected API failures', async () => {
    const rateLimitClient = {
      chat: {
        completions: {
          create: async () => {
            const err = new Error('Rate limit exceeded');
            err.status = 429;
            throw err;
          },
        },
      },
    };

    await assert.rejects(
      () =>
        summarizeTextWithGroq('This is a valid paragraph of text for summarization.', {
          client: rateLimitClient,
          apiKey: 'gsk_test',
        }),
      (err) => err instanceof GroqServiceError && err.statusCode === 429
    );

    const brokenClient = {
      chat: {
        completions: {
          create: async () => {
            throw new Error('Upstream network failure');
          },
        },
      },
    };

    await assert.rejects(
      () =>
        summarizeTextWithGroq('This is a valid paragraph of text for summarization.', {
          client: brokenClient,
          apiKey: 'gsk_test',
        }),
      (err) => err instanceof GroqServiceError && err.statusCode === 502
    );
  });
});
