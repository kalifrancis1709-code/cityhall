import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Check,
} from 'typeorm';
import { Contribuable } from 'src/contribuables/entities/contribuable.entity';
import { TaxeVersion } from 'src/taxes/entities/taxe-version.entity';
import { Taxe } from 'src/taxes/entities/taxe.entity';

@Entity('creance')
@Unique(['contribuableId', 'taxeId', 'periode'])
@Check('"montant_du" > 0')
@Check('"montant_paye" >= 0')
@Check('"montant_paye" <= "montant_du"')
export class Creance {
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

  @Column({ name: 'taxe_version_id', type: 'uuid' })
  taxeVersionId!: string;

  @ManyToOne(() => TaxeVersion)
  @JoinColumn({ name: 'taxe_version_id' })
  taxeVersion!: TaxeVersion;

  @Column({ length: 7 })
  periode!: string;

  @Column({ name: 'montant_du', type: 'int' })
  montantDu!: number;

  @Column({
    name: 'montant_paye',
    type: 'int',
    default: 0,
  })
  montantPaye!: number;

  @Column({ type: 'date' })
  echeance!: string;
}
