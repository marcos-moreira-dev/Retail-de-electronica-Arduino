import { ConfigService } from '@nestjs/config';

export function getRequiredConfig(configService: ConfigService, key: string): string {
  const value = configService.get<string>(key);

  if (!value || value.trim().length === 0) {
    throw new Error(`[CONFIG] Missing required config value: ${key}`);
  }

  return value.trim();
}
