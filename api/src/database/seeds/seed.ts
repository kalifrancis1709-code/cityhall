import 'dotenv/config';
import * as argon2 from 'argon2';

import AppDataSource from '../../data-source';
import { User } from '../../users/entities/user.entity';
import { Zone } from '../../zone/entities/zone.entity';
import { Activite } from '../../activites/entities/activite.entity';

async function seed() {
  try {
    await AppDataSource.initialize();
    console.log('Connexion à la base de données établie.');

    // --- Zones ---
    const zoneRepo = AppDataSource.getRepository(Zone);
    for (const name of ['Grand marché', 'Marché de Bè', 'Adidogomé']) {
      const exists = await zoneRepo.findOneBy({ name });
      if (!exists) {
        await zoneRepo.save(zoneRepo.create({ name }));
        console.log(`Zone créée : ${name}`);
      }
    }

    // --- Activités ---
    const activiteRepo = AppDataSource.getRepository(Activite);
    const activites = [
      'Commerce de tissus',
      'Quincaillerie',
      'Restauration',
      'Pharmacie',
      'Coiffure',
      'Vivres',
      'Débit de boissons',
    ];
    for (const nom of activites) {
      const exists = await activiteRepo.findOneBy({ nom });
      if (!exists) {
        await activiteRepo.save(activiteRepo.create({ nom }));
        console.log(`Activité créée : ${nom}`);
      }
    }

    // --- Admin ---
    const userRepository = AppDataSource.getRepository(User);
    const existingUser = await userRepository.findOne({
      where: { email: 'admin@example.com' },
    });

    if (!existingUser) {
      const hashedPassword = await argon2.hash('password', {
        type: argon2.argon2id,
      });

      await userRepository.save(
        userRepository.create({
          email: 'admin@example.com',
          password: hashedPassword,
          firstName: 'Admin',
          lastName: 'User',
          role: 'admin',
        }),
      );
      console.log('Utilisateur admin créé avec succès.');
    } else {
      console.log("L'utilisateur admin existe déjà.");
    }
  } catch (error) {
    console.error('Erreur pendant le seed :', error);
    process.exitCode = 1;
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('Connexion à la base de données fermée.');
    }
  }
}

seed();