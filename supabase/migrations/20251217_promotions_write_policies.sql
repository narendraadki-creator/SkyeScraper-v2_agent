-- Write policies and helper trigger for promotions

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;

-- Helper: fill created_by and organization_id from auth user if missing
CREATE OR REPLACE FUNCTION fill_promotion_creator()
RETURNS TRIGGER AS $$
DECLARE
  emp RECORD;
BEGIN
  SELECT id, organization_id INTO emp FROM employees WHERE user_id = auth.uid();
  IF emp.id IS NULL THEN
    RAISE EXCEPTION 'Employee not found for user';
  END IF;

  IF NEW.created_by IS NULL THEN
    NEW.created_by := emp.id;
  END IF;
  IF NEW.organization_id IS NULL THEN
    NEW.organization_id := emp.organization_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_promotions_fill_creator ON promotions;
CREATE TRIGGER trg_promotions_fill_creator
BEFORE INSERT ON promotions
FOR EACH ROW EXECUTE FUNCTION fill_promotion_creator();

-- INSERT: developers can insert for their own org; admins can insert anywhere
DROP POLICY IF EXISTS promotions_insert_own_org ON promotions;
CREATE POLICY promotions_insert_own_org ON promotions
FOR INSERT WITH CHECK (
  (
    organization_id IN (
      SELECT organization_id FROM employees WHERE user_id = auth.uid()
    )
    AND (
      project_id IS NULL OR project_id IN (
        SELECT p.id FROM projects p
        JOIN employees e ON p.organization_id = e.organization_id
        WHERE e.user_id = auth.uid()
      )
    )
  )
  OR EXISTS (
    SELECT 1 FROM employees e WHERE e.user_id = auth.uid() AND e.role = 'admin'
  )
);

-- UPDATE: devs/admins can update rows they could insert
DROP POLICY IF EXISTS promotions_update_own_org ON promotions;
CREATE POLICY promotions_update_own_org ON promotions
FOR UPDATE USING (
  (
    organization_id IN (
      SELECT organization_id FROM employees WHERE user_id = auth.uid()
    )
  )
  OR EXISTS (
    SELECT 1 FROM employees e WHERE e.user_id = auth.uid() AND e.role = 'admin'
  )
);


