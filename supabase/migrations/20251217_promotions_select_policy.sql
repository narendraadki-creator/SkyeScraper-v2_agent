-- Allow logged-in users to read active, in-window promotions
-- Feed visibility: all agents can see promotions; opt-in affects push only

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS promotions_read_active ON promotions;
CREATE POLICY promotions_read_active ON promotions
FOR SELECT USING (
  status = 'active'
  AND CURRENT_DATE >= start_date
  AND CURRENT_DATE <= end_date
);


