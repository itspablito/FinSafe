# Pruebas iniciales de integración frontend–backend (FIN-31)

| Campo | Descripción |
|---|---|
| Actividad | FIN-31 · Realizar pruebas iniciales de integración entre frontend y backend |
| Responsable | Juan José Guzmán Camacho (QA) |
| Fecha de ejecución | 08/12/2026 (repetida tras fusionar los PR #6 a #8) |
| Versión probada | `main` en `d331d74` (incluye los PR #1 a #8: pantallas de movimientos y grupos, SonarCloud y CI) |
| Resultado | 18 pruebas pasan · 6 fallan como defecto conocido (`it.fails`) · 4 defectos abiertos |
| Actualización (11/12) | D1 corregido en la rama `fix/seguridad-r2-r3-r4`: 26 pruebas, 24 pasan y 2 fallan como defecto conocido (D2 y D4) |

## 1. Qué se probó y cómo

Las pruebas usan **el código real del frontend** (`src/api/http.ts` y los servicios de `src/api/`) contra **el backend real** con PostgreSQL. Las peticiones pasan por el **proxy `/api` de Vite**, igual que en la aplicación. Así se verifica que el contrato entre las dos partes coincide: rutas, cuerpos, tipos de TypeScript, token JWT, códigos de error y mensajes.

Se usa [Vitest](https://vitest.dev) solo como ejecutor, la misma versión de las pruebas unitarias (FIN-33), pero con su propia configuración (`vitest.integracion.config.ts`). Por eso `npm test` y la CI siguen corriendo solo las pruebas unitarias de `src/`: estas necesitan el backend y el frontend en marcha. Los archivos están en `frontend/tests/integracion/`:

| Archivo | Cubre | Historias |
|---|---|---|
| `usuarios.test.ts` | Registro, correo duplicado, validaciones, login, contraseña incorrecta, perfil con y sin token, edición del perfil, token alterado | FIN-1, FIN-2, FIN-3, FIN-28, FIN-29 |
| `finanzas.test.ts` | Ingresos y gastos, categoría según el tipo, valores inválidos, presupuesto mensual, panel principal, exportación CSV y PDF | FIN-4, FIN-5, FIN-6, FIN-11, FIN-12, FIN-27 |
| `grupos.test.ts` | Crear grupo, unirse con código, código inexistente, gasto en partes iguales, liquidación, acceso de un no integrante | FIN-7 a FIN-10 |
| `seguridad.test.ts` | Que un usuario no pueda leer ni modificar los datos de otro | Transversal |

`setup.ts` simula lo mínimo del navegador (`localStorage` y `window.location`) para usar el cliente HTTP desde Node. `ayudas.ts` crea usuarios únicos en cada ejecución y guarda la sesión igual que `AuthContext`.

### Cómo ejecutarlas

```bash
# 1. Backend (puerto 8080) con PostgreSQL y la base finsafe_db (ver variables en el README)
cd backend && SPRING_DATASOURCE_PASSWORD=… ./mvnw spring-boot:run

# 2. Frontend (puerto 5173): las pruebas pasan por su proxy /api
cd frontend && npm install && npm run dev

# 3. En otra terminal
cd frontend && npm run test:integracion
```

Si el frontend corre en otra dirección: `FINSAFE_URL=http://localhost:4173 npm run test:integracion`.

## 2. Resultados

| Módulo | Pasan | Defecto conocido | Observación |
|---|---|---|---|
| Usuarios | 8 | 1 | El login ya devuelve `token` y `usuarioId`, y el cliente envía `Authorization: Bearer`; los dos fallos de integración vistos el 07/12 están corregidos. El defecto conocido es D4. |
| Finanzas personales | 5 | 1 | Presupuesto (con el nuevo cálculo por mes), panel y exportación cuadran con los movimientos registrados. |
| Módulo compartido | 5 | 0 | La liquidación en partes iguales cuadra (600.000 / −600.000). |
| Seguridad | 0 | 4 | Ver D1. |
| **Total** | **18** | **6** | |

Las pruebas marcadas con `it.fails` describen el comportamiento correcto y fallan hoy por un defecto. Cuando el defecto se corrija, Vitest las marcará como fallidas por «pasar inesperadamente»: es el aviso para quitar el `.fails`.

Además, sobre la misma base:

- Backend: `./mvnw test` da 17 de 17 pruebas en verde, pero solo con una base PostgreSQL disponible (ver D5).
- Frontend: `npm run lint`, `npm test` (pruebas unitarias con cobertura) y `npm run build` pasan sin errores.

## 3. Defectos encontrados

| N.º | Severidad | Defecto | Dónde | Cómo se reproduce | Corrección sugerida |
|---|---|---|---|---|---|
| D1 | **Alta** | **Un usuario puede leer y modificar los datos de otro.** El backend valida que el token sea auténtico, pero no que el `{usuarioId}` de la URL sea el dueño del token. | Backend: todos los controladores con `/usuario/{id}` o `/{id}` | Con la sesión de A, `GET /api/usuarios/{idDeB}` devuelve 200 con el perfil de B, y `POST /api/transacciones/usuario/{idDeB}` crea un gasto en la cuenta de B (201). Lo mismo con el panel y la edición del perfil. | **Corregido el 11/12** (rama `fix/seguridad-r2-r3-r4`): el filtro JWT deja como identidad el `usuarioId` del token y `PropietarioInterceptor` responde 403 con mensaje si no coincide con el de la URL. Las 4 pruebas ya no llevan `it.fails`. |
| D2 | Media | El backend acepta un gasto con una categoría de ingreso (por ejemplo, GASTO con SUELDO). El formulario del frontend filtra las categorías, pero cualquier cliente puede enviar la combinación inválida, y esos datos alteran el panel y el presupuesto. | Backend: `TransaccionService` | `POST /api/transacciones/usuario/{id}` con `tipo: GASTO` y `categoria: SUELDO` devuelve 201. | Validar en el servicio que la categoría pertenezca al tipo y responder 400. |
| D3 | Media | Antes del PR #6, cualquier 403 con sesión iniciada cerraba la sesión, incluso los errores de negocio como «No perteneces a este grupo». | Frontend `main`: `src/api/http.ts` | Un usuario sin acceso a un grupo abre sus gastos: se borra el token y se redirige a `/login`. | **Corregido** al fusionar el PR #6. |
| D4 | Media | Desde el PR #6 (ya en `main`), un token vencido o inválido **no cierra la sesión**: el usuario queda dentro de la aplicación con todas las llamadas fallando y el mensaje «Error 403». El PR supone que Spring Security responde 403 sin cuerpo, pero responde con un JSON `{timestamp, status, error, path}`. | Frontend: `src/api/http.ts` | Alterar el token guardado y recargar una vista. La prueba «con un token alterado… cierra la sesión y va a /login» queda como defecto conocido. | Que el backend responda **401** cuando el token es inválido (un `AuthenticationEntryPoint`) y que el frontend cierre la sesión con 401. Alternativa: tratar como sesión vencida el 403 con el JSON por defecto de Spring (`error: "Forbidden"` y `path`). |
| D5 | Baja | `BackendApplicationTests.contextLoads` necesita una base PostgreSQL real (la CI de FIN-33 la levanta como servicio; en local sigue haciendo falta) en `localhost:5432` con la contraseña de `SPRING_DATASOURCE_PASSWORD` (desde el 11/12 ya no está en `application.properties`). Sin ella, `./mvnw test` falla aunque las 16 pruebas unitarias pasen. | Backend: pruebas | Ejecutar `./mvnw test` sin PostgreSQL. | Perfil de pruebas con H2 o Testcontainers, y credenciales por variables de entorno. |
| D6 | Baja | El frontend no tenía `.gitignore`, así que `node_modules/`, `dist/` y `coverage/` aparecían como archivos nuevos y podían subirse por error. | Frontend | `git status` tras `npm install` o `npm test`. | **Corregido en esta rama** (`frontend/.gitignore`). |

## 4. Lo que queda fuera

- **Pruebas de punta a punta por pantalla** (clics en el navegador). Estas pruebas cubren el contrato entre el frontend y el backend; lo visual se revisó a mano en el PR, y una suite con Playwright puede ser el siguiente paso.
- **Rendimiento y carga.** No se midieron.

## 5. Conclusión

La integración de lo que hay en `main` funciona para los flujos principales: registro, login con JWT, perfil, movimientos, presupuesto, panel, exportación y grupos. **D1 es un problema de seguridad que debe corregirse antes de cualquier entrega o demostración con datos reales.** D4 entró a `main` con el PR #6 y debe corregirse para que una sesión vencida lleve al login.
