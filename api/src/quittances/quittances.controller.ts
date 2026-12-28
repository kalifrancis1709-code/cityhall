import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { QuittancesService } from './quittances.service';
import type { Response } from 'express';

@Controller('quittances')
@UseGuards(AuthGuard('jwt'))
export class QuittancesController {
  constructor(private readonly quittancesService: QuittancesService) {}

  @Get(':numero/pdf')
  async telechargerPdf(@Param('numero') numero: string, @Res() res: Response) {
    const pdf = await this.quittancesService.genererPdf(numero);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${numero}.pdf"`,
      'Content-Length': pdf.length,
    });

    return res.send(pdf);
  }
}
