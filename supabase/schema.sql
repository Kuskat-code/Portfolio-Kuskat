-- ═══════════════════════════════════════════════════════════════════════════
-- Kuskat Labs Portfolio · Esquema Supabase (PostgreSQL + RLS + Storage + Auth)
-- Basado en la arquitectura de supabase-portfolio-setup
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Tabla principal de miembros del equipo
CREATE TABLE IF NOT EXISTS public.team_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id  uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name          text NOT NULL,
  role          text DEFAULT '',
  avatar_url    text,
  brand_color   varchar(7) DEFAULT '#ffffff',
  bio           text DEFAULT '',
  skills        text[] DEFAULT '{}',
  social_links  jsonb DEFAULT '{}'::jsonb,
  display_order integer DEFAULT 0,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_team_members_active_order
  ON public.team_members (is_active, display_order, created_at);

-- 2. Seguridad Row Level Security (RLS)
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Lectura pública (anon y authenticated) solo de perfiles activos, o el propio perfil aunque esté inactivo
DROP POLICY IF EXISTS "team_members_select_public" ON public.team_members;
CREATE POLICY "team_members_select_public"
  ON public.team_members
  FOR SELECT
  USING (is_active = true OR auth.uid() = auth_user_id);

-- Cada usuario autenticado puede crear su propio perfil
DROP POLICY IF EXISTS "team_members_insert_own" ON public.team_members;
CREATE POLICY "team_members_insert_own"
  ON public.team_members
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = auth_user_id);

-- Cada usuario autenticado puede editar únicamente su propio perfil
DROP POLICY IF EXISTS "team_members_update_own" ON public.team_members;
CREATE POLICY "team_members_update_own"
  ON public.team_members
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

-- Cada usuario autenticado puede eliminar únicamente su propio perfil
DROP POLICY IF EXISTS "team_members_delete_own" ON public.team_members;
CREATE POLICY "team_members_delete_own"
  ON public.team_members
  FOR DELETE
  TO authenticated
  USING (auth.uid() = auth_user_id);

-- 3. Trigger automático: al registrarse un usuario en auth.users, crear su fila en team_members
CREATE OR REPLACE FUNCTION public.handle_new_team_member()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_avatar text;
  v_github text;
BEGIN
  v_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    NEW.raw_user_meta_data ->> 'user_name',
    split_part(NEW.email, '@', 1)
  );
  v_avatar := NEW.raw_user_meta_data ->> 'avatar_url';
  v_github := CASE
    WHEN (NEW.raw_user_meta_data ->> 'user_name') IS NOT NULL
      THEN 'https://github.com/' || (NEW.raw_user_meta_data ->> 'user_name')
    ELSE NULL
  END;

  INSERT INTO public.team_members (
    auth_user_id,
    name,
    role,
    avatar_url,
    social_links,
    is_active
  )
  VALUES (
    NEW.id,
    v_name,
    'Developer',
    v_avatar,
    jsonb_strip_nulls(jsonb_build_object(
      'github', v_github,
      'email', NEW.email
    )),
    true
  )
  ON CONFLICT (auth_user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_team_member ON auth.users;
CREATE TRIGGER on_auth_user_created_team_member
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_team_member();

-- 4. Realtime para que "the team" se actualice en vivo ante altas o cambios de perfil
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'team_members'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.team_members;
  END IF;
END;
$$;

-- 5. Storage: Bucket público "portfolio-assets" (máx. 5MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-assets',
  'portfolio-assets',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "portfolio_assets_public_read" ON storage.objects;
CREATE POLICY "portfolio_assets_public_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'portfolio-assets');

DROP POLICY IF EXISTS "portfolio_assets_auth_insert" ON storage.objects;
CREATE POLICY "portfolio_assets_auth_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'portfolio-assets');

DROP POLICY IF EXISTS "portfolio_assets_auth_update" ON storage.objects;
CREATE POLICY "portfolio_assets_auth_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'portfolio-assets');

DROP POLICY IF EXISTS "portfolio_assets_auth_delete" ON storage.objects;
CREATE POLICY "portfolio_assets_auth_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'portfolio-assets');

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. Proyectos y Tecnologías (sincronizados desde GitHub Org Webhook)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.projects (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title           text NOT NULL,
  slug            text UNIQUE NOT NULL,
  short_summary   text DEFAULT '',
  description     text DEFAULT '',
  client_name     text,
  cover_image_url text,
  gallery_urls    text[] DEFAULT '{}',
  links           jsonb DEFAULT '{}'::jsonb,
  is_featured     boolean NOT NULL DEFAULT false,
  status          text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  completed_at    date,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.technologies (
  id       serial PRIMARY KEY,
  name     text UNIQUE NOT NULL,
  category text DEFAULT 'general',
  icon_url text
);

CREATE TABLE IF NOT EXISTS public.project_technologies (
  project_id    uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  technology_id integer NOT NULL REFERENCES public.technologies(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, technology_id)
);

CREATE INDEX IF NOT EXISTS idx_projects_status_created
  ON public.projects (status, is_featured, created_at DESC);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_technologies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "projects_public_select" ON public.projects;
CREATE POLICY "projects_public_select"
  ON public.projects
  FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "projects_auth_all" ON public.projects;
CREATE POLICY "projects_auth_all"
  ON public.projects
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "technologies_public_select" ON public.technologies;
CREATE POLICY "technologies_public_select"
  ON public.technologies
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "technologies_auth_all" ON public.technologies;
CREATE POLICY "technologies_auth_all"
  ON public.technologies
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "project_technologies_public_select" ON public.project_technologies;
CREATE POLICY "project_technologies_public_select"
  ON public.project_technologies
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "project_technologies_auth_all" ON public.project_technologies;
CREATE POLICY "project_technologies_auth_all"
  ON public.project_technologies
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'projects'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.projects;
  END IF;
END;
$$;
