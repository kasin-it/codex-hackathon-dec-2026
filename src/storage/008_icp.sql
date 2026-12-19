-- One active profile per workspace. SQL NULL restores the application defaults.
CREATE TABLE IF NOT EXISTS public.waterflow_icp (
    workspace text PRIMARY KEY,
    settings jsonb CHECK (jsonb_typeof(settings) = 'object'),
    updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.waterflow_icp FROM PUBLIC;
