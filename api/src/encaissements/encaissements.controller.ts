import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { EncaissementsService } from './encaissements.service';
import { CreateEncaissementDto } from './dto/create-encaissement-dto';

@Controller('encaissements')
@UseGuards(AuthGuard('jwt'))
export class EncaissementsController {
  constructor(private readonly encaissementsService: EncaissementsService) {}

  @Post()
  creer(@Body() dto: CreateEncaissementDto, @Req() req: any) {
    return this.encaissementsService.creer(dto, req.user);
  }
}
