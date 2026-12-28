import {
  Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn,
  CreateDateColumn, ManyToOne, JoinColumn, Index, Unique,
} from 'typeorm';
import { Activite } from '../../activites/entities/activite.entity';
import { User } from '../../users/entities/user.entity';
import { Zone } from '../../zone/entities/zone.entity';

export enum ContribuableStatut {
  A_VALIDER = 'a_valider',
  VALIDE = 'valide',
  REJETE = 'rejete',
}

export enum ContribuableType {
  PERSONNE_PHYSIQUE = 'personne_physique',
  ENTREPRISE = 'entreprise',
}

@Unique(['telephone', 'nom']) // crée déjà un index utilisable sur telephone
@Index(['zoneId'])
@Index(['statut'])
@Entity('contribuable')
export class Contribuable {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 20, unique: true })
  code!: string;

  @Column({ type: 'enum', enum: ContribuableType })
  type!: ContribuableType;

  @Column({ length: 150 })
  nom!: string;

  @Column({ name: 'responsable_nom', length: 120 })
  responsableNom!: string;

  @Column({ length: 20 })
  telephone!: string;

  @Column({ name: 'piece_identite', type: 'varchar', length: 40, nullable: true })
  pieceIdentite?: string | null;

  @Column({ type: 'text', nullable: true })
  adresse?: string | null;

  @Column({ name: 'zone_id', type: 'uuid' })
  zoneId!: string;

  @ManyToOne(() => Zone, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'zone_id' })
  zone!: Zone;

  @Column({ name: 'activite_id', type: 'uuid' })
  activiteId!: string;

  @ManyToOne(() => Activite, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'activite_id' })
  activite!: Activite;

  @Column({
    type: 'enum',
    enum: ContribuableStatut,
    default: ContribuableStatut.A_VALIDER,
  })
  statut!: ContribuableStatut;

  @Column({ name: 'motif_rejet', type: 'text', nullable: true })
  motifRejet!: string | null;

  @Column({ name: 'cree_par', type: 'uuid', nullable: true })
  creePar!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'cree_par' })
  createur!: User | null;

  @Column({ name: 'valide_par', type: 'uuid', nullable: true })
  validePar!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'valide_par' })
  validateur!: User | null;

  @Column({ name: 'valide_le', type: 'timestamptz', nullable: true })
  valideLe!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
