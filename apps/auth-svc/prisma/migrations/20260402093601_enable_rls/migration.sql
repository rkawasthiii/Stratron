-- Enable Row Level Security on tenant-scoped tables
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;

-- Fix: cast both sides to text for comparison
CREATE POLICY tenant_isolation_policy ON projects
  USING (
    tenant_id::text = current_setting('app.current_tenant_id', TRUE)
  );

-- Helper function to set tenant context for this session
CREATE OR REPLACE FUNCTION set_tenant_context(tenant_id text)
RETURNS void AS $$
BEGIN
  PERFORM set_config('app.current_tenant_id', tenant_id, TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;