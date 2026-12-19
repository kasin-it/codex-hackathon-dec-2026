-- Apply after 005_reviews.sql, with old dashboard writers stopped.
BEGIN;
LOCK TABLE public.waterflow_signal_review IN SHARE ROW EXCLUSIVE MODE;
CREATE TABLE IF NOT EXISTS public.waterflow_review_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workspace text NOT NULL,
    signal_key text NOT NULL CHECK (signal_key ~ '^[0-9a-f]{20}$'),
    revision text NOT NULL CHECK (revision ~ '^[0-9a-f]{20}$'),
    decision text NOT NULL CHECK (decision IN ('accepted','rejected','pending')),
    recorded_at timestamptz NOT NULL,
    actor text CHECK (length(btrim(actor)) BETWEEN 1 AND 80),
    reason text CHECK (length(btrim(reason)) BETWEEN 1 AND 320),
    draft_version text CHECK (draft_version ~ '^[0-9a-f]{20}$'),
    legacy boolean NOT NULL DEFAULT false,
    CHECK ((legacy AND actor IS NULL AND reason IS NULL AND draft_version IS NULL)
        OR (NOT legacy AND actor IS NOT NULL AND reason IS NOT NULL))
);
REVOKE ALL ON public.waterflow_review_event FROM PUBLIC;
CREATE INDEX IF NOT EXISTS waterflow_review_history
    ON public.waterflow_review_event (workspace,signal_key,id);

-- Guard against accidental edits even under a broadly privileged connection.
CREATE OR REPLACE FUNCTION public.waterflow_protect_review_history()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Dashboard review history is append-only';
END;
$$;
DROP TRIGGER IF EXISTS waterflow_review_immutable ON public.waterflow_review_event;
CREATE TRIGGER waterflow_review_immutable
    BEFORE UPDATE OR DELETE OR TRUNCATE ON public.waterflow_review_event
    FOR EACH STATEMENT EXECUTE FUNCTION public.waterflow_protect_review_history();

-- The old projection retained only one decision per signal. Never invent attribution.
INSERT INTO public.waterflow_review_event (workspace,signal_key,revision,decision,recorded_at,legacy)
SELECT r.workspace,r.signal_key,r.revision,r.decision,r.updated_at,true
FROM public.waterflow_signal_review r
WHERE NOT EXISTS (
    SELECT 1 FROM public.waterflow_review_event e
    WHERE e.workspace=r.workspace AND e.signal_key=r.signal_key
);
COMMIT;
