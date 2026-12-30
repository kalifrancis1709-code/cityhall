import { IsInt, IsUUID, Min } from 'class-validator';

export class CreateEncaissementDto {
  @IsUUID()
  creanceId!: string;

  @IsInt()
  @Min(1)
  montant!: number;
}
