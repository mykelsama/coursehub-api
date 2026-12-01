import request from 'supertest';
import { createTestApp, type TestApp } from './utils/create-test-app.js';

type Operation = {
  security?: Record<string, string[]>[];
  responses: Record<string, unknown>;
};
type OpenApiDocument = {
  info: { title: string; version: string };
  paths: Record<string, Record<string, Operation>>;
  components: {
    securitySchemes: Record<string, { type: string; scheme: string }>;
    schemas: Record<string, { required?: string[]; properties: Record<string, { enum?: string[] }> }>;
  };
};

/**
 * Compara el documento OpenAPI con la API real: si una ruta cambia y la
 * documentación no, estas pruebas fallan.
 */
describe('OpenAPI document (e2e)', () => {
  let testApp: TestApp;
  let doc: OpenApiDocument;

  beforeAll(async () => {
    testApp = await createTestApp({ docs: true });
    const response = await request(testApp.app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    doc = response.body as OpenApiDocument;
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('serves the interactive documentation at /docs', async () => {
    await request(testApp.app.getHttpServer()).get('/docs').expect(200);
  });

  it('describes the API with a Bearer JWT security scheme', () => {
    expect(doc.info).toMatchObject({ title: 'CourseHub API', version: '1.0' });
    expect(doc.components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
  });

  it('documents only the versioned resource routes', () => {
    const paths = Object.keys(doc.paths);

    expect(paths).toEqual(
      expect.arrayContaining([
        '/v1/courses',
        '/v1/courses/{id}',
        '/v1/auth/register',
        '/v1/auth/login',
        '/v1/students',
        '/v1/enrollments',
      ]),
    );
    expect(paths).not.toContain('/courses');
  });

  it('marks protected course routes with Bearer and documents 401/403', () => {
    const create = doc.paths['/v1/courses'].post;
    const update = doc.paths['/v1/courses/{id}'].patch;

    for (const operation of [create, update]) {
      expect(operation.security).toEqual([{ bearer: [] }]);
      expect(Object.keys(operation.responses)).toEqual(
        expect.arrayContaining(['400', '401', '403']),
      );
    }
    expect(Object.keys(update.responses)).toContain('404');
  });

  it('keeps public course reads without a security requirement', () => {
    expect(doc.paths['/v1/courses'].get.security).toBeUndefined();
    expect(doc.paths['/v1/courses/{id}'].get.security).toBeUndefined();
  });

  it('describes the course body a client must send', () => {
    const schema = doc.components.schemas.CreateCourseDto;

    expect(schema.required).toEqual(expect.arrayContaining(['title', 'level']));
    expect(schema.properties.level.enum).toEqual([
      'beginner',
      'intermediate',
      'advanced',
    ]);
  });

  it('marks student and enrollment routes with Bearer', () => {
    for (const path of ['/v1/students', '/v1/enrollments']) {
      for (const operation of Object.values(doc.paths[path])) {
        expect(operation.security).toEqual([{ bearer: [] }]);
        expect(Object.keys(operation.responses)).toEqual(
          expect.arrayContaining(['401', '403']),
        );
      }
    }
  });
});
