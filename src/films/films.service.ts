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
} from '../database/database-errors.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './entities/film.entity.js';

@Injectable()
export class FilmsService {
  constructor(
    @InjectRepository(Film)
    private readonly filmsRepository: Repository<Film>,
  ) {}

  create(dto: CreateFilmDto): Promise<Film> {
    return this.filmsRepository.save(this.filmsRepository.create(dto));
  }

  findAll(): Promise<Film[]> {
    return this.filmsRepository.find({ order: { title: 'ASC', id: 'ASC' } });
  }

  exists(id: string): Promise<boolean> {
    return this.filmsRepository.existsBy({ id });
  }

  async findOne(id: string): Promise<Film> {
    const film = await this.filmsRepository.findOneBy({ id });
    if (!film) {
      throw new NotFoundException(`Фільм з id ${id} не знайдено`);
    }
    return film;
  }

  async update(id: string, dto: UpdateFilmDto): Promise<Film> {
    const film = await this.findOne(id);
    film.title = dto.title ?? film.title;
    film.durationMinutes = dto.durationMinutes ?? film.durationMinutes;
    film.releaseYear = dto.releaseYear ?? film.releaseYear;
    return this.filmsRepository.save(film);
  }

  async remove(id: string): Promise<void> {
    try {
      const { affected } = await this.filmsRepository.delete({ id });
      if (!affected) {
        throw new NotFoundException(`Фільм з id ${id} не знайдено`);
      }
    } catch (error) {
      if (isDatabaseError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          'Фільм не можна видалити: на нього посилаються сеанси',
        );
      }
      throw error;
    }
  }
}
