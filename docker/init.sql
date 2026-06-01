-- ============================================================
-- NDOS — Network Documentation and Organization System
-- Inicialización de Base de Datos PostgreSQL + PostGIS
-- ============================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm; -- búsqueda fuzzy

-- ─── ENUMS ────────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM (
  'admin', 'engineer', 'documenter', 'operator', 'viewer'
);

CREATE TYPE node_type AS ENUM (
  'site', 'tower', 'switch', 'router', 'access_point', 'radio',
  'olt', 'onu', 'server', 'nap_box', 'odf', 'splitter',
  'fiber_tramo', 'backbone', 'wireless_link', 'client_corp',
  'camera', 'ups', 'rack', 'other'
);

CREATE TYPE operational_status AS ENUM (
  'active', 'inactive', 'maintenance', 'failure', 'planned'
);

CREATE TYPE link_type AS ENUM (
  'fiber', 'wireless', 'backbone', 'copper', 'secondary'
);

CREATE TYPE fiber_type AS ENUM (
  'monomodo', 'multimodo_om1', 'multimodo_om2', 'multimodo_om3', 'multimodo_om4'
);

CREATE TYPE ip_version AS ENUM ('ipv4', 'ipv6');

CREATE TYPE doc_category AS ENUM (
  'diagram', 'config', 'evidence', 'photo', 'plan', 'manual', 'report', 'other'
);

CREATE TYPE audit_action AS ENUM (
  'create', 'update', 'delete', 'upload', 'download', 'login', 'logout'
);

-- ─── USUARIOS Y ROLES ─────────────────────────────────────────────────────

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username      VARCHAR(64) UNIQUE NOT NULL,
  email         VARCHAR(128) UNIQUE NOT NULL,
  full_name     VARCHAR(128),
  hashed_pw     TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'viewer',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── SITES ───────────────────────────────────────────────────────────────

CREATE TABLE sites (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(128) NOT NULL,
  description   TEXT,
  address       TEXT,
  city          VARCHAR(64),
  state         VARCHAR(64),
  country       VARCHAR(64) DEFAULT 'México',
  location      GEOMETRY(Point, 4326),      -- PostGIS punto geográfico
  altitude_m    FLOAT,                       -- altura en metros
  status        operational_status NOT NULL DEFAULT 'active',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sites_location ON sites USING GIST(location);

-- ─── NODOS ────────────────────────────────────────────────────────────────

CREATE TABLE nodes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(128) NOT NULL,
  type          node_type NOT NULL,
  status        operational_status NOT NULL DEFAULT 'active',
  description   TEXT,

  -- Ubicación
  location      GEOMETRY(Point, 4326),
  altitude_m    FLOAT,
  address       TEXT,
  site_id       UUID REFERENCES sites(id) ON DELETE SET NULL,

  -- Información técnica
  ip_address    INET,
  subnet_mask   VARCHAR(18),
  gateway       INET,
  mac_address   MACADDR,
  firmware      VARCHAR(64),
  model         VARCHAR(128),
  serial_number VARCHAR(128),
  manufacturer  VARCHAR(128),
  power_watts   FLOAT,

  -- Jerarquía
  parent_id     UUID REFERENCES nodes(id) ON DELETE SET NULL,

  -- Meta
  created_by    UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_nodes_location   ON nodes USING GIST(location);
CREATE INDEX idx_nodes_type       ON nodes(type);
CREATE INDEX idx_nodes_status     ON nodes(status);
CREATE INDEX idx_nodes_site       ON nodes(site_id);
CREATE INDEX idx_nodes_name_trgm  ON nodes USING GIN(name gin_trgm_ops);

-- ─── VLANs ───────────────────────────────────────────────────────────────

CREATE TABLE vlans (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vlan_id       INTEGER NOT NULL CHECK (vlan_id BETWEEN 1 AND 4094),
  name          VARCHAR(64) NOT NULL,
  description   TEXT,
  site_id       UUID REFERENCES sites(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── INTERFACES ──────────────────────────────────────────────────────────

CREATE TABLE interfaces (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  node_id       UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  name          VARCHAR(64) NOT NULL,          -- e.g. "GigabitEthernet0/0"
  description   TEXT,
  mac_address   MACADDR,
  speed_mbps    INTEGER,
  is_trunk      BOOLEAN DEFAULT FALSE,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_interfaces_node ON interfaces(node_id);

-- ─── INTERFACE ↔ VLAN ────────────────────────────────────────────────────

CREATE TABLE interface_vlans (
  interface_id  UUID NOT NULL REFERENCES interfaces(id) ON DELETE CASCADE,
  vlan_id       UUID NOT NULL REFERENCES vlans(id) ON DELETE CASCADE,
  PRIMARY KEY (interface_id, vlan_id)
);

-- ─── IPAM — DIRECCIONAMIENTO ──────────────────────────────────────────────

CREATE TABLE ip_segments (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  network       CIDR NOT NULL,
  version       ip_version NOT NULL DEFAULT 'ipv4',
  name          VARCHAR(128),
  description   TEXT,
  vlan_id       UUID REFERENCES vlans(id),
  gateway       INET,
  site_id       UUID REFERENCES sites(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ip_addresses (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  address       INET NOT NULL UNIQUE,
  segment_id    UUID REFERENCES ip_segments(id),
  node_id       UUID REFERENCES nodes(id) ON DELETE SET NULL,
  interface_id  UUID REFERENCES interfaces(id) ON DELETE SET NULL,
  vlan_id       UUID REFERENCES vlans(id),
  description   TEXT,
  is_dhcp       BOOLEAN DEFAULT FALSE,
  is_reserved   BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ip_addresses_segment ON ip_addresses(segment_id);
CREATE INDEX idx_ip_addresses_node    ON ip_addresses(node_id);

-- ─── ENLACES (LINKS) ─────────────────────────────────────────────────────

CREATE TABLE links (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(128),
  type            link_type NOT NULL,
  node_a_id       UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  node_b_id       UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  bandwidth_mbps  FLOAT,
  latency_ms      FLOAT,
  description     TEXT,
  status          operational_status NOT NULL DEFAULT 'active',
  route           GEOMETRY(LineString, 4326),  -- trayecto geográfico
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_links_route   ON links USING GIST(route);
CREATE INDEX idx_links_node_a  ON links(node_a_id);
CREATE INDEX idx_links_node_b  ON links(node_b_id);

-- ─── FIBRA ÓPTICA ─────────────────────────────────────────────────────────

CREATE TABLE fiber_cables (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(128) NOT NULL,
  fiber_type    fiber_type NOT NULL,
  total_strands INTEGER NOT NULL,
  description   TEXT,
  status        operational_status NOT NULL DEFAULT 'active',
  route         GEOMETRY(LineString, 4326),
  length_m      FLOAT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_fiber_route ON fiber_cables USING GIST(route);

CREATE TABLE fiber_strands (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cable_id      UUID NOT NULL REFERENCES fiber_cables(id) ON DELETE CASCADE,
  strand_number INTEGER NOT NULL,
  color         VARCHAR(32),
  status        operational_status NOT NULL DEFAULT 'active',
  origin_node   UUID REFERENCES nodes(id),
  dest_node     UUID REFERENCES nodes(id),
  description   TEXT,
  UNIQUE(cable_id, strand_number)
);

CREATE TABLE fiber_splices (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  strand_a_id   UUID NOT NULL REFERENCES fiber_strands(id),
  strand_b_id   UUID NOT NULL REFERENCES fiber_strands(id),
  location      GEOMETRY(Point, 4326),
  loss_db       FLOAT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── GESTIÓN DOCUMENTAL ───────────────────────────────────────────────────

CREATE TABLE documents (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title         VARCHAR(256) NOT NULL,
  category      doc_category NOT NULL,
  description   TEXT,
  file_path     TEXT NOT NULL,          -- ruta local en servidor
  file_name     TEXT NOT NULL,
  file_size     BIGINT,
  mime_type     VARCHAR(128),
  version       INTEGER NOT NULL DEFAULT 1,
  is_latest     BOOLEAN NOT NULL DEFAULT TRUE,
  parent_doc_id UUID REFERENCES documents(id),  -- versión anterior

  -- Asociaciones opcionales
  node_id       UUID REFERENCES nodes(id) ON DELETE SET NULL,
  site_id       UUID REFERENCES sites(id) ON DELETE SET NULL,
  link_id       UUID REFERENCES links(id) ON DELETE SET NULL,

  uploaded_by   UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_documents_node     ON documents(node_id);
CREATE INDEX idx_documents_site     ON documents(site_id);
CREATE INDEX idx_documents_category ON documents(category);
CREATE INDEX idx_docs_title_trgm    ON documents USING GIN(title gin_trgm_ops);

-- ─── AUDITORÍA ────────────────────────────────────────────────────────────

CREATE TABLE audit_log (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES users(id),
  action        audit_action NOT NULL,
  entity_type   VARCHAR(64),            -- 'node', 'document', 'link', etc.
  entity_id     UUID,
  detail        JSONB,                  -- datos adicionales del cambio
  ip_address    INET,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_user   ON audit_log(user_id);
CREATE INDEX idx_audit_entity ON audit_log(entity_id);
CREATE INDEX idx_audit_date   ON audit_log(created_at DESC);

-- ─── USUARIO ADMINISTRADOR INICIAL ───────────────────────────────────────
-- Contraseña: admin123 (cambiar en producción)
-- Hash bcrypt generado previamente
INSERT INTO users (username, email, full_name, hashed_pw, role) VALUES (
  'admin',
  'admin@ndos.local',
  'Administrador NDOS',
  '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
  'admin'
);
