import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class StorefrontCustomerSessionCustomerDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'Marcos Moreira' })
  fullName: string;

  @ApiPropertyOptional({ example: 'marcos@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: 'Guayaquil, Alborada etapa 3', nullable: true })
  address: string | null;
}

class StorefrontCustomerCheckoutDefaultsDto {
  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  contactPhone: string | null;

  @ApiProperty({ example: 'marcos@example.com' })
  contactEmail: string;

  @ApiPropertyOptional({ example: 'Guayaquil, Alborada etapa 3', nullable: true })
  shippingAddress: string | null;

  @ApiPropertyOptional({ example: 'Casa esquinera junto al parque', nullable: true })
  shippingReference: string | null;

  @ApiPropertyOptional({ example: 1, nullable: true })
  preferredAddressId: number | null;
}

class StorefrontCustomerSessionAccountDto {
  @ApiProperty({ example: 4 })
  id: number;

  @ApiProperty({ example: 'GOOGLE' })
  provider: 'GOOGLE';

  @ApiProperty({ example: 'marcos@example.com' })
  email: string;

  @ApiProperty({ example: true })
  emailVerified: boolean;

  @ApiPropertyOptional({
    example: 'https://lh3.googleusercontent.com/a/default-user',
    nullable: true,
  })
  avatarUrl: string | null;
}

export class StorefrontCustomerSessionResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ type: StorefrontCustomerSessionAccountDto })
  account: StorefrontCustomerSessionAccountDto;

  @ApiProperty({ type: StorefrontCustomerSessionCustomerDto })
  customer: StorefrontCustomerSessionCustomerDto;

  @ApiProperty({ type: StorefrontCustomerCheckoutDefaultsDto })
  checkoutDefaults: StorefrontCustomerCheckoutDefaultsDto;
}

export class StorefrontCustomerProfileResponseDto {
  @ApiProperty({ type: StorefrontCustomerSessionAccountDto })
  account: StorefrontCustomerSessionAccountDto;

  @ApiProperty({ type: StorefrontCustomerSessionCustomerDto })
  customer: StorefrontCustomerSessionCustomerDto;

  @ApiProperty({ type: StorefrontCustomerCheckoutDefaultsDto })
  checkoutDefaults: StorefrontCustomerCheckoutDefaultsDto;
}

export class StorefrontSessionRevocationResponseDto {
  @ApiProperty({ example: true })
  revoked: boolean;
}
