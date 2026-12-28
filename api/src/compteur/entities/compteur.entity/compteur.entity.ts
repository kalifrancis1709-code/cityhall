import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('compteur')
export class Compteur {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  nom!: string;

  @PrimaryColumn({ type: 'int' })
  annee!: number;

  @Column({ type: 'int', default: 0 })
  valeur!: number;
}
