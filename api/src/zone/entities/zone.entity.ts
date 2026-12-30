import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
} from 'typeorm';

import { Post } from '../../posts/entities/post.entity';
import { User } from '../../users/entities/user.entity';
import { Session } from '../../sessions/entities/session.entity';

@Entity('zones')
export class Zone {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  description?: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  localization?: string | null;

  @Column({ default: true })
  estActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Une zone peut contenir plusieurs publications
  @OneToMany(() => Post, (post) => post.zone)
  posts!: Post[];

  // Une zone peut contenir plusieurs sessions
  @OneToMany(() => Session, (session) => session.zone)
  sessions!: Session[];

  // Une zone peut contenir plusieurs utilisateurs
  @ManyToMany(() => User, (user) => user.zones)
  users!: User[];
}
