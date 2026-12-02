import { Entity, PrimaryColumn } from 'typeorm';

@Entity('compteur')
export class Compteur {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  nom!: string;

  @PrimaryColumn({ type: 'int' })
  annee!: number;

  @PrimaryColumn({ type: 'int', default: 0 })
  valeur!: number;
}
