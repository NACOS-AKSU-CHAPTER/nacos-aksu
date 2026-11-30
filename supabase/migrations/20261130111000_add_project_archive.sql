-- =========================
-- PROJECT ARCHIVE
-- =========================
CREATE TABLE IF NOT EXISTS public.archive_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  abstract TEXT NOT NULL,
  student TEXT NOT NULL,
  supervisor TEXT NOT NULL,
  department TEXT NOT NULL,
  year TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  pdf_path TEXT,
  pdf_url TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_archive_projects_department ON public.archive_projects (department);
CREATE INDEX IF NOT EXISTS idx_archive_projects_year ON public.archive_projects (year);
CREATE INDEX IF NOT EXISTS idx_archive_projects_supervisor ON public.archive_projects (supervisor);
CREATE INDEX IF NOT EXISTS idx_archive_projects_created_at ON public.archive_projects (created_at DESC);

ALTER TABLE public.archive_projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Archive projects are viewable by everyone" ON public.archive_projects;
CREATE POLICY "Archive projects are viewable by everyone"
  ON public.archive_projects FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff can insert archive projects" ON public.archive_projects;
CREATE POLICY "Staff can insert archive projects"
  ON public.archive_projects FOR INSERT WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff can update archive projects" ON public.archive_projects;
CREATE POLICY "Staff can update archive projects"
  ON public.archive_projects FOR UPDATE USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff can delete archive projects" ON public.archive_projects;
CREATE POLICY "Staff can delete archive projects"
  ON public.archive_projects FOR DELETE USING (public.is_staff(auth.uid()));

DROP TRIGGER IF EXISTS update_archive_projects_updated_at ON public.archive_projects;
CREATE TRIGGER update_archive_projects_updated_at
BEFORE UPDATE ON public.archive_projects
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================
-- STORAGE BUCKET: projects
-- =========================
INSERT INTO storage.buckets (id, name, public)
VALUES ('projects', 'projects', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read projects" ON storage.objects;
CREATE POLICY "Public read projects"
  ON storage.objects FOR SELECT USING (bucket_id = 'projects');

DROP POLICY IF EXISTS "Staff manage projects bucket insert" ON storage.objects;
CREATE POLICY "Staff manage projects bucket insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'projects' AND public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff manage projects bucket update" ON storage.objects;
CREATE POLICY "Staff manage projects bucket update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'projects' AND public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff manage projects bucket delete" ON storage.objects;
CREATE POLICY "Staff manage projects bucket delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'projects' AND public.is_staff(auth.uid()));
