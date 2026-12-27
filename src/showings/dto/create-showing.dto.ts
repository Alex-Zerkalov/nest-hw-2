import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsUUID, Max, Min } from 'class-validator';

export class CreateShowingDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  hallId: string;

  @ApiProperty({
    format: 'date-time',
    example: '2030-06-15T18:00:00.000Z',
    description: 'Час початку в майбутньому, ISO 8601',
  })
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAt: string;

  @ApiProperty({
    example: 12500,
    minimum: 1,
    maximum: 200_000,
    description: 'Ціна квитка в копійках',
  })
  @IsInt()
  @Min(1)
  @Max(200_000)
  price: number;
}
