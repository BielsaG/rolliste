import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from './configure-app';

/** En production, la documentation OpenAPI n'est pas exposée. */
describe('configureApp en production', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env['NODE_ENV'] = 'production';
    // Le pool ne se connecte qu'à la première requête : aucune base n'est nécessaire ici.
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

  it('ne sert pas /docs', async () => {
    const response = await request(app.getHttpServer()).get('/docs');

    expect(response.status).toBe(404);
  });
});
