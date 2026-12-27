import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FilmsService } from '../films/films.service.js';
import { HallsService } from '../halls/halls.service.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { FindShowingsDto, SortOrder } from './dto/find-showings.dto.js';
import { ShowingPageDto } from './dto/showing-page.dto.js';
import { ShowingViewDto } from './dto/showing-view.dto.js';
import { Showing } from './entities/showing.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class ShowingsService {
  constructor(
    @InjectRepository(Showing)
    private readonly showingsRepository: Repository<Showing>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  async create(dto: CreateShowingDto): Promise<Showing> {
    // Тут 400, а не 404: помилка в тілі запиту, а не в адресі
    if (!(await this.filmsService.exists(dto.filmId))) {
      throw new BadRequestException(`Фільм з id ${dto.filmId} не знайдено`);
    }
    if (!(await this.hallsService.exists(dto.hallId))) {
      throw new BadRequestException(`Зал з id ${dto.hallId} не знайдено`);
    }

    const startsAt = new Date(dto.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new BadRequestException('startsAt має бути датою ISO 8601');
    }
    if (startsAt <= new Date()) {
      throw new BadRequestException('startsAt має бути в майбутньому');
    }

    return this.showingsRepository.save(
      this.showingsRepository.create({
        filmId: dto.filmId,
        hallId: dto.hallId,
        startsAt,
        price: dto.price,
      }),
    );
  }

  async findAll(query: FindShowingsDto): Promise<ShowingPageDto> {
    const { filmId, date, page, limit, sort } = query;

    const builder = this.showingsRepository
      .createQueryBuilder('showing')
      .innerJoinAndSelect('showing.film', 'film')
      .innerJoinAndSelect('showing.hall', 'hall')
      .orderBy('showing.startsAt', sort === SortOrder.Desc ? 'DESC' : 'ASC')
      .addOrderBy('showing.id', 'ASC')
      .offset((page - 1) * limit)
      .limit(limit);

    if (filmId) {
      builder.andWhere('showing.filmId = :filmId', { filmId });
    }
    if (date) {
      const from = new Date(`${date}T00:00:00.000Z`);
      const to = new Date(from.getTime() + DAY_MS);
      builder.andWhere('showing.startsAt >= :from AND showing.startsAt < :to', {
        from,
        to,
      });
    }

    const [showings, total] = await builder.getManyAndCount();
    return {
      items: showings.map((showing) => this.toView(showing)),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string): Promise<Showing> {
    const showing = await this.showingsRepository.findOne({
      where: { id },
      relations: { film: true, hall: true },
    });
    if (!showing) {
      throw new NotFoundException(`Сеанс з id ${id} не знайдено`);
    }
    return showing;
  }

  async findOneView(id: string): Promise<ShowingViewDto> {
    return this.toView(await this.findOne(id));
  }

  private toView(showing: Showing): ShowingViewDto {
    return {
      id: showing.id,
      filmTitle: showing.film.title,
      hallName: showing.hall.name,
      startsAt: showing.startsAt,
      price: showing.price,
    };
  }
}
