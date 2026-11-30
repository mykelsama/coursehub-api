import type { Course } from '../entities/course.entity.js';

export const COURSE_EVENTS_PUBLISHER = Symbol('COURSE_EVENTS_PUBLISHER');

/** Nombre del evento que reciben los clientes conectados. */
export const COURSE_CREATED_EVENT = 'course.created';

export type CourseCreatedEvent = Pick<
  Course,
  'id' | 'title' | 'level' | 'createdByUserId'
>;

/**
 * Puerto para publicar eventos de cursos. La lógica de negocio no sabe si
 * el evento viaja por WebSocket, una cola o no viaja en absoluto.
 */
export interface CourseEventsPublisher {
  courseCreated(event: CourseCreatedEvent): void;
}
