import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';

import { Taxe } from './taxe.entity';
import { Activity } from '../../activities/entities/activity.entity';

@Entity('taxe_activite')
export class TaxeActivite {
  @PrimaryColumn({ name: 'taxe_id', type: 'uuid' })
  taxeId!: string;

  @ManyToOne(() => Taxe)
  @JoinColumn({ name: 'taxe_id' })
  taxe!: Taxe;

  @PrimaryColumn({ name: 'activite_id', type: 'uuid' })
  activiteId!: string;

  @ManyToOne(() => Activity)
  @JoinColumn({ name: 'activite_id' })
  activite!: Activity;
}
