import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FOREIGN_KEY_VIOLATION,
  isDatabaseError,
  UNIQUE_VIOLATION,
} from '../database/database-errors.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallDetailsDto, HallSeatDto } from './dto/hall-details.dto.js';
import { Hall } from './entities/hall.entity.js';

@Injectable()
export class HallsService {
  constructor(
    @InjectRepository(Hall)
    private readonly hallsRepository: Repository<Hall>,
  ) {}

  async create(dto: CreateHallDto): Promise<Hall> {
    try {
      return await this.hallsRepository.save(this.hallsRepository.create(dto));
    } catch (error) {
      if (isDatabaseError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException(`Зал з назвою «${dto.name}» вже існує`);
      }
      throw error;
    }
  }

  findAll(): Promise<Hall[]> {
    return this.hallsRepository.find({ order: { name: 'ASC' } });
  }

  exists(id: string): Promise<boolean> {
    return this.hallsRepository.existsBy({ id });
  }

  async findOne(id: string): Promise<Hall> {
    const hall = await this.hallsRepository.findOneBy({ id });
    if (!hall) {
      throw new NotFoundException(`Зал з id ${id} не знайдено`);
    }
    return hall;
  }

  async findOneWithSeats(id: string): Promise<HallDetailsDto> {
    const hall = await this.findOne(id);
    return Object.assign(new HallDetailsDto(), hall, {
      seats: this.buildSeats(hall),
    });
  }

  /** Розгортає rows × seatsPerRow у перелік місць. */
  buildSeats(hall: Pick<Hall, 'rows' | 'seatsPerRow'>): HallSeatDto[] {
    return Array.from({ length: hall.rows * hall.seatsPerRow }, (_, index) => ({
      row: Math.floor(index / hall.seatsPerRow) + 1,
      seat: (index % hall.seatsPerRow) + 1,
    }));
  }

  async remove(id: string): Promise<void> {
    try {
      const { affected } = await this.hallsRepository.delete({ id });
      if (!affected) {
        throw new NotFoundException(`Зал з id ${id} не знайдено`);
      }
    } catch (error) {
      if (isDatabaseError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          'Зал не можна видалити: на нього посилаються сеанси',
        );
      }
      throw error;
    }
  }
}
