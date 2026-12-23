import Anthropic from '@anthropic-ai/sdk';
import { stripThinking } from '@/lib/utils';

export interface LLMResponse {
  text: string;
  raw?: unknown;
}

export interface LLMOptions {
  /** Request valid JSON output (Ollama: grammar-constrained; Groq: json_object mode; Claude: strict prompt). */
  json?: boolean;
  /** Cap on generated tokens. Groq/Ollama only; Claude uses ANTHROPIC_MAX_TOKENS. */
  maxTokens?: number;
  /** Sampling temperature. Only used by Groq/Ollama — removed on current Claude models. */
  temperature?: number;
  /** Abort generations that hang past this many milliseconds. */
  timeoutMs?: number;
}

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen3.5:4b';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-opus-5-6';
// Thinking is always on for this model and counts toward max_tokens, so the short per-route caps would cut replies off.
const ANTHROPIC_MAX_TOKENS = 16_000;
const DEFAULT_TIMEOUT_MS = 90_000;

/**
 * Swappable LLM Interface
 * To change providers, only this file needs modification.
 *
 * Provider selection (first match wins):
 *  1. GROQ_API_KEY set        → Groq free tier (Llama 3.3 70B) — free, fast, good quality.
 *  2. ANTHROPIC_API_KEY set   → Anthropic Claude (cloud, best quality, paid).
 *  3. otherwise               → local Ollama (free, offline, weakest model).
 *
 * Ollama path is tuned for M1 / 8GB RAM:
 *  - `think: false` — Qwen3.5 is a reasoning model; without this it emits a long
 *    chain-of-thought before the answer, turning every request from ~1s into minutes.
 *  - `format: json` — grammar-constrained decoding so JSON routes never fail to parse.
 *  - Explicit `num_ctx` / `num_predict` bound memory + latency.
 */
let anthropicClient: Anthropic | null = null;
function getAnthropicClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!anthropicClient) anthropicClient = new Anthropic();
  return anthropicClient;
}

function jsonSystem(systemPrompt: string | undefined): string | undefined {
  return systemPrompt
    ? `${systemPrompt}\n\nRespond with ONLY valid JSON. No markdown, no code fences, no commentary.`
    : 'Respond with ONLY valid JSON. No markdown, no code fences, no commentary.';
}

async function generateWithGroq(
  prompt: string,
  systemPrompt: string | undefined,
  options: LLMOptions,
): Promise<LLMResponse> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const system = options.json ? jsonSystem(systemPrompt) : systemPrompt;

  let response: Response;
  try {
    response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt },
        ],
        max_tokens: options.maxTokens ?? 2048,
        temperature: options.temperature ?? 0.3,
        ...(options.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`LLM timed out after ${Math.round(timeoutMs / 1000)}s. Please retry.`);
    }
    throw new Error(
      `Failed to reach Groq: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let message = await response.text();
    try {
      message = (JSON.parse(message) as { error?: { message?: string } }).error?.message || message;
    } catch {
      // keep raw body
    }
    if (response.status === 401) {
      throw new Error('Groq API key is invalid. Check GROQ_API_KEY in .env.local.');
    }
    if (response.status === 429) {
      throw new Error('Groq free-tier rate limit reached. Wait a moment and retry.');
    }
    throw new Error(`Groq API error (${response.status}): ${message}`);
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? '';
  return { text: stripThinking(text), raw: data };
}

async function generateWithAnthropic(
  client: Anthropic,
  prompt: string,
  systemPrompt: string | undefined,
  options: LLMOptions,
): Promise<LLMResponse> {
  const system = options.json ? jsonSystem(systemPrompt) : systemPrompt;

  try {
    const response = await client.messages.create(
      {
        model: ANTHROPIC_MODEL,
        max_tokens: ANTHROPIC_MAX_TOKENS,
        output_config: { effort: 'medium' },
        system: system || undefined,
        messages: [{ role: 'user', content: prompt }],
      },
      { timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS },
    );

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('');

    return { text: stripThinking(text), raw: response };
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      if (error.status === 401) {
        throw new Error('Anthropic API key is invalid. Check ANTHROPIC_API_KEY in .env.local.');
      }
      if (error.status === 429) {
        throw new Error('Anthropic rate limit reached. Wait a moment and retry.');
      }
      throw new Error(`Anthropic API error (${error.status}): ${error.message}`);
    }
    throw new Error(
      `Failed to generate response from LLM: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

async function generateWithOllama(
  prompt: string,
  systemPrompt: string | undefined,
  options: LLMOptions,
): Promise<LLMResponse> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        system: systemPrompt,
        stream: false,
        think: false, // kill the chain-of-thought → the single biggest latency & RAM win
        format: options.json ? 'json' : undefined,
        options: {
          num_ctx: 8192, // room for full resume state + history, still small KV on this model
          num_predict: options.maxTokens ?? 2048,
          temperature: options.temperature ?? 0.3,
        },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Ollama API error: ${response.status} ${response.statusText} — ${body}`);
    }

    const data = await response.json();
    return {
      text: stripThinking(data.response ?? ''),
      raw: data,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`LLM timed out after ${timeoutMs}ms (is Ollama busy?)`);
      throw new Error(
        `LLM timed out after ${Math.round(timeoutMs / 1000)}s — Ollama may be busy with another request. Please retry.`,
      );
    }
    console.error('LLM Generation Error:', error);
    throw new Error(
      `Failed to generate response from LLM: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  } finally {
    clearTimeout(timer);
  }
}

export const llm = {
  /** Which provider is active — surfaced by /api/test-llm. */
  get provider(): 'groq' | 'anthropic' | 'ollama' {
    if (process.env.GROQ_API_KEY) return 'groq';
    if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
    return 'ollama';
  },
  get model(): string {
    if (process.env.GROQ_API_KEY) return GROQ_MODEL;
    if (process.env.ANTHROPIC_API_KEY) return ANTHROPIC_MODEL;
    return OLLAMA_MODEL;
  },
  async generate(
    prompt: string,
    systemPrompt?: string,
    options: LLMOptions = {},
  ): Promise<LLMResponse> {
    if (process.env.GROQ_API_KEY) return generateWithGroq(prompt, systemPrompt, options);
    const client = getAnthropicClient();
    if (client) return generateWithAnthropic(client, prompt, systemPrompt, options);
    return generateWithOllama(prompt, systemPrompt, options);
  },
};
