import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../users/user-role.enum.js';

export class AuthenticatedUserDto {
  @ApiProperty({ example: 4 })
  id: number;

  @ApiProperty({ example: 'ana@example.com' })
  email: string;

  @ApiProperty({ enum: UserRole, example: UserRole.STUDENT })
  role: UserRole;
}

export class UserResponseDto extends AuthenticatedUserDto {
  @ApiProperty({ example: '2026-11-28T15:04:05.000Z' })
  createdAt: Date;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'JWT para el encabezado Authorization: Bearer <token>' })
  accessToken: string;

  @ApiProperty({ type: UserResponseDto })
  user: UserResponseDto;
}
