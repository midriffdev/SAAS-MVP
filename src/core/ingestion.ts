import { createHash } from 'crypto';
import { Record } from '../models/Record';
import { RecordsRepository, IngestionRunsRepository } from '../db/repositories';
import { fetch_recent_records } from '../connectors/mockConnector';

/**
 * Core ingestion pipeline
 * 
 * Responsibilities:
 * - Create ingestion run log entry
 * - Call connector to fetch records
 * - Compute content_hash using SHA-256
 * - Deduplicate by source_key
 * - UPSERT records into Postgres
 * - Track statistics
 * - Finalize ingestion run
 */
export async function runIngestion(hours: number = 24): Promise<void> {
  const recordsRepo = new RecordsRepository();
  const runsRepo = new IngestionRunsRepository();

  // Create ingestion run log entry
  const runId = await runsRepo.createRun();
  console.log(`[Ingestion] Started run #${runId}`);

  let recordsFetched = 0;
  let recordsInserted = 0;
  let recordsUpdated = 0;
  let errorCount = 0;
  let status: 'completed' | 'failed' = 'completed';

  try {
    // Step 1: Fetch records from connector
    const rawRecords = await fetch_recent_records(hours);
    recordsFetched = rawRecords.length;
    console.log(`[Ingestion] Fetched ${recordsFetched} records from connector`);

    // Step 2: Compute content_hash for each record
    const recordsWithHash: Record[] = rawRecords.map((record) => {
      const hash = computeContentHash(record.raw_json);
      return {
        ...record,
        content_hash: hash,
      };
    });

    // Step 3: UPSERT records (deduplication handled by database)
    const result = await recordsRepo.upsertRecords(recordsWithHash);
    recordsInserted = result.inserted;
    recordsUpdated = result.updated;

    console.log(
      `[Ingestion] Inserted: ${recordsInserted}, Updated: ${recordsUpdated}`
    );
  } catch (error) {
    errorCount = 1;
    status = 'failed';
    console.error(`[Ingestion] Error:`, error);
    throw error;
  } finally {
    // Step 4: Finalize ingestion run
    await runsRepo.completeRun(runId, {
      records_fetched: recordsFetched,
      records_inserted: recordsInserted,
      records_updated: recordsUpdated,
      error_count: errorCount,
      status,
    });

    console.log(
      `[Ingestion] Completed run #${runId} - Status: ${status}, ` +
        `Fetched: ${recordsFetched}, Inserted: ${recordsInserted}, ` +
        `Updated: ${recordsUpdated}, Errors: ${errorCount}`
    );
  }
}

/**
 * Compute SHA-256 hash of raw_json content
 */
function computeContentHash(rawJson: any): string {
  const jsonString = JSON.stringify(rawJson);
  return createHash('sha256').update(jsonString).digest('hex');
}

