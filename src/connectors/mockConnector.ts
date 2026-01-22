import { Record } from '../models/Record';

/**
 * Mock connector for testing ingestion pipeline
 * 
 * STRICT RULES:
 * - NO database access
 * - NO hashing
 * - NO deduplication
 * - NO alert logic
 * - NO ingestion logic
 * 
 * This connector ONLY fetches and returns raw records
 */
export async function fetch_recent_records(hours: number): Promise<Record[]> {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 100));

  // Generate mock records based on hours parameter
  const now = new Date();
  const records: Record[] = [];

  // Generate 3-5 mock records
  const count = 3 + Math.floor(Math.random() * 3);

  for (let i = 0; i < count; i++) {
    const publishedAt = new Date(now.getTime() - Math.random() * hours * 60 * 60 * 1000);
    
    records.push({
      source_key: `mock-record-${Date.now()}-${i}`,
      published_at: publishedAt,
      title: `Mock Document ${i + 1}`,
      entity_name_raw: `Entity ${i + 1}`,
      region: ['US', 'EU', 'APAC'][i % 3],
      document_url: `https://example.com/document-${i + 1}.pdf`,
      raw_json: {
        id: `doc-${i + 1}`,
        title: `Mock Document ${i + 1}`,
        content: `This is mock content for document ${i + 1}`,
        metadata: {
          source: 'mock',
          version: 1,
        },
      },
    });
  }

  return records;
}

