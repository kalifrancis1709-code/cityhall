
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateContribuableDto {
  @IsString()
  @IsNotEmpty()
  type!: string;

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
