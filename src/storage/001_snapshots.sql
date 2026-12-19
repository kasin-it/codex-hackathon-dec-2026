-- Apply once to the database used by this deployment.
CREATE TABLE IF NOT EXISTS public.waterflow_latest_snapshot (
    workspace text PRIMARY KEY CHECK (workspace ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
    scan_started_at timestamptz NOT NULL,
    blob_id uuid NOT NULL,
    sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$')
);
REVOKE ALL ON public.waterflow_latest_snapshot FROM PUBLIC;
