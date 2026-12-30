import { IsDateString, IsNumber, IsPositive } from 'class-validator';

export class CreateTarifDto {
  @IsNumber()
  @IsPositive()
  montant!: number;

  @IsDateString()
  dateEffet!: string;
}
