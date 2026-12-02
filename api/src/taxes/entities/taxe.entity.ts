import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('Taxe')
export class Taxe {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 20, unique: true })
  code!: string;

  @Column({ length: 120 })
  libelle!: string;

  @Column({ type: 'text' })
  baseLegale!: string;

  @Column({ length: 12 })
  periodicite!: string;

  @Column({ type: 'int' })
  jourEcheance!: number;

  @Column({ default: true })
  active!: boolean;
}
