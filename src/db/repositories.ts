import { db } from './knex';
import { Record } from '../models/Record';

/**
 * Repository for records table operations
 */
export class RecordsRepository {
  /**
   * UPSERT a record using source_key as unique identifier
   * Updates existing row ONLY if content_hash differs
   * Uses PostgreSQL ON CONFLICT for idempotent operations
   */
  async upsertRecord(record: Record): Promise<{ inserted: boolean; updated: boolean }> {
    // Check if record exists to determine insert vs update
    const existing = await db('records')
      .where({ source_key: record.source_key })
      .select('content_hash')
      .first();

    const wasInsert = !existing;
    const needsUpdate = existing && existing.content_hash !== record.content_hash;

    // Use ON CONFLICT for both insert and update cases
    const result = await db.raw(
      `
      INSERT INTO records (
        source_key, published_at, title, entity_name_raw, 
        region, document_url, raw_json, content_hash
      )
      VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, ?)
      ON CONFLICT (source_key) 
      DO UPDATE SET
        published_at = EXCLUDED.published_at,
        title = EXCLUDED.title,
        entity_name_raw = EXCLUDED.entity_name_raw,
        region = EXCLUDED.region,
        document_url = EXCLUDED.document_url,
        raw_json = EXCLUDED.raw_json,
        content_hash = EXCLUDED.content_hash,
        updated_at = CURRENT_TIMESTAMP
      WHERE records.content_hash != EXCLUDED.content_hash
      RETURNING id
      `,
      [
        record.source_key,
        record.published_at,
        record.title,
        record.entity_name_raw,
        record.region,
        record.document_url,
        JSON.stringify(record.raw_json),
        record.content_hash,
      ]
    );

    // If no row returned, it means:
    // - Record exists but content_hash is same (WHERE clause filtered update)
    // - Or it was an insert (should have returned a row)
    if (result.rows.length === 0) {
      if (wasInsert) {
        // This shouldn't happen, but handle edge case
        return { inserted: true, updated: false };
      }
      // Record exists but content_hash unchanged
      return { inserted: false, updated: false };
    }

    // Row was inserted or updated
    return {
      inserted: wasInsert,
      updated: !wasInsert && needsUpdate,
    };
  }

  /**
   * Batch UPSERT records
   * Returns counts of inserted and updated records
   */
  async upsertRecords(records: Record[]): Promise<{ inserted: number; updated: number }> {
    let inserted = 0;
    let updated = 0;

    for (const record of records) {
      const result = await this.upsertRecord(record);
      if (result.inserted) inserted++;
      if (result.updated) updated++;
    }

    return { inserted, updated };
  }
}

/**
 * Repository for ingestion_runs table operations
 */
export class IngestionRunsRepository {
  /**
   * Create a new ingestion run record
   */
  async createRun(): Promise<number> {
    const [run] = await db('ingestion_runs')
      .insert({
        run_started_at: new Date(),
        status: 'running',
      })
      .returning('id');

    return run.id;
  }

  /**
   * Update ingestion run with completion data
   */
  async completeRun(
    runId: number,
    data: {
      records_fetched: number;
      records_inserted: number;
      records_updated: number;
      error_count: number;
      status: 'completed' | 'failed';
    }
  ): Promise<void> {
    await db('ingestion_runs').where({ id: runId }).update({
      run_completed_at: new Date(),
      records_fetched: data.records_fetched,
      records_inserted: data.records_inserted,
      records_updated: data.records_updated,
      error_count: data.error_count,
      status: data.status,
    });
  }
}

