# CourseHub API

API REST desarrollada con NestJS para la gestión de **Cursos**, **Estudiantes** y **Matrículas**, utilizando almacenamiento en memoria (sin base de datos).

## Tecnologías

- NestJS
- TypeScript
- class-validator / class-transformer
- pnpm

## Instalación y ejecución

\`\`\`bash
pnpm install
pnpm run start:dev
\`\`\`

El servidor se levanta en `http://localhost:3000`.

---

## Módulo: Courses

| Método | Ruta               | Descripción                          |
|--------|--------------------|---------------------------------------|
| GET    | `/courses`         | Lista todos los cursos (filtro opcional `?level=`) |
| GET    | `/courses/:id`     | Consulta un curso por id             |
| POST   | `/courses`         | Crea un nuevo curso                  |
| PATCH  | `/courses/:id`     | Modifica parcialmente un curso       |
| DELETE | `/courses/:id`     | Elimina un curso                     |
| GET    | `/courses/:id/enrollments` | Lista las matrículas de un curso |

**Ejemplo — Crear curso**

Request:
\`\`\`json
POST /courses
{
  "title": "Testing NestJS",
  "level": "intermediate"
}
\`\`\`

Response `201 Created`:
\`\`\`json
{
  "id": 4,
  "title": "Testing NestJS",
  "level": "intermediate"
}
\`\`\`

---

## Módulo: Students

| Método | Ruta                     | Descripción                                  |
|--------|--------------------------|-----------------------------------------------|
| GET    | `/students`              | Lista estudiantes (filtros opcionales combinables: `career`, `semester`, `isActive`) |
| GET    | `/students/:id`          | Consulta un estudiante por id                |
| POST   | `/students`              | Registra un nuevo estudiante                 |
| PATCH  | `/students/:id`          | Modifica parcialmente un estudiante          |
| PATCH  | `/students/:id/status`   | Cambia exclusivamente el estado `isActive`   |
| DELETE | `/students/:id`          | Elimina un estudiante (solo si está activo)  |
| GET    | `/students/:id/enrollments` | Lista las matrículas de un estudiante     |

**Reglas de negocio**
- El `email` debe ser único.
- `semester` debe estar entre 1 y 10.
- No se puede eliminar un estudiante inactivo.

**Ejemplo — Crear estudiante**

Request:
\`\`\`json
POST /students
{
  "name": "Juan Pérez",
  "email": "juan.perez@uleam.edu.ec",
  "age": 20,
  "career": "Software",
  "semester": 3
}
\`\`\`

Response `201 Created`:
\`\`\`json
{
  "id": 1,
  "name": "Juan Pérez",
  "email": "juan.perez@uleam.edu.ec",
  "age": 20,
  "career": "Software",
  "semester": 3,
  "isActive": true
}
\`\`\`

**Ejemplo — Email duplicado**

Response `409 Conflict`:
\`\`\`json
{
  "message": "Ya existe un estudiante con ese correo",
  "error": "Conflict",
  "statusCode": 409
}
\`\`\`

**Ejemplo — Cambiar estado activo/inactivo**

Request:
\`\`\`json
PATCH /students/1/status
{
  "isActive": false
}
\`\`\`

**Ejemplo — Eliminar estudiante inactivo (bloqueado)**

Response `409 Conflict`:
\`\`\`json
{
  "message": "No se puede eliminar un estudiante inactivo",
  "error": "Conflict",
  "statusCode": 409
}
\`\`\`

---

## Módulo: Enrollments (Matrículas)

| Método | Ruta                | Descripción                                              |
|--------|---------------------|------------------------------------------------------------|
| GET    | `/enrollments`      | Lista matrículas (filtros opcionales combinables: `studentId`, `courseId`) |
| POST   | `/enrollments`      | Registra una nueva matrícula                              |
| DELETE | `/enrollments/:id`  | Cancela una matrícula                                     |

**Reglas de negocio**
- El estudiante y el curso deben existir.
- El estudiante debe estar activo.
- No puede existir una matrícula duplicada (mismo `studentId` + `courseId`).

**Ejemplo — Matrícula válida**

Request:
\`\`\`json
POST /enrollments
{
  "studentId": 1,
  "courseId": 1
}
\`\`\`

Response `201 Created`:
\`\`\`json
{
  "id": 1,
  "studentId": 1,
  "courseId": 1
}
\`\`\`

**Ejemplo — Matrícula duplicada**

Response `409 Conflict`:
\`\`\`json
{
  "message": "El estudiante ya está matriculado en este curso",
  "error": "Conflict",
  "statusCode": 409
}
\`\`\`

**Ejemplo — Estudiante inactivo**

Response `409 Conflict`:
\`\`\`json
{
  "message": "El estudiante no se encuentra activo",
  "error": "Conflict",
  "statusCode": 409
}
\`\`\`

**Ejemplo — Curso o estudiante inexistente**

Response `404 Not Found`:
\`\`\`json
{
  "message": "Curso con id 999 no encontrado",
  "error": "Not Found",
  "statusCode": 404
}
\`\`\`

**Ejemplo — Filtrar matrículas**

\`\`\`
GET /enrollments?studentId=1
GET /enrollments?courseId=1
\`\`\`

**Ejemplo — Cancelar matrícula**

\`\`\`
DELETE /enrollments/1
\`\`\`

Response `200 OK`:
\`\`\`json
{
  "id": 1,
  "studentId": 1,
  "courseId": 1
}
\`\`\`

**Ejemplo — Cancelar matrícula inexistente**

Response `404 Not Found`:
\`\`\`json
{
  "message": "Matrícula con id 999 no encontrada",
  "error": "Not Found",
  "statusCode": 404
}
\`\`\`

---

## Arquitectura

El proyecto sigue una organización modular por recurso, cada uno con su propia carpeta:

\`\`\`
src/
├── courses/
│   ├── dto/
│   ├── courses.controller.ts
│   ├── courses.service.ts
│   └── courses.module.ts
├── students/
│   ├── dto/
│   ├── pipes/
│   │   └── parse-int.pipe.ts
│   ├── students.controller.ts
│   ├── students.service.ts
│   └── students.module.ts
├── enrollments/
│   ├── dto/
│   ├── enrollments.controller.ts
│   ├── enrollments.service.ts
│   └── enrollments.module.ts
├── app.module.ts
└── main.ts
\`\`\`

Los controllers no contienen lógica de negocio: únicamente reciben la petición, delegan al service correspondiente y devuelven la respuesta. Las validaciones de entrada se realizan mediante DTOs con `class-validator`, y el `ValidationPipe` global (`whitelist: true, forbidNonWhitelisted: true`) rechaza cualquier dato no declarado en el DTO.

Se implementó un Pipe personalizado (`ParseIntPipe`) para transformar y validar los parámetros de ruta numéricos (`id`), reutilizado en los módulos `students` y `enrollments`.

Las dependencias circulares entre `EnrollmentsModule` y los módulos `CoursesModule`/`StudentsModule` (necesarias para las rutas anidadas de consulta) se resolvieron mediante `forwardRef()`.



Pruebas

estudiantes agregados 
![alt text](image-6.png)
![alt text](image.png)
matricula duplicada 
![alt text](image-1.png)
curso inexistente 
![alt text](image-2.png)
estudiante inexistente 
![alt text](image-3.png)

Desactivar etsudiante 2 
![alt text](image-4.png)

intentar matricular estudiante inactiva 
![alt text](image-5.png)

Filtrar matricula de los estudiantes 
![alt text](image-7.png)

Filtrar atricula por cursos 
![alt text](image-8.png)





CourseHub API — Evidencia de Demostración
Proyecto Semana 5: Persistencia de estudiantes y matrículas con PostgreSQL

====================================================================
PASO 1 — Crear un curso y un estudiante activo
====================================================================

POST /courses
Request:
{
  "title": "Programación Web Avanzada",
  "level": "advanced"
}
Response 201 Created:
{
  "id": 4,
  "title": "Programación Web Avanzada",
  "level": "advanced"
}

POST /students
Request:
{
  "name": "María Fernanda Zambrano",
  "email": "maria.zambrano@uleam.edu.ec",
  "age": 23,
  "career": "Software",
  "semester": 6
}
Response 201 Created:
{
  "id": 1,
  "name": "María Fernanda Zambrano",
  "email": "maria.zambrano@uleam.edu.ec",
  "age": 23,
  "career": "Software",
  "semester": 6,
  "isActive": true
}

====================================================================
PASO 2 — Crear una matrícula válida
====================================================================

POST /enrollments
Request:
{
  "studentId": 1,
  "courseId": 2
}
Response 201 Created:
{
  "id": 1,
  "student": {
    "id": 1,
    "name": "María Fernanda Zambrano",
    "email": "maria.zambrano@uleam.edu.ec",
    "age": 23,
    "career": "Software",
    "semester": 6,
    "isActive": true
  },
  "course": {
    "id": 2,
    "title": "Curso persistente de prueba",
    "level": "beginner"
  }
}

====================================================================
PASO 3 — Reiniciar la API y consultar la misma matrícula
====================================================================

[Servidor detenido con Ctrl+C y reiniciado con pnpm run start:dev]

GET /enrollments?studentId=1
Response 200 OK:
[
  {
    "id": 1,
    "student": { "id": 1, "name": "María Fernanda Zambrano", ... },
    "course": { "id": 2, "title": "Curso persistente de prueba", ... }
  }
]

La matrícula permanece disponible tras el reinicio, confirmando que ya no
depende de un arreglo en memoria sino de PostgreSQL.

====================================================================
PASO 4 — Matrícula duplicada (409)
====================================================================

POST /enrollments
Request:
{
  "studentId": 1,
  "courseId": 2
}
Response 409 Conflict:
{
  "message": "El estudiante ya está matriculado en este curso",
  "error": "Conflict",
  "statusCode": 409
}

====================================================================
PASO 5 — Estudiante inactivo
====================================================================

PATCH /students/1/status
Request:
{"isActive": false}
Response 200 OK:
{
  "id": 1,
  "name": "María Fernanda Zambrano",
  "isActive": false
}

POST /enrollments
Request:
{
  "studentId": 1,
  "courseId": 4
}
Response 409 Conflict:
{
  "message": "El estudiante no se encuentra activo",
  "error": "Conflict",
  "statusCode": 409
}

[Estudiante reactivado nuevamente con PATCH /students/1/status {"isActive": true}]

====================================================================
PASO 6 — Filtrar matrículas por estudiante o curso
====================================================================

GET /enrollments?studentId=1
Response 200 OK:
[
  {
    "id": 1,
    "student": { "id": 1, "name": "María Fernanda Zambrano", ... },
    "course": { "id": 2, "title": "Curso persistente de prueba", ... }
  }
]

GET /enrollments?courseId=2
Response 200 OK:
[
  {
    "id": 1,
    "student": { "id": 1, "name": "María Fernanda Zambrano", ... },
    "course": { "id": 2, "title": "Curso persistente de prueba", ... }
  }
]

====================================================================
PASO 7 — Cancelar la matrícula y comprobar que ya no se encuentra
====================================================================

DELETE /enrollments/1
Response 200 OK:
{
  "id": 1,
  "student": { ... },
  "course": { ... }
}

GET /enrollments?studentId=1
Response 200 OK:
[]

La matrícula fue cancelada correctamente y ya no aparece en las consultas.

====================================================================
Verificación adicional en base de datos (DBeaver)
====================================================================

- Tablas confirmadas en PostgreSQL: courses, students, enrollments
- Foreign keys confirmadas en la tabla enrollments:
  - FK hacia courses(id)
  - FK hacia students(id)
- Restricción de email único confirmada en la tabla students (@Column unique: true)
- Restricción única compuesta (student + course) confirmada en enrollments



## Listado de cursos: filtros, paginación y ordenamiento (semana 6 sesion 11 courseapi)

`GET /courses` acepta parámetros opcionales:

| Parámetro | Descripción | Valores / límites | Por defecto |
|-----------|-------------|-------------------|-------------|
| `level` | Filtra por nivel | `beginner`, `intermediate`, `advanced` | sin filtro |
| `title` | Filtra por título exacto | texto | sin filtro |
| `page` | Número de página | entero ≥ 1 | 1 |
| `limit` | Resultados por página | entero entre 1 y 50 | 10 |
| `sortBy` | Campo de orden | `id`, `title`, `level` | `id` |
| `order` | Dirección | `ASC`, `DESC` | `ASC` |

Petición válida:

```
GET /courses?level=beginner&page=2&limit=3&sortBy=title&order=ASC
```

Respuesta resumida (`200 OK`):

```json
{
  "items": [
    { "id": 3, "title": "Git y GitHub desde cero", "level": "beginner" }
  ],
  "meta": { "total": 4, "page": 2, "limit": 3, "totalPages": 2 }
}
```

Petición inválida (`400 Bad Request`):

```
GET /courses?sortBy=createdAt
```

`sortBy` se compara con una lista cerrada de campos; nunca se usa directamente el valor recibido, para evitar consultas inseguras. `total` es la cantidad de cursos que cumplen el filtro; `items.length` es solo lo que trae la página actual.




## Búsqueda de matrículas con QueryBuilder (semana 6 sesion 12 courseapi)

`GET /enrollments` combina búsqueda de texto, filtros y paginación. Devuelve cada matrícula con su `student` y su `course`.

| Parámetro | Descripción | Valores / límites | Por defecto |
|-----------|-------------|-------------------|-------------|
| `search` | Texto contenido en el nombre del estudiante o en el título del curso (sin distinguir mayúsculas) | texto | sin búsqueda |
| `studentId` | Filtra por estudiante | entero ≥ 1 | sin filtro |
| `courseId` | Filtra por curso | entero ≥ 1 | sin filtro |
| `activeOnly` | Solo matrículas de estudiantes activos | `true` / `false` | sin filtro |
| `page` | Número de página | entero ≥ 1 | 1 |
| `limit` | Resultados por página | entero entre 1 y 50 | 10 |

Petición:

```
GET /enrollments?search=nest&activeOnly=true&page=1&limit=5
```

Respuesta resumida (`200 OK`):

```json
{
  "items": [
    {
      "id": 5,
      "student": { "id": 3, "name": "Ana Lopez", "isActive": true },
      "course": { "id": 6, "title": "Introduccion a NestJS", "level": "beginner" }
    }
  ],
  "meta": { "total": 2, "page": 1, "limit": 5, "totalPages": 1 }
}
```

Una búsqueda sin coincidencias responde `200` con `items: []` y `total: 0`, porque la colección existe aunque ninguna fila coincida.

El texto de búsqueda se envía como parámetro (`:search`) y nunca se concatena en la consulta, por lo que entradas como `' OR 1=1 --` se tratan como texto y no alteran la consulta SQL.


## Configuración por variables de entorno (semana 7 sesion 13)

La aplicación lee su configuración desde un archivo `.env` y la valida al iniciar. Si falta una variable obligatoria o tiene un valor inválido, el arranque se detiene y el mensaje nombra la variable.

1. Copia la plantilla: `.env.example` → `.env`.
2. Reemplaza `DB_PASSWORD` por tu contraseña local de PostgreSQL.

| Variable | Descripción | Obligatoria | Por defecto |
|----------|-------------|-------------|-------------|
| `NODE_ENV` | Ambiente: `development`, `test` o `production` | No | `development` |
| `PORT` | Puerto de la API | No | `3000` |
| `DB_HOST` | Servidor de PostgreSQL | Sí | — |
| `DB_PORT` | Puerto de PostgreSQL | No | `5432` |
| `DB_NAME` | Nombre de la base de datos | Sí | — |
| `DB_USER` | Usuario de PostgreSQL | Sí | — |
| `DB_PASSWORD` | Contraseña del usuario | Sí | — |

Ejemplo de falla con `DB_PORT=not-a-number`:

```
Config validation error: "DB_PORT" must be a number
```

El archivo `.env` contiene credenciales y nunca se sube al repositorio (está en `.gitignore`). Solo se publica `.env.example`, que tiene nombres y valores ficticios.

El modo `start:dev` no recarga al cambiar el `.env`: detén y vuelve a iniciar el servidor.

# CourseHub API

API REST con NestJS para gestionar **cursos**, **estudiantes** y **matrículas**, con persistencia en PostgreSQL mediante TypeORM.

## Requisitos

- Node.js 22
- pnpm
- PostgreSQL en ejecución (puerto 5432 por defecto)
- Una base de datos vacía llamada `coursehub`:

```sql
CREATE DATABASE coursehub;
```

## Configuración

1. Copia la plantilla de variables:

   - Windows: `copy .env.example .env`
   - macOS / Linux: `cp .env.example .env`

2. Abre `.env` y reemplaza `DB_PASSWORD` por tu contraseña local de PostgreSQL.

| Variable | Descripción | Obligatoria | Por defecto |
|----------|-------------|-------------|-------------|
| `NODE_ENV` | Ambiente: `development`, `test` o `production` | No | `development` |
| `PORT` | Puerto de la API | No | `3000` |
| `DB_HOST` | Servidor de PostgreSQL | Sí | — |
| `DB_PORT` | Puerto de PostgreSQL | No | `5432` |
| `DB_NAME` | Nombre de la base de datos | Sí | — |
| `DB_USER` | Usuario de PostgreSQL | Sí | — |
| `DB_PASSWORD` | Contraseña del usuario | Sí | — |

Las variables se validan al iniciar. Si falta una obligatoria o tiene un valor inválido, la aplicación se detiene y el mensaje nombra la variable, por ejemplo: `Config validation error: "DB_PORT" must be a number`.

## Ejecución

```bash
pnpm install
pnpm run start:dev
```

La API queda en `http://localhost:3000` (o en el puerto definido en `PORT`). El modo `start:dev` no recarga los cambios del `.env`: detén y vuelve a iniciar el servidor.

### Ambientes

| Ambiente | `synchronize` de TypeORM | Efecto |
|----------|--------------------------|--------|
| `development` | Activado | Las tablas se crean y ajustan solas a partir de las entidades. |
| `test` / `production` | Desactivado | TypeORM no modifica el esquema; los cambios deben hacerse con migraciones (aún no implementadas). |

Al iniciar, la aplicación registra el ambiente y el valor de `synchronize` (sin mostrar credenciales).

## Endpoints

### Cursos

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/v1/courses` | Lista paginada con filtros y orden |
| GET | `/v1/courses/:id` | Consulta un curso |
| POST | `/v1/courses` | Crea un curso |
| PATCH | `/v1/courses/:id` | Modifica un curso parcialmente |
| DELETE | `/v1/courses/:id` | Elimina un curso sin matrículas |
| GET | `/v1/courses/:id/enrollments` | Matrículas de un curso |

Parámetros de `GET /v1/courses`:

| Parámetro | Descripción | Valores | Por defecto |
|-----------|-------------|---------|-------------|
| `level` | Filtra por nivel | `beginner`, `intermediate`, `advanced` | sin filtro |
| `title` | Filtra por título exacto | texto | sin filtro |
| `page` | Página | entero ≥ 1 | 1 |
| `limit` | Resultados por página | entero entre 1 y 50 | 10 |
| `sortBy` | Campo de orden | `id`, `title`, `level` | `id` |
| `order` | Dirección | `ASC`, `DESC` | `ASC` |

### Estudiantes

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/v1/students` | Lista con filtros opcionales: `career`, `semester`, `isActive` |
| GET | `/v1/students/:id` | Consulta un estudiante |
| POST | `/v1/students` | Registra un estudiante |
| PATCH | `/v1/students/:id` | Modifica un estudiante parcialmente |
| PATCH | `/v1/students/:id/status` | Cambia solo `isActive` |
| DELETE | `/v1/students/:id` | Elimina un estudiante activo y sin matrículas |
| GET | `/v1/students/:id/enrollments` | Matrículas de un estudiante |

### Matrículas

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/v1/enrollments` | Búsqueda con filtros y paginación |
| POST | `/v1/enrollments` | Registra una matrícula |
| DELETE | `/v1/enrollments/:id` | Cancela una matrícula |

Parámetros de `GET /v1/enrollments`:

| Parámetro | Descripción | Valores | Por defecto |
|-----------|-------------|---------|-------------|
| `search` | Texto en el nombre del estudiante o el título del curso (sin distinguir mayúsculas) | texto | sin búsqueda |
| `studentId` | Filtra por estudiante | entero ≥ 1 | sin filtro |
| `courseId` | Filtra por curso | entero ≥ 1 | sin filtro |
| `activeOnly` | Solo estudiantes activos | `true` / `false` | sin filtro |
| `page` | Página | entero ≥ 1 | 1 |
| `limit` | Resultados por página | entero entre 1 y 50 | 10 |

## Ejemplos de consultas

Listado de cursos, página 2, ordenado por título:

```
GET /v1/courses?level=beginner&page=2&limit=3&sortBy=title&order=ASC
```

```json
{
  "items": [
    { "id": 5, "title": "Introduccion a NestJS", "level": "beginner" }
  ],
  "meta": { "total": 4, "page": 2, "limit": 3, "totalPages": 2 }
}
```

Búsqueda de matrículas de estudiantes activos:

```
GET /v1/enrollments?search=nest&activeOnly=true&page=1&limit=5
```

```json
{
  "items": [
    {
      "id": 3,
      "student": { "id": 2, "name": "Ana Lopez", "isActive": true },
      "course": { "id": 5, "title": "Introduccion a NestJS", "level": "beginner" }
    }
  ],
  "meta": { "total": 2, "page": 1, "limit": 5, "totalPages": 1 }
}
```

Una búsqueda sin coincidencias responde `200` con `items: []` y `total: 0`. El texto de búsqueda se envía como parámetro de la consulta y nunca se concatena, por lo que entradas como `' OR 1=1 --` se tratan como texto.

## Reglas de negocio y códigos de error

| Situación | Código |
|-----------|--------|
| Datos inválidos (campos faltantes, tipos incorrectos, `page=0`, `limit` mayor a 50) | 400 |
| Matricular a un estudiante inactivo | 400 |
| Estudiante, curso o matrícula inexistente | 404 |
| Correo de estudiante repetido | 409 |
| Matrícula duplicada (mismo estudiante y curso) | 409 |
| Eliminar un estudiante inactivo | 409 |
| Eliminar un curso o un estudiante que tiene matrículas | 409 |

## Seguridad

- El archivo `.env` contiene credenciales: **no se comparte ni se sube al repositorio** (está en `.gitignore`).
- Solo se publica `.env.example`, que tiene nombres y valores ficticios.
- La aplicación no registra contraseñas ni el objeto completo de configuración.


## Autorización y seguridad de acceso

### Roles

| Rol | Descripción |
|-----|-------------|
| `student` | Rol por defecto de toda cuenta nueva (el de menor privilegio) |
| `teacher` | Puede crear cursos y modificar los suyos |
| `admin` | Puede modificar y eliminar cualquier curso |

El registro nunca acepta un rol: un cuerpo con `role` responde `400`. Los roles de `teacher` y `admin` los asigna una persona autorizada directamente en la base de datos. El rol viaja dentro del token, por lo que un cambio de rol se aplica en el siguiente inicio de sesión.

### Política de rutas

| Ruta | Acceso |
|------|--------|
| `POST /v1/auth/register`, `POST /v1/auth/login` | Pública (el login tiene límite de solicitudes) |
| `GET /v1/auth/me` | Requiere JWT |
| `GET /v1/courses`, `GET /v1/courses/:id` | Pública |
| `GET /v1/courses/:id/enrollments` | JWT y rol `teacher` o `admin` |
| `POST /v1/courses` | JWT y rol `teacher` o `admin`; el curso queda a nombre de quien lo crea |
| `PATCH /v1/courses/:id` | JWT y rol `teacher` o `admin`; un docente solo modifica sus propios cursos |
| `DELETE /v1/courses/:id` | JWT y rol `admin` (ruta exclusiva de administración) |
| `GET` en `/v1/students` y `/v1/enrollments` (incluye `/v1/students/:id/enrollments`) | JWT y rol `teacher` o `admin` (datos personales) |
| `POST`, `PATCH`, `DELETE` en `/v1/students` y `/v1/enrollments` | JWT y rol `admin` |

La propiedad de un curso se toma del usuario autenticado, nunca del cuerpo de la petición. Los cursos sin propietario solo los modifica un administrador.

| Código | Significado |
|--------|-------------|
| 401 | No hay una identidad válida (sin token, token alterado o vencido) |
| 403 | La identidad es válida pero no tiene permiso (rol insuficiente o curso ajeno) |
| 429 | Se excedió el límite de solicitudes |

### CORS

Solo se permiten los orígenes de la variable `CORS_ORIGINS` (separados por coma, sin `*` ni barra final). En desarrollo: `http://localhost:5173`. En producción debe contener únicamente el dominio del cliente real. CORS limita qué sitios web pueden leer las respuestas desde un navegador; no reemplaza la autenticación ni la autorización, porque clientes como Postman o un script no lo aplican.

| Variable | Descripción | Obligatoria | Por defecto |
|----------|-------------|-------------|-------------|
| `CORS_ORIGINS` | Orígenes web permitidos | No | `http://localhost:5173` |

### Límite de solicitudes

`POST /auth/login` admite 5 solicitudes por minuto por dirección IP; la sexta responde `429 Too Many Requests` sin revelar si el correo existe. El resto de la API admite 100 solicitudes por minuto.

### HTTPS/TLS

**Producción requiere HTTPS.** Sin TLS un token Bearer puede ser interceptado en la red, aunque su firma sea correcta. La terminación TLS se configura en el proxy, balanceador o plataforma de despliegue; `http://localhost` solo es aceptable en desarrollo. Los secretos (`JWT_SECRET`, `DB_PASSWORD`) viven únicamente en las variables de entorno y nunca en el repositorio.
## Pruebas unitarias (semana 12)

Las pruebas usan **Vitest** (`vi.fn()` cumple el mismo papel que `jest.fn()`) y `@nestjs/testing`. Las pruebas unitarias no necesitan PostgreSQL ni HTTP: el repositorio o el caso de uso se reemplazan por un doble de prueba.

| Comando | Qué hace |
|---------|----------|
| `npm test` | Ejecuta todas las pruebas unitarias (`*.spec.ts`) |
| `npm test -- update-course` | Ejecuta solo las pruebas cuyo archivo contiene `update-course` |
| `npm run test:watch` | Vuelve a ejecutar las pruebas al guardar cambios |
| `npm run test:cov` | Ejecuta las pruebas y muestra la cobertura (equivale a `npm test -- --coverage`) |
| `npm run test:e2e` | Ejecuta las pruebas end-to-end de `test/` |

### Qué protege cada prueba

- `src/courses/use-cases/update-course.use-case.spec.ts`: la regla de propiedad. Se simula `COURSE_REPOSITORY` con `useValue`: el docente dueño y el admin pueden editar; un curso inexistente responde `404`; otro docente (o un curso sin dueño) recibe `403` **y `save` no se llama**, para garantizar que no se modificó nada.
- `src/courses/courses.controller.spec.ts`: el controlador solo delega. Se simula `UpdateCourseUseCase` y se verifica que recibe el mismo `id`, el DTO sin cambios y el usuario autenticado, y que los errores del caso de uso se propagan en lugar de convertirse en un falso `200`.
- `src/courses/courses.service.spec.ts`: la rama de eliminación. Un curso con matrículas responde `409` y no se elimina.

Regla: no se simula la unidad que se prueba. Para el caso de uso se simula el repositorio; para el controlador, el caso de uso. Una cobertura alta no garantiza calidad: una línea puede ejecutarse sin que su resultado se verifique, por eso cada prueba tiene una expectativa explícita.

## Pruebas de integración y end-to-end (semana 13 · sesión 25)

Las pruebas e2e (`test/*.e2e-spec.ts`) arrancan la aplicación completa con Supertest: rutas, guards, pipes, filter global y persistencia real en PostgreSQL. Usan la misma configuración que producción (`configureApp` en `src/app.setup.ts`, compartido con `main.ts`).

```bash
pnpm test:e2e
```

**Aislamiento de datos**

- Usan una base **separada**: `coursehub_test` (se puede cambiar con `DB_NAME_TEST`, pero debe terminar en `_test`). Si no existe, `test/utils/global-setup.ts` la crea.
- `test/utils/test-env.ts` fija `NODE_ENV=test`, `DB_NAME` y un `JWT_SECRET` exclusivo de pruebas. Estas variables tienen prioridad sobre `.env`, así que nunca se toca la base de desarrollo ni el secreto real; de `.env` solo se reutilizan las credenciales de conexión local.
- Antes de **cada** prueba se borra y recrea el esquema (`dataSource.synchronize(true)`), y la aplicación se niega a hacerlo si la base no termina en `_test`. Ninguna prueba depende del orden ni de datos previos; ejecutar el conjunto dos veces da el mismo resultado.
- Los archivos e2e se ejecutan en serie (`fileParallelism: false`, el equivalente de `--runInBand`) porque comparten la base.

**Casos cubiertos** (`test/courses.e2e-spec.ts`): `GET /courses` público; `POST /courses` sin token → `401`, con rol estudiante → `403`, cuerpo inválido → `400`, como docente → `201` con `createdByUserId`; `PATCH /courses/:id` de otro docente → `403` sin modificar el curso, del dueño → `200`; id no numérico → `400`. Las identidades de práctica se crean con `/auth/register` + `/auth/login`; el rol docente se asigna directamente en la base de pruebas porque el registro público siempre crea estudiantes.

## Integración continua (semana 13 · sesión 26)

El flujo `.github/workflows/quality.yml` se ejecuta en cada `push` a `main` y en cada pull request. Cada control es un paso con nombre propio, para saber cuál falló sin leer todo el registro:

| Job | Pasos |
|-----|-------|
| **Lint, pruebas unitarias y build** | `pnpm install --frozen-lockfile` (instalación reproducible desde `pnpm-lock.yaml`) → `pnpm lint` (oxlint) → `pnpm test` → `pnpm build` |
| **Pruebas e2e (PostgreSQL)** | Levanta un contenedor `postgres:16` efímero (credenciales solo de CI) → `pnpm test:e2e` |
| **Revisión de dependencias** | Solo en pull requests: `actions/dependency-review-action` bloquea el PR si agrega dependencias con vulnerabilidades `high` o `critical`. Requiere que el repositorio sea público o tenga GitHub Advanced Security; si no, este job fallará y debe desactivarse. |

El proyecto usa **pnpm** (no hay `package-lock.json`), por eso el flujo usa `pnpm install --frozen-lockfile` en lugar de `npm ci`.

### Auditoría de dependencias (pendiente)

`pnpm audit` reporta vulnerabilidades. No se actualizaron versiones a ciegas: primero hay que identificar el paquete afectado, su compatibilidad y las pruebas necesarias. En las dependencias de **producción** (`pnpm audit --prod`):

| Paquete | Llega por | Actualización mínima segura |
|---------|-----------|-----------------------------|
| `joi` (high) | dependencia directa | `>=18.3.1` (parche dentro de `^18`) |
| `proxy-addr` (critical), `body-parser` (high), `qs` (moderate), `multer` (high) | `@nestjs/platform-express` → `express` | Actualizar `@nestjs/platform-express` cuando publique versiones corregidas, o usar `pnpm.overrides` y volver a correr unitarias + e2e |

El resto son dependencias de desarrollo (`vite`, `vitest`, `@nestjs/cli`, etc.) que no se despliegan.

## Documentación OpenAPI (semana 14 · sesión 27)

Con la aplicación en marcha (fuera de producción):

- Interfaz interactiva: `http://localhost:3000/docs`
- Documento OpenAPI en JSON: `http://localhost:3000/docs-json` (importable en Postman, Insomnia o generadores de clientes)

La documentación se genera con `@nestjs/swagger` desde los decoradores (`src/app.setup.ts → setupDocs`) y **no se publica cuando `NODE_ENV=production`**. Para cursos y autenticación se documentan los DTO de entrada (campos, ejemplos, valores permitidos), las respuestas exitosas y los errores relevantes (`400`, `401`, `403`, `404`, `409`, `429`), todos con la forma pública `{ statusCode, path, timestamp, message }` (`ErrorResponseDto`). Las rutas protegidas declaran el esquema **Bearer JWT**: en `/docs`, pulsa **Authorize** y pega el `accessToken` de `POST /v1/auth/login`.

`test/docs.e2e-spec.ts` compara el documento con la API real: si una ruta, su seguridad o el DTO de creación cambian sin actualizar la documentación, la prueba falla.

## Versionado y colección de cliente (semana 14 · sesión 28)

La API usa **versionado por URI**: las rutas de recursos son `/v1/auth`, `/v1/courses`, `/v1/students` y `/v1/enrollments`. `GET /` y `/welcome` siguen sin versión porque no forman parte del contrato de recursos. El versionado se activa en `configureApp`, antes de generar el documento OpenAPI, por lo que `/docs` muestra las rutas reales. **Cambio incompatible:** las rutas sin versión (`/courses`, `/auth/login`…) ya no existen y responden `404`; los clientes deben anteponer `/v1`.

### Colección Postman

`postman/coursehub.postman_collection.json` (formato Postman v2.1) contiene el flujo de un cliente, con pruebas en cada solicitud:

1. **Autenticación**: registro (correo único por ejecución), inicio de sesión (guarda el token) y `GET /v1/auth/me`.
2. **Lectura pública**: `GET /v1/courses`.
3. **Errores de autorización**: crear curso sin token → `401` y como student → `403`; verifica que el cliente recibe la forma pública del error y un mensaje mostrable.
4. **Escritura protegida (opcional)**: inicio de sesión teacher, crear curso → `201`, actualizarlo → `200` y que otro usuario lo modifique → `403`. Se omite si no se definen `teacherEmail`/`teacherPassword`.

`postman/local.postman_environment.json` solo tiene valores de práctica: `baseUrl`, una contraseña de práctica y `teacherEmail`/`teacherPassword` **vacíos**. Los tokens se guardan durante la ejecución y nunca en el repositorio. Las credenciales de un teacher se pasan al ejecutar, no se escriben en el archivo:

```bash
pnpm start:dev   # en otra terminal

npx newman@6.2.3 run postman/coursehub.postman_collection.json \
  -e postman/local.postman_environment.json \
  --env-var "teacherEmail=<correo de un teacher>" \
  --env-var "teacherPassword=<su contraseña>"
```

En Postman: **Import** → ambos archivos → seleccionar el entorno *CourseHub local* → **Run collection**. Un usuario teacher lo crea una persona autorizada (ver *Roles*).

## Docker y producción (semana 15 · sesión 29)

El `Dockerfile` es **multi-etapa**: `build` instala todas las dependencias y compila; `prod-deps` instala solo las de producción; la etapa final `runtime` recibe únicamente `package.json`, `node_modules` de producción y `dist/`, se ejecuta como el usuario `node` (no root) y define `NODE_ENV=production`. `.dockerignore` excluye `node_modules`, `dist`, `.env*`, `.git`, pruebas y documentación.

**Construir y ejecutar**

```bash
docker build -t coursehub-api:1.0 .

cp .env.docker.example .env.docker   # valores de práctica; .env.docker está en .gitignore
docker run --rm -p 3000:3000 --env-file .env.docker coursehub-api:1.0

curl http://localhost:3000/          # ruta de salud → 200 "CourseHub API esta en línea"
```

La imagen define un `HEALTHCHECK` sobre `GET /`. En producción `/docs` no se publica (responde `404`).

**Variables requeridas** (se pasan al contenedor; la imagen no contiene ningún valor real):

| Variable | Obligatoria | Ejemplo / por defecto |
|----------|-------------|-----------------------|
| `DB_HOST` | Sí | `host.docker.internal` (PostgreSQL de tu máquina) |
| `DB_PORT` | No | `5432` |
| `DB_NAME` | Sí | `coursehub` |
| `DB_USER` | Sí | `postgres` |
| `DB_PASSWORD` | Sí | — |
| `JWT_SECRET` | Sí | ≥ 32 caracteres aleatorios |
| `JWT_EXPIRES_IN` | No | `15m` |
| `CORS_ORIGINS` | Sí en producción | `https://app.ejemplo.com` |
| `PORT` | No | `3000` |

**Limitación conocida:** con `NODE_ENV=production`, TypeORM no crea tablas (`synchronize: false`) y el proyecto aún no tiene migraciones, por lo que el esquema de la base debe existir previamente.

**Verificación sin Docker:** se reprodujo la etapa `runtime` en una carpeta limpia (solo `package.json`, lockfile, `dist/` y `pnpm install --prod`; sin `src/`, `.env` ni dependencias de desarrollo). Con las variables pasadas desde fuera y `NODE_ENV=production`, la API arrancó: `GET /` → `200`, `GET /v1/courses` → `200`, `/docs` → `404`. Después, la imagen `coursehub-api:1.0` se construyó y ejecutó en Docker Desktop (ver *Carga básica contra el contenedor Docker* en la sesión 30).

## Carga básica y extensión WebSocket (semana 15 · sesión 30)

### Prueba de carga básica

`scripts/load-test.mjs` mide latencia y códigos de estado con un número pequeño y controlado de solicitudes. **Mide; no certifica capacidad.** Límites de seguridad: solo destinos locales, máximo 1000 solicitudes y 20 concurrentes.

```bash
node scripts/load-test.mjs --url "http://localhost:3000/v1/courses?limit=10" --requests 100 --concurrency 10
node scripts/load-test.mjs --url http://localhost:3000/v1/auth/me --requests 100 --concurrency 10 --token <jwt>
```

**Hipótesis:** con 10 solicitudes concurrentes, una ruta pública y una protegida responden sin errores hasta 100 solicitudes; al superar el límite global (100 solicitudes por minuto, por IP y ruta) responden `429`.

**Entorno:** Windows 10, Node 22.16, PostgreSQL local, build de producción (`node dist/main`), base `coursehub_test`, una sola instancia, mismo equipo como cliente.

| Escenario | Solicitudes / concurrencia | Códigos | p50 | p95 | Máx. |
|-----------|---------------------------|---------|-----|-----|------|
| A. `GET /v1/courses` (pública, en frío) | 100 / 10 | 100 × `200` | 7.7 ms | 1129 ms | 1279 ms |
| A'. `GET /v1/courses` tras calentar con 10 solicitudes | 90 / 10 | 90 × `200` | 44 ms | 85 ms | 165 ms |
| B. `GET /v1/auth/me` (protegida, JWT) | 100 / 10 | 100 × `200` | 80 ms | 139 ms | 232 ms |
| C. `GET /v1/courses`, 50 más en el mismo minuto | 50 / 10 | 50 × `429` | 45 ms | 96 ms | 197 ms |

**Conclusiones:** la hipótesis se cumple. El p95 alto de A no es un límite de la API: las primeras ~10 solicitudes concurrentes esperan a que se abran las conexiones a PostgreSQL (calentamiento: p50 ≈ 500 ms); en caliente (A') el p95 baja a 85 ms. Los `429` de C son el limitador de solicitudes funcionando, no un fallo. Estos números dependen del equipo y no deben extrapolarse a producción.

### Carga básica contra el contenedor Docker

Entorno: contenedor `coursehub-api:1.0` en Docker Desktop (Windows), PostgreSQL local
accedido por `host.docker.internal`, `NODE_ENV=production`. Prueba local y autorizada,
con `scripts/load-test.mjs` contra `GET /v1/courses?limit=10` sin autenticación.

| Corrida | Peticiones | Concurrencia | Resultado | p50 | p95 | máx |
|---|---|---|---|---|---|---|
| Inicial | 100 | 10 | 100 × 200 | 155 ms | 1315 ms | 1466 ms |
| Repetida | 90 | 10 | 90 × 200 | 139 ms | 956 ms | 1241 ms |
| Límite | 200 | 20 | 100 × 200, 100 × 429 | 245 ms | 1179 ms | 2076 ms |

Observaciones:
- Sin errores de red ni 5xx en ninguna corrida.
- El limitador global (100 peticiones por minuto) responde 429 al superarse y protege
  la API: tras agotarse la ventana, rechazar es rápido (p50 ~60 ms).
- La latencia típica es baja (p50 ~140 ms), pero el p95 se mantiene cerca de 1 s con
  concurrencia 10, incluso repitiendo la prueba. Posibles causas, sin confirmar:
  tamaño del pool de conexiones a PostgreSQL y la red entre el contenedor y la base
  en el host.
- Para mejorar: medir con un pool mayor, añadir un índice o caché a la consulta de
  listado si crece la tabla, y repetir en un entorno con la base en la misma red.
- Límite de la prueba: una sola máquina, una ruta pública, sin autenticación, y el
  cliente de carga compite por recursos con el contenedor.

### Extensión: notificaciones en tiempo real por WebSocket

**Caso de uso:** cuando un docente o admin crea un curso, los clientes autenticados reciben el evento `course.created` sin tener que consultar la API.

- **Arquitectura:** `CoursesService.create` publica el evento a través del puerto `CourseEventsPublisher` (`COURSE_EVENTS_PUBLISHER`), solo **después** de guardar el curso. `CoursesGateway` (Socket.IO) es el adaptador que lo emite; la lógica de negocio no depende de WebSocket. La API REST, sus guards y su documentación no cambian.
- **Seguridad:** el namespace `/courses` solo acepta conexiones con un JWT válido (el mismo de `POST /v1/auth/login`). Sin token o con token inválido, el servidor emite `error` `{ statusCode: 401, message: 'Unauthorized' }` y cierra la conexión. Los WebSockets usan los mismos orígenes CORS (`CORS_ORIGINS`) que HTTP.
- **Evento** `course.created`: `{ id, title, level, createdByUserId }`.

**Cómo comprobarlo**

```js
// npm i socket.io-client   (cliente de ejemplo, Node o navegador)
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/courses', { auth: { token: '<accessToken>' } });
socket.on('course.created', (course) => console.log('Nuevo curso:', course));
socket.on('error', (error) => console.error(error)); // 401 si el token no es válido
```

Luego crea un curso con `POST /v1/courses` usando un token de teacher o admin: el cliente imprime el evento.

**Pruebas:** `test/courses-events.e2e-spec.ts` verifica con un cliente Socket.IO real que se rechazan conexiones sin token o con token inválido, que un cliente autenticado recibe `course.created` con los datos del curso creado y que una creación rechazada (`403`) no emite nada. `courses.service.spec.ts` verifica que el evento se publica después de guardar y nunca si el guardado falla.

## Revisión final y defensa (semana 16 · sesiones 31 y 32)

- [`docs/revision-final.md`](docs/revision-final.md): revisión técnica con evidencia (arquitectura, seguridad, calidad, contrato, operación), tres riesgos clasificados por impacto y esfuerzo, la corrección aplicada y lo que queda explícitamente fuera de alcance.
- [`docs/guion-demo.md`](docs/guion-demo.md): guion de demostración (preparación, cuentas de práctica, plan de respaldo, seis bloques con comportamiento observable) y respuestas a las preguntas de defensa.

**Corrección aplicada:** estudiantes y matrículas eran accesibles sin autenticación (`GET /v1/students` sin token respondía `200` con datos personales). Ahora requieren JWT: leer exige `teacher` o `admin` y escribir exige `admin` (ver *Política de rutas*). Lo verifica `test/access-policy.e2e-spec.ts`. **Cambio incompatible:** los clientes que leían estos datos sin token ahora reciben `401`.
