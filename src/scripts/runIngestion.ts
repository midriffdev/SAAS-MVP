import dotenv from 'dotenv';
import { runIngestion } from '../core/ingestion';

// Load environment variables from .env file
dotenv.config();

/**
 * Manual trigger script for ingestion pipeline
 * 
 * Usage:
 *   npm run ingest
 *   or
 *   ts-node src/scripts/runIngestion.ts
 * 
 * Environment variables:
 *   DB_HOST (default: localhost)
 *   DB_PORT (default: 5432)
 *   DB_USER (default: postgres)
 *   DB_PASSWORD (default: postgres)
 *   DB_NAME (default: ingestion_db)
 */
async function main() {
  const hours = parseInt(process.argv[2] || '24', 10);

  console.log(`Starting ingestion for records from last ${hours} hours...`);

  try {
    await runIngestion(hours);
    console.log('Ingestion completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Ingestion failed:', error);
    process.exit(1);
  }
}

main();

