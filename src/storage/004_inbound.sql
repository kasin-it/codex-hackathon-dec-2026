-- Store classifications and optional public-media metadata, never email content.
CREATE TABLE IF NOT EXISTS public.waterflow_inquiry (
    workspace text NOT NULL,
    message_id uuid NOT NULL,
    received_at timestamptz NOT NULL,
    sender_key text NOT NULL,
    domain text NOT NULL,
    intent text NOT NULL,
    org_key text,
    media jsonb,
    PRIMARY KEY (workspace,message_id)
);
CREATE INDEX IF NOT EXISTS waterflow_inquiry_recency ON public.waterflow_inquiry(workspace,received_at DESC);
CREATE INDEX IF NOT EXISTS waterflow_inquiry_optout ON public.waterflow_inquiry(workspace,sender_key) WHERE intent='opt-out';
REVOKE ALL ON public.waterflow_inquiry FROM PUBLIC;
