import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';

import { Contribuable } from './contribuable.entity';
import { Taxe } from '../../taxes/entities/taxe.entity';

@Entity('assujettissement')
@Check(`"origine" IN ('auto', 'manuel')`)
@Check(`"origine" <> 'manuel' OR "motif" IS NOT NULL`)
export class Assujettissement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'contribuable_id', type: 'uuid' })
  contribuableId!: string;

  @ManyToOne(() => Contribuable)
  @JoinColumn({ name: 'contribuable_id' })
  contribuable!: Contribuable;

  @Column({ name: 'taxe_id', type: 'uuid' })
  taxeId!: string;

  @ManyToOne(() => Taxe)
  @JoinColumn({ name: 'taxe_id' })
  taxe!: Taxe;

  @Column({ length: 10 })
  origine!: string;

  @Column({ type: 'text', nullable: true })
  motif!: string | null;

  @Column({ name: 'date_debut', type: 'date' })
  dateDebut!: string;

  @Column({
    name: 'date_fin',
    type: 'date',
    nullable: true,
  })
  dateFin?: string | null;
}
