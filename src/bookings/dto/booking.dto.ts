import { ApiProperty } from '@nestjs/swagger';
import { Booking } from '../entities/booking.entity.js';
import { SeatDto } from './create-booking.dto.js';

export class BookingDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  showingId: string;

  @ApiProperty({ type: [SeatDto] })
  seats: SeatDto[];

  @ApiProperty({ example: 25000, description: 'Підсумкова ціна в копійках' })
  totalPrice: number;

  @ApiProperty({ format: 'date-time' })
  createdAt: Date;

  static fromEntity(booking: Booking): BookingDto {
    const dto = new BookingDto();
    dto.id = booking.id;
    dto.showingId = booking.showingId;
    dto.seats = booking.seats.map(({ row, seat }) => ({ row, seat }));
    dto.totalPrice = booking.totalPrice;
    dto.createdAt = booking.createdAt;
    return dto;
  }
}
