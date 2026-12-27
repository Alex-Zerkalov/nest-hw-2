import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.validation.js';
import { buildDatabaseOptions } from './database.config.js';

// CLI TypeORM працює поза NestJS, тому .env тут читається без ConfigModule
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default new DataSource(buildDatabaseOptions(validateEnv(process.env)));
