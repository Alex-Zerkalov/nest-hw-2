import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity.js';
import { Film } from '../../films/entities/film.entity.js';
import { Hall } from '../../halls/entities/hall.entity.js';

@Entity('showings')
export class Showing {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ format: 'uuid' })
  @Column({ name: 'film_id', type: 'uuid' })
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @Column({ name: 'hall_id', type: 'uuid' })
  hallId: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T18:00:00.000Z' })
  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ціна квитка в копійках' })
  @Column({ type: 'integer' })
  price: number;

  // Без каскаду: база не дасть видалити фільм або зал, що має сеанси
  @ManyToOne(() => Film, (film) => film.showings, { nullable: false })
  @JoinColumn({ name: 'film_id' })
  film: Relation<Film>;

  @ManyToOne(() => Hall, (hall) => hall.showings, { nullable: false })
  @JoinColumn({ name: 'hall_id' })
  hall: Relation<Hall>;

  @OneToMany(() => Booking, (booking) => booking.showing)
  bookings: Relation<Booking[]>;
}
