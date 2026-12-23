/**
 * Removes chain-of-thought blocks from LLM output.
 *
 * Defends against reasoning models that emit a thinking preamble alongside (or before)
 * the real JSON — common delimiters: Qwen `<think>`, `<thinking>`, `<|start_thinking|>`,
 * `## Thinking` markdown headers. The app always requests `think:false`, but being
 * tolerant here costs nothing.
 */
export function stripThinking(text: string): string {
  return (text || '')
    .replace(/<(think|thinking)>[\s\S]*?<\/\1>/g, '')
    .replace(/<\|start_thinking\|>[\s\S]*?<\|end_thinking\|>/g, '')
    .replace(/^#{1,4}\s*Thinking[\s\S]*?(?=\n#{1,4}\s*\w|\n\s*\S|\n\n|$)/g, '')
    .replace(/\s+$/g, '')
    .trim();
}

/**
 * Extracts the first balanced JSON structure (object OR array) from a string.
 * Useful for cleaning LLM responses.
 */
export function extractJson(text: string): string {
  const cleaned = stripThinking(text).replace(/^\uFEFF/, '');

  // JSON wrapped in markdown code fences
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(cleaned);
  if (fence && fence[1].trim()) return fence[1].trim();

  const trimmed = cleaned.trim();

  // Fast path: it's already valid JSON
  try {
    JSON.parse(trimmed);
    return trimmed;
  } catch {
    // fall through to balanced scan
  }

  // Balanced scan: prefer an object, else an array
  const object = scanBalanced(trimmed, '{', '}');
  if (object) return object;
  const array = scanBalanced(trimmed, '[', ']');
  if (array) return array;

  return trimmed;
}

/** Returns the text between the first `open` char and its matching `close`, or null. */
function scanBalanced(text: string, open: string, close: string): string | null {
  const start = text.indexOf(open);
  if (start === -1) return null;

  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}
