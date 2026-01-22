import knex, { Knex } from 'knex';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

/**
 * Knex database connection configuration
 * Reads connection details from environment variables
 */
const config: Knex.Config = {
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'ingestion_db',
  },
  pool: {
    min: 2,
    max: 10,
  },
};

export const db = knex(config);

