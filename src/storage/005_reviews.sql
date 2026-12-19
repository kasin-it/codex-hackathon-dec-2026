-- Dashboard triage only. A review is never authorization to send an email.
CREATE TABLE IF NOT EXISTS public.waterflow_signal_review (
    workspace text NOT NULL,
    signal_key text NOT NULL CHECK (signal_key ~ '^[0-9a-f]{20}$'),
    revision text NOT NULL CHECK (revision ~ '^[0-9a-f]{20}$'),
    decision text NOT NULL CHECK (decision IN ('accepted','rejected','pending')),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace, signal_key)
);
REVOKE ALL ON public.waterflow_signal_review FROM PUBLIC;
