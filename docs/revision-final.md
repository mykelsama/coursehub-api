# Revisión técnica final (semana 16 · sesión 31)

Revisión de CourseHub API antes de la entrega, con evidencia del repositorio y de la aplicación en ejecución. Objetivo: encontrar el cambio de mayor valor y corregirlo con un cambio pequeño y verificable, sin reemplazar una arquitectura que ya funciona.

## 1. Lista de revisión con evidencia

| Área | Pregunta verificable | Estado | Evidencia |
|------|----------------------|--------|-----------|
| Arquitectura | ¿La regla de negocio depende de un contrato y no de HTTP o TypeORM? | ✅ Cumple (en cursos) · ⚠️ Parcial (resto) | `UpdateCourseUseCase` depende del puerto `CourseRepository` (`COURSE_REPOSITORY`), no de TypeORM; se prueba con un repositorio simulado. Los eventos usan el puerto `CourseEventsPublisher`. Las reglas de estudiantes y matrículas (p. ej. "estudiante inactivo no se matricula") siguen en servicios que usan TypeORM directamente. |
| Seguridad | ¿Las rutas protegidas verifican identidad, rol y propiedad cuando aplica? | ❌ → ✅ **Corregido** | Cursos: JWT + rol + propiedad (`update-course.use-case.ts`). **Antes de la corrección**, contra la aplicación en ejecución: `GET /v1/students` sin token → `200`, `GET /v1/enrollments` sin token → `200`; los 10 endpoints de estudiantes y matrículas no tenían guards y exponían nombre, correo, edad y carrera. Ver sección 3. |
| Calidad | ¿Las pruebas unitarias y e2e cubren el flujo principal y un caso de rechazo? | ✅ Cumple | 35 pruebas unitarias y 32 e2e (PostgreSQL real, datos aislados). Rechazos cubiertos: `401`, `403` por rol, `403` por propiedad, `404`, `400`, `409`, WebSocket sin token. CI (`.github/workflows/quality.yml`) ejecuta lint, unitarias, build y e2e. |
| Contrato | ¿OpenAPI coincide con rutas, DTO y errores observables? | ✅ Cumple (cursos, auth) · ⚠️ Parcial (resto) | `test/docs.e2e-spec.ts` compara `/docs-json` con las rutas reales, el esquema Bearer y el DTO de creación de cursos. Estudiantes y matrículas declaran Bearer, `401` y `403`, pero sus DTO no tienen `@ApiProperty`. |
| Operación | ¿Se construye y configura sin secretos en el repositorio? | ✅ Cumple | `git ls-files` solo contiene `.env.example` y `.env.docker.example` (valores de práctica). `.env` y `.env.docker` están en `.gitignore` y `.dockerignore`. La imagen Docker (`coursehub-api:1.0`) recibe toda la configuración por variables de entorno. Limitación: no hay migraciones (ver riesgo R2). |

## 2. Riesgos registrados

| # | Riesgo | Impacto | Esfuerzo | Decisión |
|---|--------|---------|----------|----------|
| **R1** | Estudiantes y matrículas sin autenticación ni autorización: cualquiera puede leer datos personales y crear, modificar o borrar estudiantes y matrículas. | **Alto** (datos personales, integridad) | **Bajo** (guards existentes) | ✅ **Corregido en esta sesión** |
| R2 | Sin migraciones: con `NODE_ENV=production`, `synchronize` está desactivado y la base debe tener el esquema creado de antemano; un despliegue limpio falla en la primera consulta. | Alto | Medio-alto (configurar migraciones TypeORM, generar la inicial, integrarla en el despliegue) | Fuera de alcance: siguiente mejora |
| R3 | Configuración duplicada: `app.module.ts` define su propio esquema Joi y la configuración de TypeORM en línea, mientras `src/config/env.validation.ts`, `database.config.ts` y `cors.config.ts` (con sus pruebas) no se usan. Las dos validaciones ya difieren (p. ej. CORS en producción). | Medio (se valida algo distinto de lo que se prueba) | Bajo-medio | Fuera de alcance: requiere decidir cuál es la fuente de verdad |

Otros pendientes conocidos, de menor prioridad: `joi` 18.3.0 tiene una vulnerabilidad alta corregida en 18.3.1 (ver *Auditoría de dependencias* en el README); los DTO de estudiantes y matrículas no están documentados en OpenAPI.

## 3. Corrección elegida: R1 · política de acceso a estudiantes y matrículas

**Por qué esta:** es el riesgo de mayor impacto, se corrige con piezas que ya existen (`JwtAuthGuard`, `RolesGuard`, `@Roles`) y se puede verificar durante la sesión. No cambia la arquitectura.

**Política aplicada**

| Rutas | Acceso |
|-------|--------|
| `GET /v1/students`, `GET /v1/students/:id`, `GET /v1/students/:id/enrollments`, `GET /v1/enrollments`, `GET /v1/courses/:id/enrollments` | JWT y rol `teacher` o `admin` |
| `POST`, `PATCH`, `DELETE` en `/v1/students` y `/v1/enrollments` | JWT y rol `admin` |

**Cambio:** `@UseGuards(JwtAuthGuard, RolesGuard)` y `@Roles(TEACHER, ADMIN)` a nivel de clase en `StudentsController` y `EnrollmentsController`; `@Roles(ADMIN)` en cada método de escritura (el decorador del método prevalece sobre el de la clase). `GET /v1/courses/:id/enrollments` recibe la misma protección de lectura. Swagger declara Bearer, `401` y `403` en esas rutas.

**Verificación**

- `test/access-policy.e2e-spec.ts` (12 pruebas): sin token → `401` en las 8 rutas afectadas; un student → `403` al leer; un teacher lee (`200`) pero no escribe (`403`); un admin crea un estudiante (`201`) que el teacher puede leer.
- `test/docs.e2e-spec.ts`: las operaciones de `/v1/students` y `/v1/enrollments` declaran Bearer, `401` y `403`.
- Aplicación en ejecución (build actual): `GET /v1/students`, `GET /v1/enrollments` y `GET /v1/courses/1/enrollments` sin token → `401` (antes `200`); `GET /v1/courses` sigue siendo público → `200`.
- Resultado: lint ✅, build ✅, 35 unitarias ✅, 32 e2e ✅.
- **Pendiente:** el contenedor `coursehub-api:1.0` se construyó antes de esta corrección; hay que reconstruir la imagen (`docker build -t coursehub-api:1.1 .`) para que la incluya.

**Cambio incompatible:** los clientes que leían estudiantes o matrículas sin token ahora reciben `401`. Es intencional: esos datos no debían ser públicos.

## 4. Explícitamente fuera de alcance

- Migraciones de base de datos (R2).
- Unificar la validación de configuración (R3).
- Mover las reglas de estudiantes y matrículas a casos de uso con puertos, como se hizo con cursos.
- Actualizar dependencias vulnerables.
- Documentar con `@ApiProperty` los DTO de estudiantes y matrículas.
