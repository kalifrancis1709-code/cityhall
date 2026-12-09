import { Test, TestingModule } from '@nestjs/testing';
import { ContribuableController } from './contribuable.controller';
import { ContribuableService } from './contribuable.service';

describe('ContribuableController', () => {
  let controller: ContribuableController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContribuableController],
      providers: [ContribuableService],
    }).compile();

    controller = module.get<ContribuableController>(ContribuableController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
