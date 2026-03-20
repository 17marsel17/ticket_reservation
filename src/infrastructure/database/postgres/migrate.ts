import { postgresClient } from './postgres.client';

export async function migrate(): Promise<void> {
  const client = await postgresClient.getClient();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS reservations (
        id UUID PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        seat_id VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        confirmed_at TIMESTAMP WITH TIME ZONE,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_reservations_seat_id 
      ON reservations(seat_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_reservations_user_id 
      ON reservations(user_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_reservations_status 
      ON reservations(status);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_reservations_expires_at 
      ON reservations(expires_at);
    `);

    console.log('Database migrations completed successfully');
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
