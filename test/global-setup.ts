import { DataSource } from 'typeorm';
import { validateEnv } from '../src/config/env.validation.js';
import { buildDatabaseOptions } from '../src/database/database.config.js';

export const TEST_DB_NAME = 'cinema_test';

/** Створює порожню тестову базу, щоб тести не змінювали робочу. */
export default async function setup(): Promise<void> {
  process.loadEnvFile('.env');
  const env = validateEnv(process.env);

  const admin = new DataSource({
    ...buildDatabaseOptions(env),
    migrations: [],
  });
  await admin.initialize();
  await admin.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`);
  await admin.query(`CREATE DATABASE "${TEST_DB_NAME}"`);
  await admin.destroy();

  const test = new DataSource(
    buildDatabaseOptions({ ...env, DB_NAME: TEST_DB_NAME }),
  );
  await test.initialize();
  await test.runMigrations();
  await test.destroy();
}
