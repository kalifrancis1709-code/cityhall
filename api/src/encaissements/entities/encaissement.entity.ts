import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Creance } from 'src/creances/entities/creance.entity/creance.entity';

@Entity('encaissement')
export class Encaissement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'creance_id', type: 'uuid' })
  creanceId!: string;

  @ManyToOne(() => Creance)
  @JoinColumn({ name: 'creance_id' })
  creance!: Creance;

  @Column({ name: 'collecteur_id', type: 'int' })
  collecteurId!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'collecteur_id' })
  collecteur!: User;

  @Column({ type: 'int' })
  montant!: number;

  @Column({ name: 'mode_paiement', length: 30, default: 'especes' })
  modePaiement!: string;

  @CreateDateColumn({ name: 'date_encaissement' })
  dateEncaissement!: Date;
}
