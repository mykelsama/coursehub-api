# Guion de demostración y defensa técnica (semana 16 · sesión 32)

Demostración breve de CourseHub API con comportamiento observable. Cada punto muestra una decisión y la evidencia que la respalda, no un recorrido por archivos.

## 0. Preparación (antes de presentar)

La demo no depende de datos improvisados, conexiones externas ni secretos personales.

1. **Base de datos:** PostgreSQL local en marcha. Usa una base dedicada a la demo (por ejemplo `coursehub_demo`) en tu `.env`, no la de desarrollo diario.
2. **Arrancar:** `pnpm start:dev` y comprobar `GET http://localhost:3000/` → `200`.
3. **Cuentas de práctica** (contraseñas de práctica, nunca las personales):
   - Registrar con `POST /v1/auth/register`: `admin@demo.test`, `teacher@demo.test`, `teacher2@demo.test` y `student@demo.test`.
   - El registro siempre crea `student`. Asignar los roles en la base de la demo (persona autorizada):
     ```sql
     UPDATE users SET role = 'admin'   WHERE email = 'admin@demo.test';
     UPDATE users SET role = 'teacher' WHERE email IN ('teacher@demo.test', 'teacher2@demo.test');
     ```
4. **Datos mínimos:** con el token de `teacher@demo.test`, crear un curso; con el de `admin@demo.test`, crear un estudiante.
5. **Pestañas abiertas:** `http://localhost:3000/docs`, Postman con la colección `postman/` importada, una terminal en el proyecto y la pestaña *Actions* del repositorio en GitHub.
6. **Plan de respaldo:** guardar antes capturas o salidas de `pnpm test`, `pnpm test:e2e`, una ejecución verde de GitHub Actions y la tabla de carga del README. Si algo falla en vivo, se explica con ese material; no reemplaza al sistema en ejecución.

## 1. Problema, alcance y actores (1 min)

- **Problema:** gestionar cursos, estudiantes y matrículas de una academia con acceso controlado.
- **Actores:** `student` (consulta cursos públicos y recibe notificaciones), `teacher` (crea y edita sus propios cursos; consulta estudiantes y matrículas), `admin` (administra todo).
- **Alcance:** API REST versionada (`/v1`), autenticación JWT, documentación OpenAPI, notificaciones WebSocket. Fuera de alcance: interfaz web, pagos, migraciones (ver límite conocido).

## 2. Arquitectura: de la ruta a la persistencia (2 min)

Recorrido de `PATCH /v1/courses/:id`:

1. `CoursesController.update`: recibe `id` (ya convertido por `ParseIntPipe`), el DTO validado y el usuario del token. Solo delega.
2. `UpdateCourseUseCase.execute`: regla de negocio ("solo el propietario o un admin puede editar"). Depende del **contrato** `CourseRepository`.
3. `TypeOrmCourseRepository`: adaptador que implementa el contrato con TypeORM → PostgreSQL.

**Mostrar:** `courses.module.ts` registra `{ provide: COURSE_REPOSITORY, useClass: TypeOrmCourseRepository }`. Si cambia el almacenamiento, solo cambia el adaptador; si cambia la regla, solo cambia el caso de uso.

## 3. Seguridad: autenticación, autorización y errores (2 min)

En Swagger (`/docs`) o Postman:

1. `POST /v1/courses` **sin token** → `401` `{ statusCode, path, timestamp, message }`.
2. Con token de `student@demo.test` → `403` (rol insuficiente).
3. `PATCH` del curso de `teacher@demo.test` usando el token de `teacher2@demo.test` → `403` (no es el propietario).
4. El mismo `PATCH` con el token del propietario → `200`.
5. `GET /v1/students` sin token → `401`; con student → `403`; con teacher → `200` (corrección de la revisión final, ver `docs/revision-final.md`).

Los errores comparten una forma pública y nunca exponen trazas ni SQL (`HttpErrorFilter`).

## 4. Calidad: prueba unitaria, e2e y automatización (2 min)

- **Unitaria:** `pnpm test -- update-course` → muestra `rejects an update from a different teacher` (repositorio simulado, sin base de datos, comprueba también que `save` no se llama).
- **E2E:** `pnpm test:e2e` → aplicación completa contra una base `_test` aislada que se reinicia en cada prueba.
- **Automatización:** pestaña *Actions*: el flujo `quality` ejecuta lint, unitarias, build y e2e en cada push y pull request. Mostrar la ejecución que falló con el fallo controlado y la que pasó tras corregirlo.

## 5. Contrato y operación (1.5 min)

- **Contrato:** `/docs` muestra rutas `/v1`, DTO, errores y el botón *Authorize* (Bearer). `test/docs.e2e-spec.ts` falla si la documentación deja de coincidir con la API.
- **Configuración:** `.env.example` y `.env.docker.example` listan las variables; los valores reales nunca están en el repositorio.
- **Ejecución reproducible:**
  ```bash
  docker build -t coursehub-api:1.0 .
  docker run --rm -p 3000:3000 --env-file .env.docker coursehub-api:1.0
  ```

## 6. Extensión, límite conocido y siguiente mejora (1.5 min)

- **Extensión WebSocket:** conectar un cliente a `/courses` con el token de student; crear un curso con el de teacher → el cliente recibe `course.created`. Sin token, la conexión se cierra con `401`.
- **Límite conocido:** no hay migraciones; en producción la base debe tener el esquema creado de antemano.
- **Siguiente mejora razonable:** migraciones TypeORM (generar la inicial y ejecutarla en el despliegue) y unificar la validación de configuración.
- **Carga:** la prueba básica mide, no certifica capacidad (ver tabla del README).

## Preguntas de defensa

**¿Por qué esta regla vive en un caso de uso y no en el controlador?**
El controlador conoce HTTP; la regla "solo el propietario o un admin edita" es una decisión de negocio. En `UpdateCourseUseCase` se prueba sin HTTP ni PostgreSQL (con un repositorio simulado) y se reutiliza desde cualquier transporte. Si la regla cambia, cambia una sola clase.

**¿Qué diferencia hay entre `401` y `403` en el flujo mostrado?**
`401`: no hay una identidad válida (sin token, token alterado o vencido); lo responde `JwtAuthGuard`. `403`: la identidad es válida pero no tiene permiso; lo responde `RolesGuard` (rol insuficiente) o el caso de uso (no es el propietario).

**¿Qué prueba detectaría una regresión significativa?**
`rejects an update from a different teacher` (unitaria): si alguien elimina la comprobación de propiedad, falla y además verifica que no se guardó nada. En e2e, `PATCH /v1/courses/:id by a different teacher responds 403 and keeps the course` y las pruebas de `test/access-policy.e2e-spec.ts` detectan una ruta que vuelva a quedar pública.

**¿Cómo arranca otra persona la aplicación sin recibir secretos?**
Copia `.env.example` (o `.env.docker.example`) a `.env` y pone sus propios valores; la validación con Joi detiene el arranque si falta una variable o es inválida (por ejemplo, `JWT_SECRET` de menos de 32 caracteres). Después ejecuta `pnpm install --frozen-lockfile` y `pnpm start:dev`, o construye la imagen Docker.

**¿Cuál es el límite técnico conocido y cómo se abordaría?**
La ausencia de migraciones: en producción `synchronize` está desactivado y no hay forma versionada de crear o cambiar el esquema. Se abordaría configurando migraciones de TypeORM, generando una migración inicial a partir de las entidades actuales y ejecutándola en el despliegue antes de arrancar la API, con una prueba en CI que aplique las migraciones sobre una base vacía.
