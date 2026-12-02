import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Check,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Taxe } from './taxe.entity';

@Entity('taxe_version')
@Unique(['taxeId', 'dateEffet'])
@Check('"montant" > 0')
export class TaxeVersion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'taxe_id', type: 'uuid' })
  taxeId!: string;

  @ManyToOne(() => Taxe)
  @JoinColumn({ name: 'taxe_id' })
  taxe!: Taxe;

  @Column({ type: 'int' })
  montant!: number;

  @Column({ name: 'date_effet', type: 'date' })
  dateEffet!: string;

  @Column({ name: 'cree_par', type: 'uuid' })
  creePar!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'cree_par' })
  createur!: User;
}
