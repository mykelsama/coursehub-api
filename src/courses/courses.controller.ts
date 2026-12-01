import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  forwardRef,
  Inject,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CoursesService } from './courses.service.js';
import { UpdateCourseUseCase } from './use-cases/update-course.use-case.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import {
  CourseResponseDto,
  CoursesPageDto,
} from './dto/course-response.dto.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { EnrollmentsService } from '../enrollments/enrollments.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
import { ParseIntPipe } from '../students/pipes/parse-int.pipe.js';
import type { AuthenticatedUser } from '../auth/types/jwt-payload.type.js';

@ApiTags('courses')
@ApiBadRequestResponse({
  description: 'Datos o parámetros inválidos (por ejemplo, id no numérico)',
  type: ErrorResponseDto,
})
@Controller({ path: 'courses', version: '1' })
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly updateCourseUseCase: UpdateCourseUseCase,
    @Inject(forwardRef(() => EnrollmentsService))
    private readonly enrollmentsService: EnrollmentsService,
  ) {}

  @Get(':id/enrollments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lista las matrículas de un curso (teacher o admin)' })
  @ApiOkResponse({ description: 'Matrículas del curso' })
  @ApiUnauthorizedResponse({ description: 'Falta el token o es inválido', type: ErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no es teacher ni admin', type: ErrorResponseDto })
  findEnrollments(@Param('id', ParseIntPipe) id: number) {
    return this.enrollmentsService.findByCourse(id);
  }

  @Get()
  @ApiOperation({ summary: 'Lista cursos con filtros, paginación y orden (público)' })
  @ApiOkResponse({ type: CoursesPageDto })
  findAll(@Query() query: CoursesQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtiene un curso por id (público)' })
  @ApiOkResponse({ type: CourseResponseDto })
  @ApiNotFoundResponse({ description: 'El curso no existe', type: ErrorResponseDto })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crea un curso (teacher o admin)',
    description: 'El usuario autenticado queda como propietario (createdByUserId).',
  })
  @ApiCreatedResponse({ type: CourseResponseDto })
  @ApiUnauthorizedResponse({ description: 'Falta el token o es inválido', type: ErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no es teacher ni admin', type: ErrorResponseDto })
  create(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.coursesService.create(createCourseDto, user);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualiza un curso (propietario o admin)',
    description: 'Un teacher solo puede modificar los cursos que creó; un admin, cualquiera.',
  })
  @ApiOkResponse({ type: CourseResponseDto })
  @ApiUnauthorizedResponse({ description: 'Falta el token o es inválido', type: ErrorResponseDto })
  @ApiForbiddenResponse({
    description: 'Rol insuficiente o el teacher no es el propietario',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'El curso no existe', type: ErrorResponseDto })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCourseDto: UpdateCourseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.updateCourseUseCase.execute(id, updateCourseDto, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Elimina un curso sin matrículas (solo admin)' })
  @ApiOkResponse({ description: 'Curso eliminado', type: CourseResponseDto })
  @ApiUnauthorizedResponse({ description: 'Falta el token o es inválido', type: ErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no es admin', type: ErrorResponseDto })
  @ApiNotFoundResponse({ description: 'El curso no existe', type: ErrorResponseDto })
  @ApiConflictResponse({ description: 'El curso tiene matrículas', type: ErrorResponseDto })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.remove(id);
  }
}
