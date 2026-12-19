import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface PassageInput {
  id: string;
  documentName: string;
  locationRef: string;
  text: string;
}

export async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Health and AI capability status (never exposes key material)
  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const available = Boolean(getGeminiClient());
    res.json({ available, mode: available ? 'server-optional' : 'local-only' });
  });

  // Optional grounded synthesis over already-retrieved evidence passages
  app.post('/api/ai/synthesize', async (req: Request, res: Response) => {
    const client = getGeminiClient();
    if (!client) {
      res.status(503).json({
        available: false,
        error: 'Optional server-side AI synthesis is not configured. Using local retrieval results.',
      });
      return;
    }

    const body = req.body as { query?: unknown; caseName?: unknown; passages?: unknown };
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 500) : '';
    const caseName = typeof body.caseName === 'string' ? body.caseName.trim().slice(0, 200) : 'Selected Scope';
    const rawPassages = Array.isArray(body.passages) ? body.passages : [];

    if (!query || rawPassages.length === 0) {
      res.status(400).json({ error: 'Query and at least one retrieved passage are required.' });
      return;
    }

    const passages: PassageInput[] = rawPassages.slice(0, 8).map((p, idx) => {
      const item = typeof p === 'object' && p !== null ? (p as Record<string, unknown>) : {};
      return {
        id: typeof item.id === 'string' ? item.id.slice(0, 80) : `p-${idx + 1}`,
        documentName: typeof item.documentName === 'string' ? item.documentName.slice(0, 180) : 'Unknown document',
        locationRef: typeof item.locationRef === 'string' ? item.locationRef.slice(0, 100) : 'Excerpt',
        text: typeof item.text === 'string' ? item.text.slice(0, 1600) : '',
      };
    }).filter((p) => p.text.length > 0);

    if (passages.length === 0) {
      res.status(400).json({ error: 'No usable passage text provided.' });
      return;
    }

    const formattedEvidence = passages
      .map((p, i) => `[Source ${i + 1}] ${p.documentName} (${p.locationRef})\n${p.text}`)
      .join('\n\n---\n\n');

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: [
          'You are an analytical assistant summarizing ONLY the provided retrieved document excerpts for a demonstration investigation workspace.',
          'Rules:',
          '1. Base every statement strictly on the numbered [Source N] excerpts supplied below. Do not invent facts, names, dates, or citations.',
          '2. Cite sources inline as [Source N] referencing only excerpts you actually used.',
          '3. Clearly note contradictions, gaps, or ambiguity when present.',
          '4. If the excerpts do not actually answer the question, state plainly: "Insufficient evidence found in the available documents."',
          '5. Frame findings cautiously as document-based observations, never as legally verified conclusions. Keep the summary concise (120-200 words).',
        ].join('\n'),
        input: `Investigation scope: ${caseName}\nQuestion: ${query}\n\nRetrieved Evidence Excerpts:\n\n${formattedEvidence}`,
      });

      const summary = interaction.output_text?.trim();
      if (!summary) {
        res.status(502).json({ available: true, error: 'AI returned an empty synthesis.' });
        return;
      }

      res.json({
        available: true,
        summary,
        modelLabel: 'Optional AI Synthesis (gemini-helium)',
        disclaimer: 'AI-generated summary derived strictly from retrieved passages below. Verify directly against the source documents.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to complete optional AI synthesis.';
      console.error('Optional Gemini synthesis error:', message);
      res.status(502).json({
        available: false,
        error: 'Optional AI synthesis could not be reached. Local retrieval excerpts remain available.',
      });
    }
  });

  if (isProd) {
    const distDir = path.resolve(__dirname);
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    // Non-literal specifier so production bundlers don't trace 'vite' into
    // serverless function bundles (dev-only dependency path).
    const viteSpecifier = 'vite';
    const { createServer: createViteServer } = await import(viteSpecifier);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  return app;
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`FORENSICQUERY server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
