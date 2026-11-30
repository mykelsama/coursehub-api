import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import type {
  AuthenticatedUser,
  JwtPayload,
} from '../../auth/types/jwt-payload.type.js';
import {
  COURSE_CREATED_EVENT,
  type CourseCreatedEvent,
  type CourseEventsPublisher,
} from './course-events.publisher.js';

export const COURSES_NAMESPACE = 'courses';

/**
 * Adaptador WebSocket (Socket.IO) del puerto CourseEventsPublisher.
 *
 * Solo acepta conexiones con un JWT válido, enviado como
 * `auth: { token }` en el handshake o como `Authorization: Bearer <token>`.
 * Las conexiones sin token o con un token inválido se cierran de inmediato.
 */
@WebSocketGateway({ namespace: COURSES_NAMESPACE })
export class CoursesGateway
  implements OnGatewayConnection, CourseEventsPublisher
{
  private readonly logger = new Logger(CoursesGateway.name);

  @WebSocketServer()
  private readonly server: Namespace;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = this.extractToken(client);

    try {
      if (!token) {
        throw new Error('missing token');
      }
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const user: AuthenticatedUser = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      client.data.user = user;
    } catch {
      // No se revela por qué falló: solo que la conexión no está autorizada.
      client.emit('error', { statusCode: 401, message: 'Unauthorized' });
      client.disconnect(true);
      this.logger.warn(`Conexión WebSocket rechazada (${client.id})`);
    }
  }

  courseCreated(event: CourseCreatedEvent): void {
    const { id, title, level, createdByUserId } = event;
    this.server.emit(COURSE_CREATED_EVENT, {
      id,
      title,
      level,
      createdByUserId,
    });
  }

  private extractToken(client: Socket): string | undefined {
    const fromAuth: unknown = client.handshake.auth?.token;
    if (typeof fromAuth === 'string' && fromAuth.length > 0) {
      return fromAuth;
    }

    const header = client.handshake.headers.authorization;
    const [scheme, value] = header?.split(' ') ?? [];
    return scheme === 'Bearer' && value ? value : undefined;
  }
}
