-- Reserve before calling Resend. A timeout leaves the reservation in place.
CREATE TABLE IF NOT EXISTS public.waterflow_delivery (
    workspace text NOT NULL,
    delivery_key text NOT NULL,
    revision text NOT NULL,
    reserved_at timestamptz NOT NULL DEFAULT now(),
    accepted_at timestamptz,
    provider_id text,
    PRIMARY KEY (workspace, delivery_key)
);
REVOKE ALL ON public.waterflow_delivery FROM PUBLIC;
