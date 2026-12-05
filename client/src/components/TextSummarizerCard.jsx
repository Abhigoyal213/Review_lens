/**
 * TextSummarizerCard.jsx - Groq AI Text Summarization Component
 *
 * Allows users to paste or type any text (e.g., long customer feedback or product notes),
 * click "Summarize", and view a concise AI-generated summary powered by Groq.
 */

import React, { useState } from 'react';
import { Sparkles, Loader2, AlertTriangle, Copy, Check, FileText } from 'lucide-react';
import { summarizeText } from '../services/api';

const MAX_LENGTH = 10000;

export const TextSummarizerCard = () => {
  const [inputText, setInputText] = useState('');
  const [summary, setSummary] = useState('');
  const [modelUsed, setModelUsed] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSummarize = async () => {
    const trimmed = inputText.trim();

    if (!trimmed) {
      setError('Please enter some text before clicking Summarize.');
      return;
    }

    if (trimmed.length < 10) {
      setError('Please enter at least 10 characters to generate a meaningful summary.');
      return;
    }

    if (trimmed.length > MAX_LENGTH) {
      setError(`Text exceeds the ${MAX_LENGTH} character limit.`);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const data = await summarizeText(trimmed);
      setSummary(data.summary);
      setModelUsed(data.model || '');
    } catch (err) {
      setSummary('');
      setError(err.response?.data?.error || err.message || 'Failed to summarize text.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!summary) return;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      aria-label="AI Text Summarizer"
      className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-2">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            AI Text Summarizer (Groq)
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Paste any long review, support ticket, or article to generate an instant summary using Groq AI.
          </p>
        </div>
        <span className="text-xs text-gray-400 font-medium">
          {inputText.length} / {MAX_LENGTH} chars
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <textarea
          rows={4}
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Paste or type text here (minimum 10 characters)..."
          disabled={isLoading}
          className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-50"
        />

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setInputText('');
              setSummary('');
              setError(null);
            }}
            disabled={isLoading || (!inputText && !summary)}
            className="text-xs font-medium text-gray-500 hover:text-gray-700 disabled:opacity-40"
          >
            Clear
          </button>

          <button
            type="button"
            onClick={handleSummarize}
            disabled={isLoading}
            className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm px-5 py-2 rounded-lg shadow-sm transition-colors disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Summarizing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Summarize</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-sm text-red-700">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="mt-4 p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Generated Summary {modelUsed ? `(${modelUsed})` : ''}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-sm text-gray-800 leading-relaxed">{summary}</p>
        </div>
      )}
    </section>
  );
};

export default TextSummarizerCard;
