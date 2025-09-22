//src/entities.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity()
export class UserToken {
  @PrimaryGeneratedColumn()
  id: number;

  // userId nên là string rõ ràng
  @Column({ type: 'varchar', length: 191, unique: true })
  userId: string;

  //  chỉ định type để tránh "Object"
  @Column({ type: 'varchar', length: 320, nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  accessToken: string | null;

  @Column({ type: 'text', nullable: true })
  refreshToken: string | null;

  // số ms epoch -> dùng integer / bigint
  @Column({ type: 'bigint', nullable: true })
  expiryDate: number | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}
