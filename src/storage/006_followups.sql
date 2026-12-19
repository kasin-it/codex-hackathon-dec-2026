-- Internal reminders only. A due date never schedules a delivery.
-- The runtime role needs SELECT, INSERT, UPDATE and DELETE on this table.
CREATE TABLE IF NOT EXISTS public.waterflow_followup (
    workspace text NOT NULL,
    signal_key text NOT NULL CHECK (signal_key ~ '^[0-9a-f]{20}$'),
    due date NOT NULL,
    note text NOT NULL CHECK (char_length(note) <= 240),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace, signal_key)
);
REVOKE ALL ON public.waterflow_followup FROM PUBLIC;
