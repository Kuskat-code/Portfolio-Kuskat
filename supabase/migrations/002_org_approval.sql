-- ═══════════════════════════════════════════════════════════════════════════
-- Migración incremental: Validación Org GitHub + Aprobación manual de miembros
-- Ejecutar en Supabase SQL Editor sin volver a crear tablas existentes.
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Nuevas columnas de control en team_members (por defecto pending/inactivo para futuros registros)
ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS org_verified boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'team_members_approval_status_check'
  ) THEN
    ALTER TABLE public.team_members
      ADD CONSTRAINT team_members_approval_status_check
      CHECK (approval_status IN ('pending', 'approved', 'rejected'));
  END IF;
END;
$$;

ALTER TABLE public.team_members
  ALTER COLUMN is_active SET DEFAULT false;

-- Mantener aprobados a los miembros que ya estaban activos antes de esta migración
UPDATE public.team_members
SET approval_status = 'approved',
    org_verified = true
WHERE is_active = true
  AND approval_status = 'pending';

CREATE INDEX IF NOT EXISTS idx_team_members_active_order
  ON public.team_members (is_active, approval_status, display_order, created_at);

-- 2. Función admin y trigger anti-autoescalado
CREATE OR REPLACE FUNCTION public.is_team_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members
    WHERE auth_user_id = auth.uid()
      AND is_admin = true
      AND approval_status = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.protect_team_member_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_team_admin() THEN
    NEW.approval_status := OLD.approval_status;
    NEW.is_admin := OLD.is_admin;
    NEW.org_verified := OLD.org_verified;
    IF OLD.approval_status <> 'approved' THEN
      NEW.is_active := OLD.is_active;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_team_member_fields ON public.team_members;
CREATE TRIGGER trg_protect_team_member_fields
  BEFORE UPDATE ON public.team_members
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_team_member_fields();

-- 3. Actualizar políticas RLS de team_members y tablas de proyectos
DROP POLICY IF EXISTS "team_members_select_public" ON public.team_members;
CREATE POLICY "team_members_select_public"
  ON public.team_members
  FOR SELECT
  USING (
    (is_active = true AND approval_status = 'approved')
    OR auth.uid() = auth_user_id
    OR public.is_team_admin()
  );

DROP POLICY IF EXISTS "team_members_insert_own" ON public.team_members;
CREATE POLICY "team_members_insert_own"
  ON public.team_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = auth_user_id
    AND approval_status = 'pending'
    AND is_admin = false
    AND is_active = false
  );

DROP POLICY IF EXISTS "team_members_update_own" ON public.team_members;
CREATE POLICY "team_members_update_own"
  ON public.team_members
  FOR UPDATE
  TO authenticated
  USING (
    (auth.uid() = auth_user_id AND approval_status = 'approved')
    OR public.is_team_admin()
  )
  WITH CHECK (
    (auth.uid() = auth_user_id AND approval_status = 'approved')
    OR public.is_team_admin()
  );

DROP POLICY IF EXISTS "team_members_delete_own" ON public.team_members;
CREATE POLICY "team_members_delete_own"
  ON public.team_members
  FOR DELETE
  TO authenticated
  USING (auth.uid() = auth_user_id OR public.is_team_admin());

DROP POLICY IF EXISTS "projects_auth_all" ON public.projects;
CREATE POLICY "projects_auth_all"
  ON public.projects
  FOR ALL
  TO authenticated
  USING (public.is_team_admin())
  WITH CHECK (public.is_team_admin());

DROP POLICY IF EXISTS "technologies_auth_all" ON public.technologies;
CREATE POLICY "technologies_auth_all"
  ON public.technologies
  FOR ALL
  TO authenticated
  USING (public.is_team_admin())
  WITH CHECK (public.is_team_admin());

DROP POLICY IF EXISTS "project_technologies_auth_all" ON public.project_technologies;
CREATE POLICY "project_technologies_auth_all"
  ON public.project_technologies
  FOR ALL
  TO authenticated
  USING (public.is_team_admin())
  WITH CHECK (public.is_team_admin());

-- 4. Actualizar trigger de nuevos registros para que inicien como pending / inactivos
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
    is_active,
    approval_status,
    is_admin,
    org_verified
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
    false,
    'pending',
    false,
    false
  )
  ON CONFLICT (auth_user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
