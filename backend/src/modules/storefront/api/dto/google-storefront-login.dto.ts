import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class GoogleStorefrontLoginDto {
  @ApiProperty({
    description: 'Google ID token emitido por Google Identity Services en frontend',
  })
  @IsString()
  @MinLength(20)
  idToken: string;
}
