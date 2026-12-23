# CV Builder

A chat assistant that interviews you and fills in a structured resume for the UAE market, with a live preview and Word/PDF export.
Built with Next.js and TypeScript, with help from AI coding assistants.

## Handling model output

Model replies are treated as untrusted input:

- JSON mode is requested from Ollama and Groq. Claude is asked for JSON in the prompt.
- Reasoning blocks such as `<think>` are stripped, then the first JSON value is extracted (`lib/utils.ts`).
- Chat updates and rewrites are normalized to the resume schema (`lib/schema.ts`).
- The rewrite prompt forbids inventing numbers or results. This is an instruction, not a guarantee, so check the output.

## Run it

Needs Node.js and [Ollama](https://ollama.com).

```bash
ollama pull qwen3.5:4b
npm install
npm run dev
```

Open http://localhost:3000. Run the unit tests with `npm test`.

To use a hosted model, set `GROQ_API_KEY` or `ANTHROPIC_API_KEY` in `.env.local`. Groq is used first if both are set.
Your resume data is then sent to that provider. With Ollama on the same machine it stays local.

## Limits

- The tests cover JSON extraction and schema normalization, not the quality of model replies.
- No login or rate limiting: run it locally, do not host it publicly as is.
