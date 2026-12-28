import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { PostsModule } from './posts/posts.module';
import { AuthModule } from './auth/auth.module';
import { TaxesModule } from './taxes/taxes.module';
import { EncaissementsModule } from './encaissements/encaissements.module';
import { QuittancesModule } from './quittances/quittances.module';
import { ZoneModule } from './zone/zone.module';
import { ActivitiesModule } from './activities/activities.module';
import { ContribuableModule } from './contribuables/contribuable.module';
import { ActivitesModule } from './activites/activites.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: parseInt(config.get<string>('DB_PORT') || '5432', 10),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        // autoLoadEntities: true,
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true,
      }),
    }),
    AuthModule,
    UsersModule,
    PostsModule,
    TaxesModule,
    EncaissementsModule,
    QuittancesModule,
    ZoneModule,
    ActivitiesModule,
    ContribuableModule,
    ActivitesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
