import { describe, it, expect } from 'vitest';
import { extractJson } from './utils';

describe('extractJson', () => {
  it('extracts JSON from a string with conversational text', () => {
    const input = 'Here is the data: {"name": "Akshat", "city": "Dubai"} Hope this helps!';
    const output = extractJson(input);
    expect(output).toBe('{"name": "Akshat", "city": "Dubai"}');
  });

  it('returns the original string if no JSON is found', () => {
    const input = 'No JSON here, just text.';
    const output = extractJson(input);
    expect(output).toBe('No JSON here, just text.');
  });

  it('extracts the first JSON block found', () => {
    const input = 'First block: {"a": 1}, Second block: {"b": 2}';
    const output = extractJson(input);
    expect(output).toBe('{"a": 1}');
  });

  it('handles multi-line JSON', () => {
    const input = 'Result:\n{\n  "name": "Akshat",\n  "age": 25\n}';
    const output = extractJson(input);
    expect(output).toBe('{\n  "name": "Akshat",\n  "age": 25\n}');
  });

  it('strips Qwen-style thinking blocks before extracting JSON', () => {
    const input =
      '<thinking>Let me parse the user info carefully.</thinking>\n' +
      '{"name": "Akshat", "city": "Dubai"}';
    expect(extractJson(input)).toBe('{"name": "Akshat", "city": "Dubai"}');
  });

  it('strips <think> blocks that contain JSON of their own', () => {
    const input = '<think>Maybe {"name": "wrong"}?</think>\n{"name": "Akshat"}';
    expect(extractJson(input)).toBe('{"name": "Akshat"}');
  });

  it('extracts a JSON array when the response is an array', () => {
    const input = 'Here: ["React", "Node.js", "AWS"] that is all.';
    expect(extractJson(input)).toBe('["React", "Node.js", "AWS"]');
  });

  it('extracts JSON from markdown code fences', () => {
    const input = '```json\n{"a": 1}\n```';
    expect(extractJson(input)).toBe('{"a": 1}');
  });
});
