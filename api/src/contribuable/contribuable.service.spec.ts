import { Test, TestingModule } from '@nestjs/testing';
import { ContribuableService } from './contribuable.service';

describe('ContribuableService', () => {
  let service: ContribuableService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContribuableService],
    }).compile();

    service = module.get<ContribuableService>(ContribuableService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
