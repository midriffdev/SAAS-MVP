-- Records table: stores ingested records with deduplication by source_key
CREATE TABLE IF NOT EXISTS records (
  id SERIAL PRIMARY KEY,
  source_key VARCHAR(255) UNIQUE NOT NULL,
  published_at TIMESTAMP NOT NULL,
  title TEXT NOT NULL,
  entity_name_raw TEXT NOT NULL,
  region VARCHAR(100) NOT NULL,
  document_url TEXT NOT NULL,
  raw_json JSONB NOT NULL,
  content_hash VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index on source_key for fast lookups (UNIQUE constraint already creates index)
CREATE INDEX IF NOT EXISTS idx_records_source_key ON records(source_key);
CREATE INDEX IF NOT EXISTS idx_records_content_hash ON records(content_hash);

-- Ingestion runs table: tracks every ingestion execution
CREATE TABLE IF NOT EXISTS ingestion_runs (
  id SERIAL PRIMARY KEY,
  run_started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  run_completed_at TIMESTAMP,
  records_fetched INTEGER DEFAULT 0,
  records_inserted INTEGER DEFAULT 0,
  records_updated INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed'))
);

-- Index on run_started_at for querying recent runs
CREATE INDEX IF NOT EXISTS idx_ingestion_runs_started_at ON ingestion_runs(run_started_at);

