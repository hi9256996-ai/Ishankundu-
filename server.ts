import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPER_ADMIN_EMAILS = new Set([
  'ratankundu8654@gmail.com',
  'hi9256996@gmail.com',
]);

function loadFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    if (!raw.projectId || raw.projectId === 'remixed-project-id') return null;
    return raw.projectId;
  } catch {
    return null;
  }
}

const projectId = loadFirebaseProjectId();
const adminApp = projectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId })
  : null;

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    platform: 'FRAGZIVO',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    firebaseProjectId: projectId,
  });
});

// Dynamic robots.txt using actual configured host
app.get('/robots.txt', (req, res) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Allow: /explore',
      'Allow: /service/',
      'Allow: /creator/',
      'Allow: /support',
      'Allow: /legal',
      'Disallow: /dashboard',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n'),
  );
});

// Dynamic sitemap.xml using actual configured host
app.get('/sitemap.xml', (req, res) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  const routes = ['/', '/explore', '/creators', '/support', '/legal'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (route) => `  <url>
    <loc>${baseUrl}${route}</loc>
    <changefreq>daily</changefreq>
    <priority>${route === '/' ? '1.0' : '0.8'}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

// Server-side AI Marketing Assistant (Interactions API, verified Admin only)
app.post('/api/ai/marketing', async (req, res) => {
  try {
    if (!adminApp) {
      res.status(503).json({ error: 'Firebase authentication is not configured on the server.' });
      return;
    }
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization Bearer token.' });
      return;
    }

    const decoded = await getAuth(adminApp).verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    const isVerifiedAdmin =
      decoded.email_verified === true &&
      (SUPER_ADMIN_EMAILS.has(email) || decoded.admin === true);

    if (!isVerifiedAdmin) {
      res.status(403).json({ error: 'Administrator access with verified email is required.' });
      return;
    }

    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      return;
    }

    const { channel, contentType, topic, language } = req.body as {
      channel?: string;
      contentType?: string;
      topic?: string;
      language?: 'en' | 'bn';
    };

    const cleanChannel = ['facebook', 'instagram', 'youtube', 'telegram', 'seo'].includes(channel || '')
      ? channel
      : 'instagram';
    const cleanContentType = typeof contentType === 'string' && contentType.trim()
      ? contentType.trim().slice(0, 80)
      : 'Creator Spotlight & Service Launch';
    const cleanTopic = typeof topic === 'string' && topic.trim()
      ? topic.trim().slice(0, 400)
      : 'Zero-fee Free Fire montage editing and gaming thumbnail creators on FRAGZIVO';
    const outputLang = language === 'bn' ? 'Bengali (বাংলা)' : 'English';

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction:
        'You are the marketing strategist for FRAGZIVO, a zero-fee gaming creator marketplace connecting Free Fire creators, gaming YouTubers, video editors, thumbnail designers, and motion artists. ' +
        'Rules: Never invent fake follower counts, fake revenue, fake testimonials, or guaranteed earnings. Be truthful that Phase 1 has 0% platform commission and direct creator agreements. ' +
        `Respond in ${outputLang}.`,
      input: `Generate a structured marketing pack for channel "${cleanChannel}", content type "${cleanContentType}", focused on: ${cleanTopic}.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Short campaign title (max 100 chars)' },
            caption: { type: 'string', description: 'Ready-to-review social post caption or blog intro' },
            hashtags: {
              type: 'array',
              items: { type: 'string' },
              description: '6 to 10 relevant gaming & creator hashtags',
            },
            seoTopics: {
              type: 'array',
              items: { type: 'string' },
              description: '3 to 5 SEO keyword or article topic ideas',
            },
            contentCalendar: {
              type: 'array',
              items: { type: 'string' },
              description: '3 to 5 actionable posting schedule suggestions',
            },
          },
          required: ['title', 'caption', 'hashtags', 'seoTopics', 'contentCalendar'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response returned from Gemini API.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ ok: true, campaign: parsed });
  } catch (err) {
    console.error('AI marketing endpoint error:', err);
    const message = err instanceof Error ? err.message : 'Failed to generate marketing campaign.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const port = 3000;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`FRAGZIVO server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
