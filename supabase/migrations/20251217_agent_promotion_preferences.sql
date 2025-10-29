-- agent promotion preferences (per agent per project opt-in)

CREATE TABLE IF NOT EXISTS agent_promotion_preferences (
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    promotion_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (employee_id, project_id)
);

CREATE INDEX IF NOT EXISTS idx_app_employee ON agent_promotion_preferences(employee_id);
CREATE INDEX IF NOT EXISTS idx_app_project ON agent_promotion_preferences(project_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_app_updated_at ON agent_promotion_preferences;
CREATE TRIGGER trg_app_updated_at
BEFORE UPDATE ON agent_promotion_preferences
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- RLS
ALTER TABLE agent_promotion_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS app_select_own ON agent_promotion_preferences;
CREATE POLICY app_select_own ON agent_promotion_preferences
FOR SELECT USING (
  employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS app_upsert_own ON agent_promotion_preferences;
CREATE POLICY app_upsert_own ON agent_promotion_preferences
FOR INSERT WITH CHECK (
  employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS app_update_own ON agent_promotion_preferences;
CREATE POLICY app_update_own ON agent_promotion_preferences
FOR UPDATE USING (
  employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
);


