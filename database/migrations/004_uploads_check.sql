-- Ensure report_media table has correct structure (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_media') THEN
    CREATE TABLE report_media (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
      file_url TEXT NOT NULL,
      file_type VARCHAR(20),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX idx_report_media_report ON report_media(report_id);
  END IF;
END $$;
