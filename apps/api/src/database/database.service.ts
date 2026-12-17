import { Injectable, OnModuleDestroy, OnModuleInit, Optional } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

function createAdapter(connectionString: string | undefined) {
  if (!connectionString) throw new Error('DATABASE_URL must be configured before connecting to the database.');
  return new PrismaPg({ connectionString });
}

@Injectable()
export class DatabaseService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(@Optional() connectionString?: string) {
    super({ adapter: createAdapter(connectionString ?? process.env.DATABASE_URL) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
 
  async checkConnection(): Promise<boolean> {
    await this.$queryRaw`SELECT 1`;
    return true;
  }
}
