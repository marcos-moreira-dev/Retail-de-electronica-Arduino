import { ApiProperty } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

export class AuthSessionUserDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Administrador principal' })
  name: string;

  @ApiProperty({ example: 'admin' })
  username: string;

  @ApiProperty({ enum: RoleName, example: RoleName.ADMIN })
  role: RoleName;

  @ApiProperty({ example: true })
  active: boolean;
}

export class RoleSummaryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.ADMIN })
  name: RoleName;
}

export class LoginResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ type: AuthSessionUserDto })
  user: AuthSessionUserDto;
}

export class CurrentUserResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  roleId: number;

  @ApiProperty({ type: RoleSummaryDto })
  role: RoleSummaryDto;

  @ApiProperty({ example: 'Administrador principal' })
  name: string;

  @ApiProperty({ example: 'admin' })
  username: string;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  updatedAt: string;
}

export class SessionRevocationResponseDto {
  @ApiProperty({ example: true })
  revoked: boolean;
}
