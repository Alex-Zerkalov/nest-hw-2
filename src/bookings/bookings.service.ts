import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, type FindOptionsWhere, Repository } from 'typeorm';
import {
  isDatabaseError,
  UNIQUE_VIOLATION,
} from '../database/database-errors.js';
import { Hall } from '../halls/entities/hall.entity.js';
import { HallsService } from '../halls/halls.service.js';
import { ShowingsService } from '../showings/showings.service.js';
import { BookingDto } from './dto/booking.dto.js';
import { CreateBookingDto, SeatDto } from './dto/create-booking.dto.js';
import { SeatStateDto } from './dto/seat-state.dto.js';
import { BookingSeat } from './entities/booking-seat.entity.js';
import { Booking } from './entities/booking.entity.js';

const seatKey = ({ row, seat }: SeatDto) => `${row}:${seat}`;

@Injectable()
export class BookingsService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    @InjectRepository(BookingSeat)
    private readonly seatsRepository: Repository<BookingSeat>,
    private readonly showingsService: ShowingsService,
    private readonly hallsService: HallsService,
  ) {}

  findAll(): Promise<BookingDto[]> {
    return this.findBookings({});
  }

  async findByShowing(showingId: string): Promise<BookingDto[]> {
    await this.showingsService.findOne(showingId);
    return this.findBookings({ showingId });
  }

  async findSeats(showingId: string): Promise<SeatStateDto[]> {
    const { hall } = await this.showingsService.findOne(showingId);
    const bookedSeats = await this.seatsRepository.findBy({ showingId });
    const booked = new Set(bookedSeats.map(seatKey));

    return this.hallsService.buildSeats(hall).map(({ row, seat }) => ({
      row,
      seat,
      isBooked: booked.has(seatKey({ row, seat })),
    }));
  }

  async create(showingId: string, dto: CreateBookingDto): Promise<BookingDto> {
    const showing = await this.showingsService.findOne(showingId);
    this.assertSeatsInHall(dto.seats, showing.hall);
    // Однаковий порядок запису не дає паралельним транзакціям із тими самими
    // місцями взаємно заблокувати одна одну
    const seats = dto.seats.toSorted(
      (a, b) => a.row - b.row || a.seat - b.seat,
    );

    // Зайнятість перевіряє унікальний індекс, а не попередній запит: між
    // перевіркою і записом місце міг би зайняти інший клієнт
    try {
      return await this.dataSource.transaction(async (manager) => {
        const booking = await manager.save(
          manager.create(Booking, {
            showingId,
            totalPrice: showing.price * seats.length,
          }),
        );
        booking.seats = await manager.save(
          seats.map(({ row, seat }) =>
            manager.create(BookingSeat, {
              bookingId: booking.id,
              showingId,
              row,
              seat,
            }),
          ),
        );
        return BookingDto.fromEntity(booking);
      });
    } catch (error) {
      if (isDatabaseError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException('Одне або кілька місць уже заброньовані');
      }
      throw error;
    }
  }

  /** Місця бронювання видаляє база каскадом. */
  async remove(id: string): Promise<void> {
    const { affected } = await this.bookingsRepository.delete({ id });
    if (!affected) {
      throw new NotFoundException(`Бронювання з id ${id} не знайдено`);
    }
  }

  private async findBookings(
    where: FindOptionsWhere<Booking>,
  ): Promise<BookingDto[]> {
    const bookings = await this.bookingsRepository.find({
      where,
      relations: { seats: true },
      order: {
        createdAt: 'ASC',
        id: 'ASC',
        seats: { row: 'ASC', seat: 'ASC' },
      },
    });
    return bookings.map((booking) => BookingDto.fromEntity(booking));
  }

  private assertSeatsInHall(seats: SeatDto[], hall: Hall): void {
    const outside = seats.find(
      ({ row, seat }) => row > hall.rows || seat > hall.seatsPerRow,
    );
    if (outside) {
      throw new BadRequestException(
        `У залі немає місця: ряд ${outside.row}, місце ${outside.seat}`,
      );
    }
  }
}
