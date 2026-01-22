# Ingestion Skeleton

A minimal production-style ingestion system with a pluggable connector architecture and idempotent core ingestion pipeline.

## Architecture

### Design Principles

1. **Connector Isolation**: Connectors are completely isolated and swappable. They only fetch data and return records.
2. **Core Pipeline Responsibilities**: The core ingestion pipeline handles:
   - Content hashing (SHA-256)
   - Deduplication by `source_key`
   - Database UPSERT operations
   - Ingestion run logging
3. **Idempotency**: Running ingestion multiple times creates zero duplicates. Updates only occur when `content_hash` changes.

### Project Structure

```
src/
  connectors/
    mockConnector.ts      # Pluggable connector (isolated, no DB/hashing)
  core/
    ingestion.ts          # Core ingestion pipeline
  db/
    knex.ts               # Database connection
    repositories.ts       # Data access layer
  models/
    Record.ts             # Canonical record type
  scripts/
    runIngestion.ts       # Manual trigger script
sql/
  schema.sql              # PostgreSQL schema
```

## Setup

### Prerequisites

- Node.js (v18+)
- PostgreSQL (v12+)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:

**Option 1: Using .env file (Recommended for development)**

Create a `.env` file in the project root:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=ingestion_db
```

The application automatically loads `.env` files using `dotenv`.

**Option 2: Windows PowerShell**
```powershell
$env:DB_HOST="localhost"
$env:DB_PORT="5432"
$env:DB_USER="postgres"
$env:DB_PASSWORD="postgres"
$env:DB_NAME="ingestion_db"
```

**Option 3: Windows Command Prompt**
```cmd
set DB_HOST=localhost
set DB_PORT=5432
set DB_USER=postgres
set DB_PASSWORD=postgres
set DB_NAME=ingestion_db
```

**Option 4: Linux/Mac**
```bash
export DB_HOST=localhost
export DB_PORT=5432
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=ingestion_db
```

**Note:** If environment variables are not set, the application uses these defaults:
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_USER=postgres`
- `DB_PASSWORD=postgres`
- `DB_NAME=ingestion_db`

3. Create PostgreSQL database:

**Option A: Using psql (if PostgreSQL bin is in PATH)**
```bash
createdb ingestion_db
```

**Option B: Using psql with full path (Windows)**
Find your PostgreSQL installation directory (usually `C:\Program Files\PostgreSQL\<version>\bin\`) and run:
```powershell
& "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -U postgres ingestion_db
```
Replace `16` with your PostgreSQL version number.

**Option C: Using psql SQL command**
```powershell
# Find psql.exe path, then run:
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -c "CREATE DATABASE ingestion_db;"
```

**Option D: Using pgAdmin (GUI)**
1. Open pgAdmin
2. Right-click on "Databases" → "Create" → "Database"
3. Name it `ingestion_db`
4. Click "Save"

4. Run SQL schema:

**Option A: Using psql (if in PATH)**
```bash
psql -d ingestion_db -f sql/schema.sql
```

**Option B: Using psql with full path (Windows)**
```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d ingestion_db -f sql/schema.sql
```

**Option C: Using pgAdmin**
1. Open pgAdmin
2. Connect to your server
3. Right-click on `ingestion_db` → "Query Tool"
4. Open `sql/schema.sql` file
5. Execute the SQL

**Option D: Copy-paste SQL**
Open `sql/schema.sql`, copy all contents, and paste into any PostgreSQL client (pgAdmin, DBeaver, etc.) connected to `ingestion_db`.

## Usage

### Run Ingestion Manually

```bash
# Using npm script
npm run ingest

# Or directly with ts-node
npx ts-node src/scripts/runIngestion.ts

# Specify hours to fetch (default: 24)
npx ts-node src/scripts/runIngestion.ts 48
```

### Build for Production

```bash
npm run build
node dist/scripts/runIngestion.js
```

## SQL Schema

### `records` Table

Stores ingested records with deduplication by `source_key`:

- `id`: Primary key
- `source_key`: Unique identifier (UNIQUE constraint)
- `published_at`: Publication timestamp
- `title`: Document title
- `entity_name_raw`: Entity name
- `region`: Geographic region
- `document_url`: URL to document
- `raw_json`: Full JSON payload (JSONB)
- `content_hash`: SHA-256 hash of `raw_json` (for change detection)
- `created_at`: Record creation timestamp
- `updated_at`: Last update timestamp

### `ingestion_runs` Table

Tracks every ingestion execution:

- `id`: Primary key
- `run_started_at`: When ingestion started
- `run_completed_at`: When ingestion finished
- `records_fetched`: Number of records fetched from connector
- `records_inserted`: Number of new records inserted
- `records_updated`: Number of existing records updated
- `error_count`: Number of errors encountered
- `status`: Run status (`running`, `completed`, `failed`)

## UPSERT Logic

The system uses PostgreSQL's `ON CONFLICT` clause to handle deduplication:

1. Insert new record if `source_key` doesn't exist
2. Update existing record ONLY if `content_hash` differs
3. Running ingestion twice with same data creates zero duplicates
4. Running ingestion with changed data updates only changed records

## Connector Development

To create a new connector:

1. Create a new file in `src/connectors/`
2. Export function: `fetch_recent_records(hours: number): Promise<Record[]>`
3. Return records matching the `Record` interface
4. **DO NOT**:
   - Access database
   - Compute hashes
   - Perform deduplication
   - Log ingestion runs
   - Include business logic

Example:
```typescript
import { Record } from '../models/Record';

export async function fetch_recent_records(hours: number): Promise<Record[]> {
  // Fetch from your data source
  // Return array of Record objects
  return records;
}
```

## Record Type

The canonical `Record` type includes:

```typescript
{
  source_key: string;        // Unique identifier
  published_at: Date;         // Publication date
  title: string;              // Document title
  entity_name_raw: string;    // Entity name
  region: string;             // Geographic region
  document_url: string;       // Document URL
  raw_json: any;              // Full JSON payload
  content_hash?: string;      // Computed by core pipeline
}
```

## Testing Idempotency

To verify idempotency:

1. Run ingestion: `npm run ingest`
2. Check counts in `ingestion_runs` table
3. Run ingestion again: `npm run ingest`
4. Verify `records_inserted` is 0 and `records_updated` is 0 (if no data changed)

## License

ISC

