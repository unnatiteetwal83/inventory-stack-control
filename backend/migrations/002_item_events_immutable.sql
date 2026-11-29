CREATE OR REPLACE FUNCTION public.prevent_item_events_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Item timeline is immutable. UPDATE and DELETE are not allowed.';
END;
$$;

DROP TRIGGER IF EXISTS prevent_item_events_mutation
ON public.item_events;

CREATE TRIGGER prevent_item_events_mutation
BEFORE UPDATE OR DELETE
ON public.item_events
FOR EACH ROW
EXECUTE FUNCTION public.prevent_item_events_mutation();