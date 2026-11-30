import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { UserRole } from '../src/users/user-role.enum.js';
import {
  createTestApp,
  createUserAndLogin,
  type TestApp,
} from './utils/create-test-app.js';

type CourseCreated = {
  id: number;
  title: string;
  level: string;
  createdByUserId: number;
};

describe('Courses WebSocket events (e2e)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  const sockets: Socket[] = [];

  beforeEach(async () => {
    testApp = await createTestApp();
    // Socket.IO necesita un puerto real (Supertest no lo requiere).
    await testApp.app.listen(0);
    const { port } = testApp.app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.disconnect());
    await testApp.app.close();
  });

  const connect = (token?: string): Socket => {
    const socket = io(`${baseUrl}/courses`, {
      auth: token === undefined ? {} : { token },
      transports: ['websocket'],
      reconnection: false,
    });
    sockets.push(socket);
    return socket;
  };

  /** Resuelve con el motivo de desconexión, o falla si el servidor acepta la conexión. */
  const expectRejected = (socket: Socket) =>
    new Promise<string>((resolve) => socket.on('disconnect', resolve));

  /** Espera a que el servidor haya validado el token (la conexión sigue abierta). */
  const connected = (socket: Socket) =>
    new Promise<void>((resolve, reject) => {
      socket.on('connect', () => setTimeout(() => {
        if (socket.connected) {
          resolve();
        } else {
          reject(new Error('el servidor cerró la conexión'));
        }
      }, 200));
      socket.on('connect_error', reject);
    });

  it('rejects a connection without a token', async () => {
    const socket = connect();
    const errors: unknown[] = [];
    socket.on('error', (error: unknown) => errors.push(error));

    await expect(expectRejected(socket)).resolves.toBe('io server disconnect');
    expect(errors).toEqual([{ statusCode: 401, message: 'Unauthorized' }]);
  });

  it('rejects a connection with an invalid token', async () => {
    const socket = connect('not-a-valid-jwt');

    await expect(expectRejected(socket)).resolves.toBe('io server disconnect');
  });

  it('notifies an authenticated client when a teacher creates a course', async () => {
    const student = await createUserAndLogin(testApp, 'student@coursehub.test', UserRole.STUDENT);
    const teacher = await createUserAndLogin(testApp, 'teacher@coursehub.test', UserRole.TEACHER);

    const socket = connect(student.token);
    await connected(socket);
    const received = new Promise<CourseCreated>((resolve) =>
      socket.once('course.created', resolve),
    );

    const created = await request(testApp.app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({ title: 'Curso en tiempo real', level: 'beginner' })
      .expect(201);

    await expect(received).resolves.toEqual({
      id: created.body.id,
      title: 'Curso en tiempo real',
      level: 'beginner',
      createdByUserId: teacher.id,
    });
  });

  it('does not emit course.created when the creation is rejected', async () => {
    const student = await createUserAndLogin(testApp, 'student@coursehub.test', UserRole.STUDENT);

    const socket = connect(student.token);
    await connected(socket);
    const events: unknown[] = [];
    socket.on('course.created', (event: unknown) => events.push(event));

    await request(testApp.app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ title: 'No permitido', level: 'beginner' })
      .expect(403);

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(events).toEqual([]);
  });
});
