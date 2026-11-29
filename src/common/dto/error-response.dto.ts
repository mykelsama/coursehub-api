import { ApiProperty } from '@nestjs/swagger';

/** Forma pública de todos los errores, generada por HttpErrorFilter. */
export class ErrorResponseDto {
  @ApiProperty({ example: 403 })
  statusCode: number;

  @ApiProperty({ example: '/v1/courses/7' })
  path: string;

  @ApiProperty({ example: '2026-11-28T15:04:05.000Z' })
  timestamp: string;

  @ApiProperty({
    oneOf: [
      { type: 'string', example: 'No puedes modificar este curso' },
      {
        type: 'array',
        items: { type: 'string' },
        example: ['title should not be empty'],
      },
    ],
  })
  message: string | string[];
}
