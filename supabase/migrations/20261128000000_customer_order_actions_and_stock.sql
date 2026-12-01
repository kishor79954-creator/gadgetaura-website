-- Safe customer self-service order transitions (cancel / return / replacement)
-- and stock decrement RPC called after verified Razorpay payments.

CREATE OR REPLACE FUNCTION public.customer_update_order_status(
  _order_id UUID,
  _new_status TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_current_status TEXT;
  v_bare_current TEXT;
  v_bare_next TEXT;
BEGIN
  SELECT user_id, status
    INTO v_user_id, v_current_status
    FROM public.orders
   WHERE id = _order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_user_id IS NULL OR v_user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Not authorized to modify this order';
  END IF;

  v_bare_current := lower(split_part(coalesce(v_current_status, 'pending'), ':', 1));
  v_bare_next := lower(split_part(coalesce(_new_status, ''), ':', 1));

  IF v_bare_next = 'cancelled' THEN
    IF v_bare_current NOT IN ('pending', 'paid', 'cod_advance_paid', 'confirmed') THEN
      RAISE EXCEPTION 'Order can no longer be cancelled';
    END IF;
  ELSIF v_bare_next IN ('return_requested', 'replacement_requested') THEN
    IF v_bare_current <> 'delivered' THEN
      RAISE EXCEPTION 'Return or replacement is only allowed after delivery';
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid customer status transition';
  END IF;

  UPDATE public.orders
     SET status = _new_status,
         updated_at = timezone('utc'::text, now())
   WHERE id = _order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_update_order_status(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.customer_update_order_status(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.decrement_product_stock(
  _product_id UUID,
  _qty INTEGER,
  _variant_name TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_variants JSONB;
  v_updated_variants JSONB := '[]'::jsonb;
  v_item JSONB;
  v_found BOOLEAN := FALSE;
BEGIN
  IF _qty IS NULL OR _qty <= 0 THEN
    RETURN;
  END IF;

  IF _variant_name IS NOT NULL AND length(trim(_variant_name)) > 0 THEN
    SELECT variants INTO v_variants FROM public.products WHERE id = _product_id FOR UPDATE;
    IF v_variants IS NOT NULL AND jsonb_typeof(v_variants) = 'array' THEN
      FOR v_item IN SELECT * FROM jsonb_array_elements(v_variants)
      LOOP
        IF lower(coalesce(v_item ->> 'name', '')) = lower(trim(_variant_name)) THEN
          v_found := TRUE;
          v_item := jsonb_set(
            v_item,
            '{stock}',
            to_jsonb(GREATEST(0, coalesce((v_item ->> 'stock')::integer, 0) - _qty))
          );
        END IF;
        v_updated_variants := v_updated_variants || jsonb_build_array(v_item);
      END LOOP;
    END IF;

    IF v_found THEN
      UPDATE public.products
         SET variants = v_updated_variants
       WHERE id = _product_id;
      RETURN;
    END IF;
  END IF;

  UPDATE public.products
     SET stock = GREATEST(0, coalesce(stock, 0) - _qty)
   WHERE id = _product_id;
END;
$$;

REVOKE ALL ON FUNCTION public.decrement_product_stock(UUID, INTEGER, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.decrement_product_stock(UUID, INTEGER, TEXT) TO anon, authenticated;
