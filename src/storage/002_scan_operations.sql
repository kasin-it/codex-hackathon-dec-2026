-- Only the latest progress document is needed. It contains aggregate counts and safe status text.
CREATE TABLE IF NOT EXISTS public.waterflow_scan_activity (
  workspace text PRIMARY KEY,
  started timestamptz NOT NULL,
  updated timestamptz NOT NULL,
  activity jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS public.waterflow_pilot (
  workspace text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('loopster','bettercontact','podcasts')),
  operation text NOT NULL,
  units integer NOT NULL CHECK (units > 0),
  reserved timestamptz NOT NULL DEFAULT now(),
  result jsonb,
  PRIMARY KEY (workspace,provider,operation)
);
REVOKE ALL ON public.waterflow_scan_activity, public.waterflow_pilot FROM PUBLIC;
