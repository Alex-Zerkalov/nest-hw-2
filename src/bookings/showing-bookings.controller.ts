import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import { BookingsService } from './bookings.service.js';
import { BookingDto } from './dto/booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { SeatStateDto } from './dto/seat-state.dto.js';

/** Маршрути сеансу, для яких потрібні дані про бронювання. */
@ApiTags('bookings')
@Controller('showings/:id')
export class ShowingBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('seats')
  @ApiOperation({ summary: 'Отримати місця сеансу з ознакою зайнятості' })
  @ApiOkResponse({ type: [SeatStateDto] })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'id не є UUID',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findSeats(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingsService.findSeats(id);
  }

  @Get('bookings')
  @ApiOperation({ summary: 'Отримати бронювання сеансу' })
  @ApiOkResponse({ type: [BookingDto] })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'id не є UUID',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findBookings(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingsService.findByShowing(id);
  }

  @Post('bookings')
  @ApiOperation({ summary: 'Забронювати місця' })
  @ApiCreatedResponse({ type: BookingDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Порожній список, повтор місця або місця немає в залі',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Хоча б одне місце вже заброньоване',
  })
  create(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(id, dto);
  }
}
