import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CoursesService } from './courses.service.js';
import { Course } from './entities/course.entity.js';
import type { Enrollment } from '../enrollments/entities/enrollment.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { COURSE_EVENTS_PUBLISHER } from './events/course-events.publisher.js';

describe('CoursesService', () => {
  const coursesRepository = {
    findOne: vi.fn(),
    remove: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
  };
  const courseEvents = { courseCreated: vi.fn() };
  let service: CoursesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        { provide: getRepositoryToken(Course), useValue: coursesRepository },
        { provide: COURSE_EVENTS_PUBLISHER, useValue: courseEvents },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
    vi.clearAllMocks();
  });

  describe('create', () => {
    const teacher = {
      id: 4,
      email: 'teacher@coursehub.test',
      role: UserRole.TEACHER,
    };

    it('assigns the authenticated user as owner and publishes course.created after saving', async () => {
      coursesRepository.create.mockImplementation((value: Partial<Course>) => value);
      coursesRepository.save.mockImplementation(async (value: Course) => ({ ...value, id: 7 }));

      const result = await service.create(
        { title: 'NestJS', level: 'beginner' },
        teacher,
      );

      expect(result).toEqual({ id: 7, title: 'NestJS', level: 'beginner', createdByUserId: 4 });
      expect(courseEvents.courseCreated).toHaveBeenCalledWith(result);
      expect(coursesRepository.save.mock.invocationCallOrder[0]).toBeLessThan(
        courseEvents.courseCreated.mock.invocationCallOrder[0],
      );
    });

    it('does not publish course.created when saving fails', async () => {
      coursesRepository.create.mockImplementation((value: Partial<Course>) => value);
      coursesRepository.save.mockRejectedValue(new Error('database unavailable'));

      await expect(
        service.create({ title: 'NestJS', level: 'beginner' }, teacher),
      ).rejects.toThrow('database unavailable');
      expect(courseEvents.courseCreated).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('removes a course that has no enrollments', async () => {
      const course = { id: 7, enrollments: [] as Enrollment[] } as Course;
      coursesRepository.findOne.mockResolvedValue(course);

      await expect(service.remove(7)).resolves.toBe(course);
      expect(coursesRepository.remove).toHaveBeenCalledWith(course);
    });

    it('rejects removing a course that has enrollments with 409 and keeps it', async () => {
      coursesRepository.findOne.mockResolvedValue({
        id: 7,
        enrollments: [{ id: 1 } as Enrollment],
      } as Course);

      await expect(service.remove(7)).rejects.toThrow(ConflictException);
      expect(coursesRepository.remove).not.toHaveBeenCalled();
    });

    it('rejects removing a course that does not exist with 404', async () => {
      coursesRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
      expect(coursesRepository.remove).not.toHaveBeenCalled();
    });
  });
});
