import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Activity } from '../../activities/entities/activity.entity';
import { User } from '../../users/entities/user.entity';
import { Zone } from '../../zone/entities/zone.entity';

@Entity('contribuable')
@Index(['telephone'])
@Index(['zoneId'])
@Index(['statut'])
export class Contribuable {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 20, unique: true })
  code!: string;

  @Column({ length: 10 })
  type!: string;

  @Column({ length: 150 })
  nom!: string;

  @Column({ name: 'responsable_nom', length: 120 })
  responsableNom!: string;

  @Column({ length: 20 })
  telephone!: string;

  @Column({
    name: 'piece_identite',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  pieceIdentite?: string | null;

  @Column({ type: 'text' })
  adresse!: string;

  @Column({ name: 'zone_id', type: 'uuid' })
  zoneId!: string;

  @ManyToOne(() => Zone)
  @JoinColumn({ name: 'zone_id' })
  zone!: Zone;

  @Column({ name: 'activite_id', type: 'uuid' })
  activiteId!: string;

  @ManyToOne(() => Activity)
  @JoinColumn({ name: 'activite_id' })
  activite!: Activity;

  @Column({ length: 12, default: 'a_valider' })
  statut!: string;

  @Column({
    name: 'motif_rejet',
    type: 'text',
    nullable: true,
  })
  motifRejet!: string | null;

  @Column({ name: 'cree_par', type: 'uuid' })
  creePar!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'cree_par' })
  createur!: User;

  @Column({
    name: 'valide_par',
    type: 'uuid',
    nullable: true,
  })
  validePar!: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'valide_par' })
  validateur!: User | null;

  @Column({
    name: 'valide_le',
    type: 'timestamptz',
    nullable: true,
  })
  valideLe!: Date | null;
}
