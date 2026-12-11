import { type } from 'os';
import { ContribuableType } from '../entities/contribuable.entity';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsEnum,
  MaxLength,
} from 'class-validator';

export class CreateContribuableDto {
  @IsEnum(ContribuableType)
  @IsNotEmpty({ message: 'Le type est requis' })
  type!: ContribuableType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nom!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  responsableNom!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  telephone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  pieceIdentite?: string;

  @IsString()
  @IsNotEmpty()
  adresse!: string;

  @IsUUID()
  zoneId!: string;

  @IsUUID()
  activiteId!: string;
}
