import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, FindOptionsWhere, Repository } from 'typeorm';
import { Course } from './entities/course.entity.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import type { AuthenticatedUser } from '../auth/types/jwt-payload.type.js';
import {
  COURSE_EVENTS_PUBLISHER,
  type CourseEventsPublisher,
} from './events/course-events.publisher.js';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly coursesRepository: Repository<Course>,
    @Inject(COURSE_EVENTS_PUBLISHER)
    private readonly courseEvents: CourseEventsPublisher,
  ) {}

  async findAll(query: CoursesQueryDto) {
    const { level, title, page, limit, sortBy, order } = query;

    const where: FindOptionsWhere<Course> = {};
    if (level) where.level = level;
    if (title) where.title = title;

    const [items, total] = await this.coursesRepository.findAndCount({
      where,
      order: { [sortBy]: order } as FindOptionsOrder<Course>,
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number): Promise<Course> {
    const course = await this.coursesRepository.findOne({ where: { id } });
    if (!course) {
      throw new NotFoundException(`Curso con id ${id} no encontrado`);
    }
    return course;
  }

  async create(
    createCourseDto: CreateCourseDto,
    actor: AuthenticatedUser,
  ): Promise<Course> {
    const course = this.coursesRepository.create({
      ...createCourseDto,
      createdByUserId: actor.id,
    });
    const saved = await this.coursesRepository.save(course);

    // Se notifica solo después de persistir: nunca se anuncia un curso que no existe.
    this.courseEvents.courseCreated(saved);
    return saved;
  }

  async remove(id: number): Promise<Course> {
    const course = await this.coursesRepository.findOne({
      where: { id },
      relations: { enrollments: true },
    });
    if (!course) {
      throw new NotFoundException(`Curso con id ${id} no encontrado`);
    }

    if (course.enrollments.length > 0) {
      throw new ConflictException(
        'No se puede eliminar un curso que tiene matrículas',
      );
    }

    await this.coursesRepository.remove(course);
    return course;
  }
}