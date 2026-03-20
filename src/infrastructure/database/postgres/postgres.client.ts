import { Pool, PoolClient } from 'pg';
import { config } from '../../../config';

export class PostgresClient {
  private pool: Pool | null = null;

  connect(): Pool {
    if (this.pool) {
      return this.pool;
    }

    this.pool = new Pool({
      host: config.postgres.host,
      port: config.postgres.port,
      database: config.postgres.database,
      user: config.postgres.user,
      password: config.postgres.password,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });

    return this.pool;
  }

  async getClient(): Promise<PoolClient> {
    const pool = this.connect();
    return pool.connect();
  }

  async query<T = any>(text: string, params?: any[]): Promise<{ rows: T[] }> {
    const pool = this.connect();
    const result = await pool.query(text, params);
    return { rows: result.rows as T[] };
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }
}

export const postgresClient = new PostgresClient();
