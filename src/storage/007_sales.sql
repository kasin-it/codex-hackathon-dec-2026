-- Each manual change is an observation. Preserve its original score and source.
CREATE TABLE IF NOT EXISTS public.waterflow_sales_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workspace text NOT NULL,
    org_key text NOT NULL CHECK (org_key ~ '^[0-9a-f]{20}$'),
    signal_key text NOT NULL CHECK (signal_key ~ '^[0-9a-f]{20}$'),
    stage text NOT NULL CHECK (stage IN ('accepted','contact','reply','demo','pilot','won','lost')),
    reason text CHECK (reason IN ('budget','need','timing','competitor','silence','other')),
    score smallint NOT NULL CHECK (score BETWEEN 0 AND 100),
    scenario text NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((stage='lost') = (reason IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS waterflow_sales_history
    ON public.waterflow_sales_event (workspace, recorded_at, id);
REVOKE ALL ON public.waterflow_sales_event FROM PUBLIC;
