import type { DataSourceOptions } from 'typeorm';
import { BookingSeat } from '../bookings/entities/booking-seat.entity.js';
import { Booking } from '../bookings/entities/booking.entity.js';
import type { EnvironmentVariables } from '../config/env.validation.js';
import { Film } from '../films/entities/film.entity.js';
import { Hall } from '../halls/entities/hall.entity.js';
import { Showing } from '../showings/entities/showing.entity.js';
import { migrations } from './migrations/index.js';

type DatabaseEnv = Pick<
  EnvironmentVariables,
  'DB_HOST' | 'DB_PORT' | 'DB_USER' | 'DB_PASSWORD' | 'DB_NAME'
>;

/** Єдиний опис підключення для застосунку, CLI TypeORM і seed. */
export function buildDatabaseOptions(env: DatabaseEnv): DataSourceOptions {
  return {
    type: 'postgres',
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    uuidExtension: 'pgcrypto',
    entities: [Film, Hall, Showing, Booking, BookingSeat],
    migrations,
    synchronize: false,
  };
}
