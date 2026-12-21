import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthenticatedPlayer } from '../authenticated-player';
import { MeResponseDto } from './dto/me-response.dto';

@ApiTags('Compte')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  @Get()
  @ApiOperation({ summary: 'Joueur connecté' })
  @ApiOkResponse({
    description: 'Pseudo du joueur connecté.',
    type: MeResponseDto,
  })
  @ApiUnauthorizedResponse({
    description:
      'Jeton absent, expiré, mal signé ou destiné à une autre application.',
  })
  me(@CurrentUser() player: AuthenticatedPlayer): MeResponseDto {
    return { pseudo: player.pseudo };
  }
}
