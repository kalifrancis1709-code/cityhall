import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(
    @Query('role') role?: string,
    @Query('actif') actif?: string,
    @Query('q') q?: string,
  ) {
    return this.usersService.findAll(role, q);
  }

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Post(':id/desactiver')
  deactivate(@Param('id') id: number) {
    return this.usersService.unactivate(id);
  }

  @Post(':id/reactiver')
  reactivate(@Param('id') id: number) {
    return this.usersService.reactivate(id);
  }

  @Post(':id/reinitialiser')
  resetPassword(@Param('id') id: number) {
    return this.usersService.resetPassword(id);
  }
}
