import { ApiProperty } from '@nestjs/swagger';
import { COURSE_LEVELS } from './create-course.dto.js';

export class CourseResponseDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty({ example: 'NestJS desde cero' })
  title: string;

  @ApiProperty({ enum: COURSE_LEVELS, example: 'beginner' })
  level: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4,
    description: 'Usuario que creó el curso (su propietario)',
  })
  createdByUserId: number | null;
}

class PageMetaDto {
  @ApiProperty({ example: 1 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 1 })
  totalPages: number;
}

export class CoursesPageDto {
  @ApiProperty({ type: [CourseResponseDto] })
  items: CourseResponseDto[];

  @ApiProperty({ type: PageMetaDto })
  meta: PageMetaDto;
}
