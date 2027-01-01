import {
  Authenticate,
  CurrentSession,
  CurrentUser,
  OidcService,
  Public,
  type SessionRecord,
  SignInService,
} from '@nestjs/authentication';
import {
  BadRequestException,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpException,
  Inject,
  Logger,
  ParseEnumPipe,
  Post,
  Query,
  Redirect,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  IDENTITY_MODULE_OPTIONS,
  type IdentityModuleOptions,
} from '../../identity.module-definition';
import { KeycloakSessions } from '../../infrastructure/session/keycloak-sessions';
import { LoginTokens } from '../../infrastructure/session/login-tokens';
import { WebSessionProvider } from '../../infrastructure/session/web-session.provider';
import type { AuthenticatedPlayer } from '../authenticated-player';
import { SessionResponseDto } from './dto/session-response.dto';

/** Nom de Keycloak dans la configuration de la connexion. */
export const KEYCLOAK_PROVIDER = 'keycloak';

enum LoginMode {
  Register = 'register',
}

/** Connexion du site MJ : aucun jeton n'arrive dans le navigateur (ADR 0008). */
@ApiTags('Connexion du site MJ')
@Public()
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly oidc: OidcService,
    private readonly loginTokens: LoginTokens,
    private readonly signIn: SignInService,
    private readonly keycloakSessions: KeycloakSessions,
    @Inject(IDENTITY_MODULE_OPTIONS)
    private readonly options: IdentityModuleOptions,
  ) {}

  @Get('login')
  @Redirect()
  @ApiOperation({
    summary: 'Commencer la connexion',
    description: 'À ouvrir dans le navigateur, pas avec une requête du site.',
  })
  @ApiQuery({
    name: 'mode',
    enum: LoginMode,
    required: false,
    description: "`register` ouvre directement la page d'inscription.",
  })
  @ApiFoundResponse({
    description:
      'Redirige vers Keycloak, ou vers le site avec `?error=login` si Keycloak est injoignable au premier appel.',
  })
  @ApiBadRequestResponse({ description: 'Mode inconnu.' })
  async login(
    @Query(
      'mode',
      new ParseEnumPipe(LoginMode, {
        optional: true,
        exceptionFactory: () => new BadRequestException('Mode inconnu.'),
      }),
    )
    mode?: LoginMode,
  ): Promise<{ url: string }> {
    try {
      const url = new URL((await this.oidc.start(KEYCLOAK_PROVIDER)).url);
      if (mode === LoginMode.Register) {
        url.searchParams.set('prompt', 'create');
      }
      return { url: url.href };
    } catch (error) {
      return this.backToSite(error);
    }
  }

  @Get('callback')
  @Redirect()
  @ApiOperation({
    summary: 'Terminer la connexion',
    description: 'Appelée par Keycloak : ouvre la session et pose son cookie.',
  })
  @ApiFoundResponse({
    description:
      'Redirige vers le site, avec `?error=login` et sans session si la connexion échoue.',
  })
  async callback(
    @Query() query: Record<string, unknown>,
  ): Promise<{ url: string }> {
    try {
      const { url } = await this.loginTokens.run(() =>
        this.oidc.finish(KEYCLOAK_PROVIDER, query),
      );
      return { url };
    } catch (error) {
      return this.backToSite(error);
    }
  }

  @Get('session')
  @Authenticate({ optional: true, providers: [WebSessionProvider] })
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Savoir si une session est ouverte',
    description:
      'Répond 200 même sans session : pour un visiteur, ce n’est pas une erreur.',
  })
  @ApiOkResponse({
    description: 'Session ouverte ou non, sans autre information.',
    type: SessionResponseDto,
  })
  session(
    @CurrentUser() player: AuthenticatedPlayer | null,
  ): SessionResponseDto {
    return { connected: player !== null };
  }

  @Post('logout')
  @HttpCode(204)
  @Authenticate({ optional: true, providers: [WebSessionProvider] })
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Se déconnecter',
    description:
      'Ferme la session du site et celle de Keycloak. Sans session ouverte, ne fait rien.',
  })
  @ApiNoContentResponse({ description: 'Session fermée, cookie effacé.' })
  @ApiForbiddenResponse({ description: 'Requête envoyée par un autre site.' })
  async logout(@CurrentSession() session: SessionRecord | null): Promise<void> {
    if (session !== null) {
      await this.keycloakSessions.close(session.id);
    }
    await this.signIn.signOut();
  }

  /** Le MJ ne voit aucun détail technique : la cause est seulement écrite dans les journaux. */
  private backToSite(error: unknown): { url: string } {
    if (error instanceof HttpException) {
      this.logger.warn(`Connexion refusée : ${error.message}`);
    } else {
      this.logger.error('Connexion en échec', error);
    }
    const url = new URL(this.options.webUrl);
    url.searchParams.set('error', 'login');
    return { url: url.href };
  }
}
