import { Injectable, NotFoundException } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';

import { Quittance } from './entities/quittance.entity';
import { montantEnLettres } from './utils/montant-en-lettres';

@Injectable()
export class QuittancesService {
  constructor(
    @InjectRepository(Quittance)
    private readonly quittancesRepository: Repository<Quittance>,
  ) {}

  async genererPdf(numero: string): Promise<Buffer> {
    const quittance = await this.quittancesRepository.findOne({
      where: { numero },
      relations: {
        encaissement: {
          collecteur: true,
          creance: {
            contribuable: {
              zone: true,
            },
            taxe: true,
          },
        },
      },
    });

    if (!quittance) {
      throw new NotFoundException('Quittance introuvable');
    }

    const encaissement = quittance.encaissement;
    const creance = encaissement.creance;
    const contribuable = creance.contribuable;

    const adresseFrontend = process.env.FRONTEND_URL || 'http://localhost:5173';

    const lienQr = `${adresseFrontend}/verifier/${quittance.jetonVerification}`;

    const imageQr = await QRCode.toBuffer(lienQr);

    const document = new PDFDocument({
      size: 'A4',
      margin: 50,
    });

    const morceaux: Buffer[] = [];

    return new Promise((resolve, reject) => {
      document.on('data', (morceau) => {
        morceaux.push(morceau);
      });

      document.on('end', () => {
        resolve(Buffer.concat(morceaux));
      });

      document.on('error', reject);

      document.fontSize(20).text('MAIRIE', {
        align: 'center',
      });

      document.moveDown();

      document.fontSize(18).text('QUITTANCE DE PAIEMENT', {
        align: 'center',
      });

      document.moveDown(2);

      document.fontSize(12);

      document.text(`Numéro : ${quittance.numero}`);
      document.moveDown();

      document.text(
        `Date : ${quittance.dateEmission.toLocaleDateString('fr-FR')}`,
      );

      document.moveDown();

      document.text(`Contribuable : ${contribuable.nom}`);
      document.text(`Code contribuable : ${contribuable.code}`);
      document.text(`Téléphone : ${contribuable.telephone}`);
      document.text(`Zone : ${contribuable.zone.name}`);

      document.moveDown();

      document.text(`Taxe : ${creance.taxe.libelle}`);
      document.text(`Période : ${creance.periode}`);

      document.moveDown();

      document
        .fontSize(16)
        .text(
          `Montant payé : ${encaissement.montant.toLocaleString('fr-FR')} FCFA`,
        );

      document.moveDown();

      document
        .fontSize(12)
        .text(`En lettres : ${montantEnLettres(encaissement.montant)}`);

      document.moveDown(2);

      document.image(imageQr, {
        fit: [120, 120],
        align: 'center',
      });

      document.moveDown();

      document.text('Merci pour votre paiement.', {
        align: 'center',
      });

      document.end();
    });
  }
}
