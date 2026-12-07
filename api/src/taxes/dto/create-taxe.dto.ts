import {
  IsString,
  IsNotEmpty,
  IsIn,
  Min,
  Max,
  IsNumber,
} from 'class-validator';

export class CreateTaxeDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  libelle!: string;

  @IsString()
  @IsNotEmpty()
  baseLegale!: string;

  @IsIn(['mensuelle', 'trimestrielle', 'annuelle'])
  periodicite!: string;

  @IsNumber()
  @Min(1)
  @Max(28)
  jourEcheance!: number;
}
