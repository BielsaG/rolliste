import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from './configure-app';

describe('configureApp en production', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env['KEYCLOAK_ISSUER_URL'] =
      'http://localhost:8080/realms/rolliste';
    process.env['NODE_ENV'] = 'production';
    process.env['DATABASE_URL'] = 'postgresql://user:pass@localhost:1/none';
    const { AppModule } = await import('./app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('ne sert pas la documentation OpenAPI', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/docs');

    expect(response.status).toBe(404);
  });
});
