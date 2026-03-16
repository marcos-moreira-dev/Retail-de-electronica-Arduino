import { ApiProperty } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

class UserRoleResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.ADMIN })
  name: RoleName;
}

export class UserResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  roleId: number;

  @ApiProperty({ type: UserRoleResponseDto })
  role: UserRoleResponseDto;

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
