/**
 * Canonical Record type for ingestion pipeline
 */
export interface Record {
  source_key: string;
  published_at: Date;
  title: string;
  entity_name_raw: string;
  region: string;
  document_url: string;
  raw_json: any;
  content_hash?: string; // Computed by core ingestion pipeline
}

