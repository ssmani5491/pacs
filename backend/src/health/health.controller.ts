import { Controller, Get } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from '../auth/public.decorator';

// version.json is written at image build time (Dockerfile.allinone) directly
// under /opt/backend, the backend's WORKDIR. This compiled file runs from
// /opt/backend/dist/src/health/health.controller.js, so version.json is
// three levels up. The dev compose stack runs straight from source with no
// version.json — devBuild:true lets the frontend show "dev build" instead of
// erroring.
function readVersionInfo() {
  try {
    const raw = readFileSync(join(__dirname, '..', '..', '..', 'version.json'), 'utf8');
    return { ...JSON.parse(raw), devBuild: false };
  } catch {
    return { version: 'unknown', gitSha: 'unknown', gitBranch: 'unknown', buildDate: 'unknown', devBuild: true };
  }
}

export const VERSION_INFO = readVersionInfo();

@Controller()
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Public()
  @Get('health')
  async check() {
    let db = 'down';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      db = 'up';
    } catch {
      db = 'down';
    }
    return { status: 'ok', db, time: new Date().toISOString() };
  }

  // Any logged-in user (no @Public, no secrets in version.json) — guarded by
  // the global JwtAuthGuard the same way as every other non-@Public route.
  @Get('system/version')
  async version() {
    return VERSION_INFO;
  }
}
