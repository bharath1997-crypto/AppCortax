import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { config } from '../config';

// Create connection
const connectionString = config.database.url;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set in environment variables');
}

// Create postgres client
const client = postgres(connectionString, {
  max: 20,
  idle_timeout: 30,
  connect_timeout: 10,
});

// Create drizzle instance
export const db = drizzle(client, { schema });

// Export schema for use in other files
export * from './schema';

// Helper function to close connection (useful for testing)
export async function closeDatabase() {
  await client.end();
}


