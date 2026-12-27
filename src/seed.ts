import { type DeepPartial, EntityManager } from 'typeorm';
import { BookingSeat } from './bookings/entities/booking-seat.entity.js';
import { Booking } from './bookings/entities/booking.entity.js';
import dataSource from './database/data-source.js';
import { Film } from './films/entities/film.entity.js';
import { Hall } from './halls/entities/hall.entity.js';
import { Showing } from './showings/entities/showing.entity.js';

const FILMS = [
  { title: 'Дюна', durationMinutes: 155, releaseYear: 2021 },
  { title: 'Тіні забутих предків', durationMinutes: 97, releaseYear: 1965 },
];

const HALLS = [
  { name: 'Синій зал', rows: 5, seatsPerRow: 8 },
  { name: 'Червоний зал', rows: 3, seatsPerRow: 5 },
];

// Індекси фільму й залу з масивів вище
const SHOWINGS = [
  { film: 0, hall: 0, startsAt: '2030-06-15T15:00:00.000Z', price: 18000 },
  { film: 1, hall: 1, startsAt: '2030-06-16T17:30:00.000Z', price: 12500 },
  { film: 0, hall: 1, startsAt: '2030-06-17T18:00:00.000Z', price: 15000 },
  { film: 1, hall: 0, startsAt: '2030-06-18T16:00:00.000Z', price: 12500 },
];

const BOOKED_SEATS = [
  { row: 1, seat: 1 },
  { row: 1, seat: 2 },
];

/** Наявні записи не дублюються, тож seed можна запускати повторно. */
async function seed(manager: EntityManager): Promise<void> {
  const films: Film[] = [];
  for (const film of FILMS) {
    const { title, releaseYear } = film;
    films.push(
      (await manager.findOneBy(Film, { title, releaseYear })) ??
        (await manager.save(manager.create(Film, film))),
    );
  }

  const halls: Hall[] = [];
  for (const hall of HALLS) {
    halls.push(
      (await manager.findOneBy(Hall, { name: hall.name })) ??
        (await manager.save(manager.create(Hall, hall))),
    );
  }

  const showings: Showing[] = [];
  for (const { film, hall, startsAt, price } of SHOWINGS) {
    const key = {
      filmId: films[film].id,
      hallId: halls[hall].id,
      startsAt: new Date(startsAt),
    };
    const values: DeepPartial<Showing> = { ...key, price };
    showings.push(
      (await manager.findOneBy(Showing, key)) ??
        (await manager.save(manager.create(Showing, values))),
    );
  }

  const [{ id: showingId, price }] = showings;
  if (!(await manager.existsBy(Booking, { showingId }))) {
    const booking = await manager.save(
      manager.create(Booking, {
        showingId,
        totalPrice: price * BOOKED_SEATS.length,
      }),
    );
    await manager.save(
      BOOKED_SEATS.map((seat) =>
        manager.create(BookingSeat, {
          ...seat,
          showingId,
          bookingId: booking.id,
        }),
      ),
    );
  }
}

await dataSource.initialize();
try {
  await dataSource.transaction(seed);
  console.log('Базу заповнено початковими даними');
} finally {
  await dataSource.destroy();
}
