import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Encaissement } from '../../encaissements/entities/encaissement.entity';

@Entity('quittance')
export class Quittance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 30, unique: true })
  numero!: string;

  @Column({
    name: 'jeton_verification',
    type: 'varchar',
    length: 32,
  })
  jetonVerification!: string;

  @Column({
    name: 'encaissement_id',
    type: 'uuid',
    unique: true,
  })
  encaissementId!: string;

  @OneToOne(() => Encaissement)
  @JoinColumn({ name: 'encaissement_id' })
  encaissement!: Encaissement;

  @CreateDateColumn({ name: 'date_emission' })
  dateEmission!: Date;
}
