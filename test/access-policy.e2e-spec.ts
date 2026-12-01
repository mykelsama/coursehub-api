import request from 'supertest';
import { UserRole } from '../src/users/user-role.enum.js';
import {
  createTestApp,
  createUserAndLogin,
  type TestApp,
} from './utils/create-test-app.js';

/**
 * Política de acceso a datos personales (revisión final, semana 16):
 * estudiantes y matrículas requieren JWT; leer exige teacher o admin y
 * escribir exige admin.
 */
describe('Access policy for students and enrollments (e2e)', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
  });

  afterEach(async () => {
    await testApp.app.close();
  });

  const http = () => request(testApp.app.getHttpServer());
  const newStudent = {
    name: 'Ana Practica',
    email: 'ana.practica@coursehub.test',
    age: 20,
    career: 'Software',
    semester: 3,
  };

  it.each([
    ['GET', '/v1/students'],
    ['GET', '/v1/students/1'],
    ['GET', '/v1/students/1/enrollments'],
    ['GET', '/v1/enrollments'],
    ['GET', '/v1/courses/1/enrollments'],
    ['POST', '/v1/students'],
    ['POST', '/v1/enrollments'],
    ['DELETE', '/v1/enrollments/1'],
  ])('%s %s without a token responds 401', async (method, path) => {
    const response = await http()[method.toLowerCase() as 'get'](path).expect(401);

    expect(response.body).toMatchObject({ statusCode: 401, path });
  });

  it('rejects a student reading other students personal data with 403', async () => {
    const student = await createUserAndLogin(testApp, 'student@coursehub.test', UserRole.STUDENT);

    await http()
      .get('/v1/students')
      .set('Authorization', `Bearer ${student.token}`)
      .expect(403);
    await http()
      .get('/v1/enrollments')
      .set('Authorization', `Bearer ${student.token}`)
      .expect(403);
  });

  it('lets a teacher read students and enrollments but not modify them', async () => {
    const teacher = await createUserAndLogin(testApp, 'teacher@coursehub.test', UserRole.TEACHER);
    const auth = `Bearer ${teacher.token}`;

    await http().get('/v1/students').set('Authorization', auth).expect(200);
    await http().get('/v1/enrollments').set('Authorization', auth).expect(200);

    await http().post('/v1/students').set('Authorization', auth).send(newStudent).expect(403);
    await http()
      .post('/v1/enrollments')
      .set('Authorization', auth)
      .send({ studentId: 1, courseId: 1 })
      .expect(403);

    const list = await http().get('/v1/students').set('Authorization', auth).expect(200);
    expect(list.body).toEqual([]);
  });

  it('lets an admin create a student that a teacher can then read', async () => {
    const admin = await createUserAndLogin(testApp, 'admin@coursehub.test', UserRole.ADMIN);
    const teacher = await createUserAndLogin(testApp, 'teacher@coursehub.test', UserRole.TEACHER);

    const created = await http()
      .post('/v1/students')
      .set('Authorization', `Bearer ${admin.token}`)
      .send(newStudent)
      .expect(201);

    const found = await http()
      .get(`/v1/students/${created.body.id}`)
      .set('Authorization', `Bearer ${teacher.token}`)
      .expect(200);
    expect(found.body).toMatchObject({ email: newStudent.email, isActive: true });
  });
});
