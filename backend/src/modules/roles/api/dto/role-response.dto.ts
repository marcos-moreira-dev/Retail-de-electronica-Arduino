import { ApiProperty } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

export class RoleResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.ADMIN })
  name: RoleName;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;
}
