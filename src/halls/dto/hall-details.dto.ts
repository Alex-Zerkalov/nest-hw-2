import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Hall } from '../entities/hall.entity.js';

export class HallSeatDto {
  @ApiProperty({ example: 1 })
  row: number;

  @ApiProperty({ example: 4 })
  seat: number;
}

export class HallDetailsDto extends OmitType(Hall, ['showings']) {
  @ApiProperty({ type: [HallSeatDto], description: 'Усі місця залу' })
  seats: HallSeatDto[];
}
