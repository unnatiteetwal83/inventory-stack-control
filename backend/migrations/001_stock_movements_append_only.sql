CREATE OR REPLACE FUNCTION public.prevent_stock_movements_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Stock movements are append-only. UPDATE and DELETE are not allowed.';
END;
$$;

DROP TRIGGER IF EXISTS prevent_stock_movements_mutation
ON public.stock_movements;

CREATE TRIGGER prevent_stock_movements_mutation
BEFORE UPDATE OR DELETE
ON public.stock_movements
FOR EACH ROW
EXECUTE FUNCTION public.prevent_stock_movements_mutation();

REVOKE UPDATE, DELETE
ON TABLE public.stock_movements
FROM PUBLIC, anon, authenticated;