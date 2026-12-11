# Base de datos en Supabase (FIN-35)

| Campo | Descripción |
|---|---|
| Actividad | FIN-35 · Implementación de API para captura de información de login: base de datos en Supabase |
| Responsable | Juan José Guzmán Camacho (DevOps) |
| Fecha | 10/12/2026 |
| Resultado | Usuarios, inicio de sesión, movimientos, presupuestos y grupos se guardan en el PostgreSQL de Supabase. El despliegue público ya la usa, con los datos que había migrados |

## 1. Qué cambió

- **Perfil de Spring `supabase`** (`backend/src/main/resources/application-supabase.properties`):
  - conecta al *Session pooler* de Supabase por SSL;
  - usa un pool chico de 5 conexiones (el plan gratuito comparte un cupo pequeño);
  - no muestra el SQL en el log.
- **Configuración local intacta:** sin el perfil, el backend sigue usando el PostgreSQL local de `application.properties`, igual que la CI y las pruebas.
- **Cómo funciona el login:**
  - el registro guarda el usuario en la tabla `usuarios` de Supabase, con la contraseña cifrada con BCrypt;
  - el login la compara ahí y entrega el JWT del backend, como antes.
  - Los usuarios aparecen en el *Table Editor* de Supabase, no en *Authentication*, porque no se usa Supabase Auth.
- **Las tablas las crea Hibernate** (`ddl-auto=update`) al arrancar con el perfil.

## 2. Seguridad

Supabase publica una API REST (PostgREST) sobre el esquema `public`, que se usa con las keys *publishable* o *anon*. Para que nadie pueda leer `usuarios` (con los hashes de contraseñas) ni los movimientos por esa vía, `backend/src/main/resources/supabase-seguridad.sql` corre en cada arranque, después de Hibernate:

1. Activa **RLS** en todas las tablas de `public`, sin políticas, así que la API no devuelve filas.
2. Quita todos los permisos de los roles `anon` y `authenticated` sobre tablas y secuencias, también para las que se creen después (`ALTER DEFAULT PRIVILEGES`).

El backend se conecta como `postgres`, que tiene `BYPASSRLS`, así que esto no le afecta.

Verificado el 10/12: con la key publishable, `GET /rest/v1/usuarios` responde `42501 permission denied`.

**Credenciales:**
- Ni las keys ni la contraseña de la base están en el repositorio. Llegan por las variables `SUPABASE_DB_HOST`, `SUPABASE_DB_PORT`, `SUPABASE_DB_NAME`, `SUPABASE_DB_USER` y `SUPABASE_DB_PASSWORD`.
- El backend solo necesita la contraseña de la base. Las API keys (publishable y secret) no se usan.

## 3. Migración de los datos

- La base del despliegue en el Redmi se copió a Supabase con `pg_dump --data-only`, con el backend detenido: 2 usuarios, 2 movimientos, 2 grupos, 3 integrantes y 1 presupuesto.
- Las secuencias de los ids quedaron ajustadas.
- La base local del Redmi se apagó, pero sus datos se conservan como respaldo.

## 4. Rendimiento medido

| Desde | Una consulta | Login | Registrar un movimiento |
|---|---|---|---|
| PC (Cali) | 170–200 ms | 0,25 s | 0,7 s |
| Redmi, por el enlace público | 200–400 ms | 1,1–2,6 s | 1,8–3,5 s (a veces hasta 10 s) |

El proyecto de Supabase está en **us-west-2 (Oregón)**. Cada acción de la app hace varias consultas, y en cada una se paga el viaje de ida y vuelta. Un proyecto en **us-east-1 (Virginia)** quedaría más cerca de Colombia.

## 5. Cómo probarlo

```bash
cd backend
SPRING_PROFILES_ACTIVE=supabase SUPABASE_DB_HOST=… SUPABASE_DB_USER=… SUPABASE_DB_PASSWORD=… ./mvnw spring-boot:run
```

El log debe decir `The following 1 profile is active: "supabase"` y `Started BackendApplication`. En el *Table Editor* de Supabase aparecen las 7 tablas con el candado de RLS.
