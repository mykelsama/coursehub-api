import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export class CreateCourseDto {
  @ApiProperty({ example: 'NestJS desde cero' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ enum: COURSE_LEVELS, example: 'beginner' })
  @IsIn(COURSE_LEVELS)
  level: string;
}
