import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { tooManyRequests } from '../common/errors/domain-errors';

type AttemptRecord = {
  count: number;
  firstFailedAt: number;
  blockedUntil?: number;
};

@Injectable()
export class AuthLoginRateLimitService {
  private readonly attempts = new Map<string, AttemptRecord>();
  private readonly enabled: boolean;
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly blockMs: number;

  constructor(private readonly configService: ConfigService) {
    this.enabled =
      this.configService.get<boolean>('jwt.loginRateLimit.enabled') ?? true;
    this.maxAttempts =
      this.configService.get<number>('jwt.loginRateLimit.maxAttempts') ?? 5;
    this.windowMs =
      this.configService.get<number>('jwt.loginRateLimit.windowMs') ?? 900000;
    this.blockMs =
      this.configService.get<number>('jwt.loginRateLimit.blockMs') ?? 900000;
  }

  assertCanAttempt(key: string) {
    if (!this.enabled) {
      return;
    }

    this.cleanupExpiredEntries();
    const now = Date.now();
    const current = this.attempts.get(key);

    if (current?.blockedUntil && current.blockedUntil > now) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((current.blockedUntil - now) / 1000),
      );

      throw tooManyRequests('Demasiados intentos de login. Intenta luego.', {
        retryAfterSeconds,
      });
    }
  }

  registerFailure(key: string) {
    if (!this.enabled) {
      return;
    }

    this.cleanupExpiredEntries();
    const now = Date.now();
    const current = this.attempts.get(key);

    if (!current || now - current.firstFailedAt > this.windowMs) {
      this.attempts.set(key, {
        count: 1,
        firstFailedAt: now,
      });
      return;
    }

    const nextCount = current.count + 1;
    this.attempts.set(key, {
      count: nextCount,
      firstFailedAt: current.firstFailedAt,
      blockedUntil: nextCount >= this.maxAttempts ? now + this.blockMs : undefined,
    });
  }

  registerSuccess(key: string) {
    if (!this.enabled) {
      return;
    }

    this.attempts.delete(key);
  }

  buildAttemptKey(input: { username: string; ip?: string | null }) {
    const normalizedIp =
      typeof input.ip === 'string' && input.ip.trim().length > 0
        ? input.ip.trim()
        : 'unknown';
    return `${input.username.toLowerCase()}::${normalizedIp}`;
  }

  private cleanupExpiredEntries() {
    const now = Date.now();

    for (const [key, value] of this.attempts.entries()) {
      const blockExpired =
        value.blockedUntil !== undefined && value.blockedUntil <= now;
      const windowExpired = now - value.firstFailedAt > this.windowMs;

      if (blockExpired || windowExpired) {
        this.attempts.delete(key);
      }
    }
  }
}
