import { IsString } from 'class-validator';
import { IsNotEmpty } from 'class-validator';
import { MaxLength } from 'class-validator';
import { IsOptional } from 'class-validator';

export class CreateZoneDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  localization?: string;
}
