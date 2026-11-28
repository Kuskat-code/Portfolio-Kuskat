import { createClient } from '@supabase/supabase-js';

async function checkOrgMembership({ org, githubUsername, providerToken }) {
  const baseHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kuskat-portfolio-auth'
  };

  // 1. Verificar con el provider_token OAuth del usuario (requiere scope read:org; funciona incluso si su membresía es privada)
  if (providerToken) {
    const resp = await fetch(
      `https://api.github.com/user/memberships/orgs/${encodeURIComponent(org)}`,
      {
        headers: {
          ...baseHeaders,
          Authorization: `Bearer ${providerToken}`
        }
      }
    );

    if (resp.ok) {
      const data = await resp.json();
      if (data?.state === 'active') return true;
    }
  }

  // 2. Respaldo con GITHUB_TOKEN de la organización en Vercel
  if (process.env.GITHUB_TOKEN && githubUsername) {
    const resp = await fetch(
      `https://api.github.com/orgs/${encodeURIComponent(org)}/members/${encodeURIComponent(githubUsername)}`,
      {
        headers: {
          ...baseHeaders,
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`
        }
      }
    );

    if (resp.status === 204) return true;
  }

  // 3. Respaldo público (solo detecta membresías públicas si no hubo token)
  if (!providerToken && !process.env.GITHUB_TOKEN && githubUsername) {
    const resp = await fetch(
      `https://api.github.com/orgs/${encodeURIComponent(org)}/public_members/${encodeURIComponent(githubUsername)}`,
      { headers: baseHeaders }
    );
    if (resp.status === 204) return true;
  }

  return false;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const expectedOrg = (process.env.GITHUB_ORG || '').trim();

  if (!supabaseUrl || !serviceRoleKey || !expectedOrg) {
    return res.status(500).json({
      error: 'Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or GITHUB_ORG'
    });
  }

  const authHeader = req.headers.authorization || '';
  const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!accessToken) {
    return res.status(401).json({ error: 'Missing access token' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false }
  });

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(accessToken);
  if (userErr || !userData?.user) {
    return res.status(401).json({ error: 'Invalid session token' });
  }

  const user = userData.user;
  const provider = user.app_metadata?.provider;
  const meta = user.user_metadata || {};
  const githubUsername = meta.user_name || meta.preferred_username || '';

  let body = {};
  if (req.body && typeof req.body === 'object') {
    body = req.body;
  } else if (typeof req.body === 'string' && req.body) {
    try {
      body = JSON.parse(req.body);
    } catch {
      body = {};
    }
  }
  const providerToken = typeof body.provider_token === 'string' ? body.provider_token : '';

  if (provider !== 'github' || !githubUsername) {
    await supabaseAdmin.auth.admin.deleteUser(user.id);
    return res.status(403).json({
      ok: false,
      code: 'GITHUB_ONLY',
      error: 'Only GitHub accounts are allowed.'
    });
  }

  const { data: existingMember } = await supabaseAdmin
    .from('team_members')
    .select('id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, is_active, approval_status, is_admin, org_verified')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  // Si ya fue verificado y aprobado previamente, no necesita revalidar provider_token
  if (existingMember?.org_verified && existingMember?.approval_status === 'approved') {
    return res.status(200).json({ ok: true, member: existingMember });
  }

  const isMember = await checkOrgMembership({
    org: expectedOrg,
    githubUsername,
    providerToken
  });

  if (!isMember) {
    await supabaseAdmin.auth.admin.deleteUser(user.id);
    return res.status(403).json({
      ok: false,
      code: 'NOT_ORG_MEMBER',
      error: `La cuenta @${githubUsername} no pertenece a la organización ${expectedOrg}.`
    });
  }

  const name = meta.full_name || meta.name || githubUsername;
  const avatarUrl = meta.avatar_url || null;

  if (existingMember) {
    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('team_members')
      .update({ org_verified: true })
      .eq('id', existingMember.id)
      .select('id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, is_active, approval_status, is_admin, org_verified')
      .single();

    if (updateErr) return res.status(500).json({ error: updateErr.message });
    return res.status(200).json({ ok: true, member: updated });
  }

  const { data: created, error: insertErr } = await supabaseAdmin
    .from('team_members')
    .insert({
      auth_user_id: user.id,
      name,
      role: 'Developer',
      avatar_url: avatarUrl,
      social_links: {
        github: `https://github.com/${githubUsername}`,
        email: user.email || null
      },
      is_active: false,
      approval_status: 'pending',
      is_admin: false,
      org_verified: true
    })
    .select('id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, is_active, approval_status, is_admin, org_verified')
    .single();

  if (insertErr) {
    return res.status(500).json({ error: insertErr.message });
  }

  return res.status(200).json({ ok: true, member: created });
}
