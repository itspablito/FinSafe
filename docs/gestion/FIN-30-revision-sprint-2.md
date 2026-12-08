# Revisión de avances del sprint y validación de Pull Requests (FIN-30)

| Campo | Descripción |
|---|---|
| Actividad | FIN-30 · Revisar los avances del sprint y validar los Pull Requests |
| Responsable | Juan José Guzmán Camacho (líder, DevOps y QA) |
| Fecha de revisión | 08/12/2026 |
| Alcance | FIN Sprint 2 (16/11 al 23/11, todavía activo) y PR #1 a #6 de `itspablito/FinSafe` |
| Pruebas de apoyo | `docs/calidad/FIN-31-pruebas-integracion.md` (FIN-31) |

## 1. Avance del sprint

FIN Sprint 2 debía cerrar el **23/11** y sigue activo. Estado en Jira al 08/12:

| Issue | Actividad | Responsable | Estado |
|---|---|---|---|
| FIN-23 | Diseñar la arquitectura inicial | Jesús Arenas | Listo (16/11) |
| FIN-24 | Definir el modelo de datos | Jesús Arenas | Listo (16/11) |
| FIN-25 | Revisar la estructura inicial del backend | Jesús Arenas | Listo (23/11) |
| FIN-26 | Preparar la estructura base del frontend | Juan Pablo Rodríguez | Listo (30/11) · PR #1 |
| FIN-27 | Diseñar la pantalla principal | Juan Pablo Rodríguez | Listo (07/12) · PR #3 |
| FIN-28 | Interfaz de inicio de sesión y registro | Juan Pablo Rodríguez | Listo (08/12) · PR #4 |
| FIN-29 | Interfaz del perfil de usuario | Juan Pablo Rodríguez | Listo (08/12) · PR #5 |
| FIN-30 | Revisar avances y validar PR | Juan José Guzmán | Este documento |
| FIN-31 | Pruebas iniciales de integración | Juan José Guzmán | Ver informe de FIN-31 |
| FIN-32 | Pruebas unitarias de servicios críticos | Jesús Arenas | En curso · PR #2 fusionado |
| FIN-33 | Análisis estático y control de calidad | Juan José Guzmán | Por hacer |

**Lectura:**

- De las 9 tareas originales del sprint quedan 7 en Listo. Con FIN-30 y FIN-31 se completan las 9.
- FIN-32 y FIN-33 se agregaron después del inicio del sprint.
- El sprint lleva **dos semanas de retraso** respecto a su fecha de cierre.
- En la línea base del proyecto (FIN-1 a FIN-22) solo falta **FIN-11**, el panel de indicadores. Sigue en Por hacer aunque el endpoint del panel (`/api/dashboard`) existe desde el 23/11 y las pruebas de FIN-31 confirman que responde bien. Al corte de la semana 4 (07/12), el EV es 240 h de 268 h y el PV es 155 h, así que el SPI es 1,55 (verde).

## 2. Validación de los Pull Requests

Criterios aplicados a cada PR:

- compila (`npm run build` / `./mvnw test`);
- pasa el lint (`npm run lint`);
- referencia su issue de Jira;
- tiene un alcance acotado;
- tuvo al menos una revisión antes de fusionarse;
- pasa las pruebas de integración de FIN-31.

| PR | Autor · fusionó | Issue | Compila y lint | Pruebas | Revisión previa | Resultado |
|---|---|---|---|---|---|---|
| #1 · Estructura base del frontend | itspablito · JesusArenas4, 16 min después | FIN-26 | Sí | Base de las pruebas de FIN-31 | Ninguna | **Aceptado con observaciones**: faltó `frontend/.gitignore` (agregado en FIN-31). |
| #2 · Pruebas unitarias del backend | JesusArenas4 · itspablito | FIN-32 (no lo nombra) | Sí | 17/17 con PostgreSQL; `contextLoads` falla sin base de datos | Ninguna | **Aceptado con observaciones**: ver D5 de FIN-31. La rama `Feat-pruebas` no sigue la convención `feature/FIN-xx`. |
| #3 · Pantalla principal | itspablito · JesusArenas4 | FIN-27 | Sí | Sí | Ninguna | **Aceptado con observaciones**: incluye un cambio de backend ajeno a la historia (actualización de Spring Boot a 4.1.3). |
| #4 · Login y registro | itspablito · JesusArenas4 | FIN-28 | Sí | Sí: login con JWT y token en cada llamada | Ninguna | **Aceptado**. Lleva dentro los commits del PR #3 (PR encadenados). |
| #5 · Perfil de usuario | itspablito · JesusArenas4 | FIN-29 | Sí | Sí: perfil, edición, sin token | Ninguna | **Aceptado**. Lleva dentro los commits de los PR #3 y #4. |
| #6 · Movimientos, nuevo movimiento y grupos (abierto) | itspablito · — | **Ninguno** | Sí | 18 de 19; falla «token alterado cierra la sesión» | Pendiente | **Cambios solicitados**: ver la sección 3. |

## 3. Revisión del PR #6 (abierto)

**Lo bueno:**

- Las pantallas siguen el diseño de Figma y compilan sin errores ni avisos de lint.
- Corrige que en `main` cualquier 403 cierre la sesión: ahora un error de negocio como «No perteneces a este grupo» se muestra en pantalla (D3 de FIN-31).
- Valida la respuesta del login antes de guardar la sesión.

**Cambios solicitados antes de fusionar:**

1. **Sesión vencida (D4 de FIN-31).** El PR cierra la sesión solo si el 403 llega sin cuerpo. Spring Security responde el token inválido o vencido con un JSON (`{timestamp, status, error, path}`), así que esa condición nunca se cumple: el usuario queda dentro de la aplicación viendo «Error 403» en todas las vistas. Propuesta: que el backend responda 401 para un token inválido y que el frontend cierre la sesión con 401.
2. **Issue de Jira.** El PR no referencia ninguna actividad. Las pantallas de movimientos y grupos son la interfaz de FIN-4 a FIN-10, que no tienen tareas de interfaz en Jira. Hay que crear la actividad y nombrarla en el título del PR.
3. **Tamaño.** Son 36 archivos y unas 4.200 líneas en un solo PR. Para la próxima, conviene separar movimientos y grupos.

## 4. Hallazgos de proceso y de seguridad

| N.º | Severidad | Hallazgo | Acción propuesta |
|---|---|---|---|
| R1 | **Alta** | **Ningún PR (del #1 al #5) tuvo una revisión antes de fusionarse.** Varios se fusionaron entre 1 y 16 minutos después de abrirse, y `main` no tiene reglas de protección. | Proteger `main`: exigir 1 aprobación y prohibir el push directo. QA (FIN-30) aprueba antes de fusionar. |
| R2 | **Alta** | **La clave para firmar los JWT está escrita en el código** (`JwtUtil.java`) y el repositorio es **público**. Cualquiera puede generar un token válido para cualquier usuario. | Leer la clave desde una variable de entorno, cambiarla y no volver a subirla. |
| R3 | **Alta** | La contraseña de la base de datos está en `application.properties`, también pública. | Usar variables de entorno (`SPRING_DATASOURCE_PASSWORD`) y cambiar la contraseña. |
| R4 | **Alta** | Un usuario puede leer y modificar los datos de otro cambiando el id en la URL (D1 de FIN-31). | Corregir en el backend antes de cualquier demostración con datos reales. |
| R5 | Media | No hay integración continua: nadie compila ni prueba automáticamente cada PR. | Crear un flujo de GitHub Actions con build, lint y `./mvnw test`. Encaja con FIN-33. |
| R6 | Media | Los PR #3 a #5 se abrieron encadenados (cada uno con los commits del anterior) y el #3 mezcla un cambio de backend. Así cuesta revisar cada historia por separado. | Una rama por historia, creada desde `main`, con commits solo de esa historia. |
| R7 | Baja | Las ramas fusionadas no se borran (`delete_branch_on_merge` está apagado) y hay nombres de rama fuera de la convención (`Feat-pruebas`). | Activar el borrado automático y usar `feature/FIN-xx-descripcion`. |
| R8 | Baja | FIN Sprint 2 sigue abierto dos semanas después de su fecha de cierre. | Cerrar el sprint al terminar FIN-30 y FIN-31, y pasar FIN-32 y FIN-33 a uno nuevo. |

## 5. Conclusión

El sprint entregó lo que prometía: arquitectura, modelo de datos, estructura del frontend y las tres pantallas base, y las pruebas de integración confirman que el frontend y el backend se entienden. **Antes de seguir sumando funcionalidades hay que cerrar R1 a R4**: revisión obligatoria de los PR, sacar la clave JWT y la contraseña del repositorio, y validar en el backend que cada usuario solo acceda a lo suyo. El PR #6 queda con **cambios solicitados** hasta resolver el punto 1 de la sección 3 y asociarlo a una actividad de Jira.
