import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

class AuditUserRoleDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.ADMIN })
  name: RoleName;
}

class AuditUserDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Administrador principal' })
  name: string;

  @ApiProperty({ example: 'admin' })
  username: string;

  @ApiProperty({ type: AuditUserRoleDto })
  role: AuditUserRoleDto;
}

export class AuditLogResponseDto {
  @ApiProperty({ example: 20 })
  id: number;

  @ApiProperty({ example: 'catalog' })
  module: string;

  @ApiProperty({ example: 'product.create' })
  action: string;

  @ApiProperty({ example: 'product' })
  entityType: string;

  @ApiPropertyOptional({ example: 5, nullable: true })
  entityId: number | null;

  @ApiProperty({ example: 'Producto creado: Arduino Uno R3' })
  summary: string;

  @ApiPropertyOptional({ example: '7f9a3c2b', nullable: true })
  requestId: string | null;

  @ApiPropertyOptional({ example: 1, nullable: true })
  userId: number | null;

  @ApiPropertyOptional({
    type: Object,
    additionalProperties: true,
    nullable: true,
  })
  metadata: Record<string, unknown> | null;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiPropertyOptional({ type: AuditUserDto, nullable: true })
  user: AuditUserDto | null;
}
