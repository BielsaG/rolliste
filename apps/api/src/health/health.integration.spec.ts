import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import request from 'supertest';
import { configureApp } from '../app/configure-app';

describe('GET /api/v1/health', () => {
  let container: StartedPostgreSqlContainer;
  let app: INestApplication;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    process.env['DATABASE_URL'] = container.getConnectionUri();
    process.env['KEYCLOAK_ISSUER_URL'] =
      'http://localhost:8080/realms/rolliste';
    process.env['NODE_ENV'] = 'test';
    // La configuration est validée à l'import du module racine.
    const { AppModule } = await import('../app/app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await container?.stop();
  });

  it('Cas passant – API et base de données disponibles', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(Object.keys(response.body.details.database).sort()).toEqual([
      'responseTime',
      'status',
    ]);
    expect(response.body.details.database.status).toBe('up');
  });

  it('expose la documentation OpenAPI hors production', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/docs-json',
    );

    expect(response.status).toBe(200);
    expect(response.body.info.title).toBe('API Rolliste');
    const responses = response.body.paths['/api/v1/health'].get.responses;
    expect(responses['200'].description).toBe(
      "L'API et toutes ses dépendances répondent.",
    );
    expect(responses['503'].description).toBe(
      'Au moins une dépendance est indisponible.',
    );
  });

  it('Cas non passant – route sans version', async () => {
    const response = await request(app.getHttpServer()).get('/health');

    expect(response.status).toBe(404);
  });

  // Dernier test : il arrête la base.
  it('Cas non passant – base de données indisponible', async () => {
    await container.stop();

    const response = await request(app.getHttpServer()).get('/api/v1/health');

    expect(response.status).toBe(503);
    expect(response.body.details.database).toMatchObject({
      status: 'down',
      message: 'Base de données indisponible',
    });
  });
});
