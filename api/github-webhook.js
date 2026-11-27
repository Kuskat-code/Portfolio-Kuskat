import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

// Desactiva el body parser automático para verificar la firma HMAC sobre el cuerpo crudo exacto.
export const config = {
  api: {
    bodyParser: false
  }
};

async function readRawBody(req) {
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  if (Buffer.isBuffer(req.body)) return req.body;

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

function verifySignature(rawBody, signatureHeader, secret) {
  if (!secret || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function formatRepoTitle(slug) {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase());
}

async function fetchRepoTopics(fullName) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kuskat-portfolio-webhook'
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const resp = await fetch(`https://api.github.com/repos/${fullName}`, { headers });
  if (!resp.ok) return null;
  const data = await resp.json();
  return Array.isArray(data.topics) ? data.topics : [];
}

async function syncProjectTechnologies(supabase, projectId, techNames) {
  const uniqueNames = [...new Set(techNames.map(t => t.trim()).filter(Boolean))];

  await supabase
    .from('project_technologies')
    .delete()
    .eq('project_id', projectId);

  if (!uniqueNames.length) return;

  const { data: techRows, error: techErr } = await supabase
    .from('technologies')
    .upsert(
      uniqueNames.map(name => ({ name })),
      { onConflict: 'name' }
    )
    .select('id, name');

  if (techErr || !techRows?.length) return;

  await supabase
    .from('project_technologies')
    .insert(
      techRows.map(t => ({
        project_id: projectId,
        technology_id: t.id
      }))
    );
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, service: 'github-webhook' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: 'Server environment variables not configured' });
  }

  const rawBody = await readRawBody(req);
  const signature = req.headers['x-hub-signature-256'];

  if (!verifySignature(rawBody, signature, webhookSecret)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const event = req.headers['x-github-event'];
  if (event === 'ping') {
    return res.status(200).json({ ok: true, message: 'pong' });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  const supportedEvents = new Set(['repository', 'release', 'push']);
  if (!supportedEvents.has(event) || !payload.repository) {
    return res.status(200).json({ ok: true, ignored: true, reason: 'Unsupported event' });
  }

  const repo = payload.repository;
  const expectedOrg = (process.env.GITHUB_ORG || '').trim().toLowerCase();
  const repoOwner = (repo.owner?.login || '').toLowerCase();

  if (expectedOrg && repoOwner !== expectedOrg) {
    return res.status(200).json({ ok: true, ignored: true, reason: 'Organization mismatch' });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false }
  });

  const portfolioTopic = (process.env.GITHUB_PORTFOLIO_TOPIC || 'portfolio').toLowerCase();
  let topics = Array.isArray(repo.topics) ? repo.topics : null;

  if (topics === null && !repo.private && payload.action !== 'deleted') {
    topics = await fetchRepoTopics(repo.full_name);
  }
  topics = (topics || []).map(t => String(t).toLowerCase());

  const shouldArchive =
    payload.action === 'deleted' ||
    repo.private === true ||
    repo.archived === true ||
    !topics.includes(portfolioTopic);

  if (shouldArchive) {
    const { data: existing } = await supabase
      .from('projects')
      .select('id')
      .eq('slug', repo.name)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('projects')
        .update({ status: 'archived' })
        .eq('id', existing.id);
      return res.status(200).json({ ok: true, action: 'archived', slug: repo.name });
    }

    return res.status(200).json({ ok: true, ignored: true, reason: 'Not marked for portfolio' });
  }

  const { data: existingProject } = await supabase
    .from('projects')
    .select('id, title, description, is_featured')
    .eq('slug', repo.name)
    .maybeSingle();

  const summary = repo.description || '';
  const links = {
    github: repo.html_url
  };
  if (repo.homepage) {
    links.live = repo.homepage;
  }

  const isFeatured =
    topics.includes('featured') || Boolean(existingProject?.is_featured);

  const completedDate = (repo.pushed_at || repo.updated_at || new Date().toISOString()).slice(0, 10);

  const projectPayload = {
    slug: repo.name,
    title: existingProject?.title || formatRepoTitle(repo.name),
    short_summary: summary,
    description: existingProject?.description || summary,
    links,
    is_featured: isFeatured,
    status: 'published',
    completed_at: completedDate
  };

  const { data: savedProject, error: upsertError } = await supabase
    .from('projects')
    .upsert(projectPayload, { onConflict: 'slug' })
    .select('id, slug')
    .single();

  if (upsertError) {
    return res.status(500).json({ error: upsertError.message });
  }

  const techTags = [
    ...(repo.language ? [repo.language] : []),
    ...topics.filter(t => t !== portfolioTopic && t !== 'featured')
  ];

  await syncProjectTechnologies(supabase, savedProject.id, techTags);

  return res.status(200).json({
    ok: true,
    action: existingProject ? 'updated' : 'created',
    slug: savedProject.slug
  });
}
