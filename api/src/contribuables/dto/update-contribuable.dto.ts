import { PartialType } from '@nestjs/mapped-types';
import { CreateContribuableDto } from './create-contribuable.dto';

export class UpdateContribuableDto extends PartialType(CreateContribuableDto) {}
