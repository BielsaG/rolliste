import { ConflictException, Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetOrCreateProfile } from '../../application/get-or-create-profile';
import { NoFreeTagError } from '../../domain/errors';
import type { AuthenticatedPlayer } from '../authenticated-player';
import { MeResponseDto } from './dto/me-response.dto';

@ApiTags('Compte')
@ApiBearerAuth()
@ApiCookieAuth()
@Controller('me')
export class MeController {
  constructor(private readonly getOrCreateProfile: GetOrCreateProfile) {}

  @Get()
  @ApiOperation({
    summary: 'Joueur connecté',
    description:
      'Crée le profil à la première visite, et tire un nouveau tag si le pseudo a changé.',
  })
  @ApiOkResponse({
    description: 'Pseudo et tag du joueur connecté.',
    type: MeResponseDto,
  })
  @ApiUnauthorizedResponse({
    description:
      'Ni jeton ni session valides : absents, expirés ou destinés à une autre application.',
  })
  @ApiConflictResponse({
    description: 'Plus aucun tag libre pour ce pseudo.',
  })
  async me(@CurrentUser() player: AuthenticatedPlayer): Promise<MeResponseDto> {
    try {
      const profile = await this.getOrCreateProfile.execute(player);
      return {
        pseudo: profile.pseudo,
        tag: profile.tag.value,
        displayName: profile.displayName,
      };
    } catch (error) {
      if (error instanceof NoFreeTagError) {
        throw new ConflictException('Plus aucun tag libre pour ce pseudo.');
      }
      throw error;
    }
  }
}
