import { DatabaseService } from '../src/database/database.service';
import { DatabaseModule } from '../src/database/database.module';
import { Test } from '@nestjs/testing';

describe('DatabaseService', () => {
  it('can be resolved from its Nest module without an injected connection string', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [DatabaseModule] }).compile();

    expect(moduleRef.get(DatabaseService)).toBeDefined();
    await moduleRef.close();
  });

  it('reports a successful database query', async () => {
    const service = new DatabaseService();
    const query = jest.spyOn(service, '$queryRaw').mockResolvedValue([{ result: 1 }]);

    await expect(service.checkConnection()).resolves.toBe(true);
    expect(query).toHaveBeenCalledTimes(1);
    await service.$disconnect();
  });
});
