-- Drop existing tables if they exist (for fresh setup)
DROP TABLE IF EXISTS webhook_audit_log CASCADE;
DROP TABLE IF EXISTS leads CASCADE;

-- Create leads table
CREATE TABLE leads (
  id SERIAL PRIMARY KEY,
  lead_id VARCHAR(255) UNIQUE NOT NULL,
  ad_id VARCHAR(255),
  form_id VARCHAR(255),
  full_name VARCHAR(255),
  email VARCHAR(255),
  phone_number VARCHAR(20),
  raw_data JSONB,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for fast queries
CREATE INDEX idx_leads_email ON leads(email);
CREATE INDEX idx_leads_created_at ON leads(created_at DESC);
CREATE INDEX idx_leads_lead_id ON leads(lead_id);

-- Create webhook audit log table
CREATE TABLE webhook_audit_log (
  id SERIAL PRIMARY KEY,
  lead_id VARCHAR(255),
  signature_valid BOOLEAN,
  payload JSONB,
  received_at TIMESTAMP DEFAULT NOW()
);

-- Create index for webhook audit
CREATE INDEX idx_webhook_audit_received_at ON webhook_audit_log(received_at DESC);

-- Grant permissions (if running as different user)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_user;
