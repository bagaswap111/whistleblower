CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE TABLE anonymous_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  display_id VARCHAR(20) UNIQUE NOT NULL,
  encrypted_contact TEXT,
  contact_hint VARCHAR(20),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE government_officials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  agency VARCHAR(200) NOT NULL,
  role VARCHAR(50) DEFAULT 'analyst',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  color VARCHAR(7) DEFAULT '#6B7280',
  icon VARCHAR(50)
);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES anonymous_users(id) ON DELETE SET NULL,
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  location_province VARCHAR(100),
  location_city VARCHAR(100),
  location_detail TEXT,
  category_id INTEGER REFERENCES categories(id),
  status VARCHAR(20) DEFAULT 'pending',
  priority VARCHAR(10) DEFAULT 'normal',
  is_anonymous BOOLEAN DEFAULT true,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE report_media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  file_type VARCHAR(20),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  user_id UUID REFERENCES anonymous_users(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  is_government BOOLEAN DEFAULT false,
  government_id UUID REFERENCES government_officials(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  user_id UUID REFERENCES anonymous_users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(report_id, user_id, type)
);

CREATE TABLE government_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  official_id UUID REFERENCES government_officials(id),
  note TEXT NOT NULL,
  is_private BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE topic_clusters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  report_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE report_clusters (
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  cluster_id UUID REFERENCES topic_clusters(id) ON DELETE CASCADE,
  similarity_score FLOAT,
  PRIMARY KEY(report_id, cluster_id)
);

CREATE INDEX idx_reports_location ON reports(location_province, location_city);
CREATE INDEX idx_reports_category ON reports(category_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_created ON reports(created_at DESC);
CREATE INDEX idx_reports_content_trgm ON reports USING GIN(content gin_trgm_ops);
CREATE INDEX idx_reports_title_trgm ON reports USING GIN(title gin_trgm_ops);

INSERT INTO categories (name, slug, color, icon) VALUES
  ('Korupsi', 'korupsi', '#EF4444', 'alert-triangle'),
  ('Pungli', 'pungli', '#F97316', 'dollar-sign'),
  ('Pelayanan Publik', 'pelayanan-publik', '#3B82F6', 'users'),
  ('Infrastruktur', 'infrastruktur', '#8B5CF6', 'building'),
  ('Lingkungan', 'lingkungan', '#10B981', 'leaf'),
  ('Pendidikan', 'pendidikan', '#F59E0B', 'book'),
  ('Kesehatan', 'kesehatan', '#EC4899', 'heart'),
  ('Keamanan', 'keamanan', '#6366F1', 'shield'),
  ('Lainnya', 'lainnya', '#6B7280', 'more-horizontal');

-- Admin password is set on first backend startup via seed.ts
-- Default: admin / Admin@123

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON reports
FOR EACH ROW EXECUTE FUNCTION update_updated_at();
