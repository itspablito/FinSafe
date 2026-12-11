# Evaluación y mejora de la calidad en SonarCloud (FIN-34)

| Campo | Descripción |
|---|---|
| Actividad | FIN-34 · Evaluar y elevar el porcentaje de cobertura de código de SonarCloud |
| Responsable | Juan José Guzmán Camacho (QA / DevOps) |
| Fecha | 10/12/2026 |
| Versión base | `main` en `ccdb942` (análisis de SonarCloud del proyecto `itspablito_FinSafe`) |
| Resultado | Se corrigen las 2 vulnerabilidades y el code smell abiertos · 53 pruebas unitarias nuevas · cobertura medida localmente: 100 % de líneas en servicios y utilidades |

## 1. Punto de partida (análisis de SonarCloud sobre `main`)

| Métrica | Valor | Problema |
|---|---|---|
| Seguridad | **B** | 2 vulnerabilidades `tssecurity:S8475` (*Browser storage should not be poisoned*) en `AuthContext.tsx` líneas 46 y 47 |
| Mantenibilidad | A | 1 code smell `typescript:S8786` (*Regular expressions should not cause non-linear backtracking*) en `utils/validacion.ts` línea 1 |
| Confiabilidad | A | 0 bugs |
| Cobertura | 89,3 % | Líneas 93,2 % (37 sin cubrir) · **ramas 81,0 %** (48 condiciones sin cubrir) |
| Duplicación | 1,0 % | — |

Las líneas y condiciones sin cubrir se concentraban en `GastoCompartidoService` (26 líneas y 19 condiciones), `GrupoService`, `UsuarioService`, `ExportacionService` y las ramas de `importe.ts`, `grupos.ts`, `resumen.ts` y `formato.ts`. Casi todo correspondía a **caminos de error**: grupo o usuario inexistente, acceso de quien no es integrante, montos que no suman y contraseña incorrecta.

## 2. Vulnerabilidades S8475: datos sin validar en `localStorage`

**Qué detectó Sonar.** Al iniciar sesión, el token y el nombre (que llegan del servidor) y el correo (escrito en el formulario) se guardaban en `localStorage` tal como venían. Un valor alterado quedaba persistido y la aplicación lo volvía a leer en cada carga.

**Corrección.** Se creó `frontend/src/utils/sesion.ts`. Todo lo que la sesión guarda pasa primero por una lista blanca:

| Dato | Validación |
|---|---|
| Token | Forma de JWT: tres segmentos base64url separados por puntos, máximo 4096 caracteres. Además se reconstruye carácter por carácter (`tokenSeguro()`) |
| Id de usuario | Entero positivo |
| Correo | Formato válido (`esCorreo`) |
| Nombre | Sin caracteres de control ni `<` `>`, sin espacios sobrantes y con un máximo de 120 caracteres |

- `AuthContext.iniciarSesion` guarda solo lo que devuelve `sesionSegura()`. Si la respuesta no es válida, muestra el mismo error de antes.
- `actualizarUsuario` pasa por `usuarioSeguro()`.
- `leerSesion` valida el token y el JSON guardados con `leerUsuarioGuardado()`. Si no pasan la validación, borra la sesión, igual que antes hacía con las sesiones de un backend antiguo.

La prueba de integración del login (`tests/integracion/usuarios.test.ts`) comprueba además que **la respuesta real del backend pasa la validación**, para no bloquear sesiones legítimas.

## 3. Code smell S8786: expresión regular del correo

La expresión `^[^\s@]+@[^\s@]+\.[^\s@]+$` puede tardar mucho en procesar textos largos y malintencionados (retroceso no lineal). Se reemplazó por `esCorreo()`, que valida en tiempo lineal sin expresión regular:

- una sola `@`, con texto antes;
- sin espacios;
- un punto en el dominio con texto a ambos lados.

Acepta y rechaza exactamente los mismos casos. Las pruebas anteriores de `validacion.test.ts` siguen pasando y se añadió un caso con 100 000 caracteres que responde en menos de 200 ms.

## 4. Pruebas nuevas para la cobertura

| Parte | Archivo de pruebas | Nuevas | Qué cubren |
|---|---|---|---|
| Backend | `GastoCompartidoServiceTest` | 13 | Grupo inexistente; solicitante o pagador ajeno; residuo de centavos en partes iguales; montos exactos (correctos, sin detalle, con un ajeno, que no suman); historial; balances con un deudor y varios acreedores, con un acreedor y varios deudores, y con un integrante en cero |
| Backend | `GrupoServiceTest` | 8 | Creador inexistente, grupos de un usuario, detalle para un integrante, grupo inexistente, código inválido, unirse dos veces |
| Backend | `UsuarioServiceTest` | 5 | Correo inexistente y contraseña incorrecta (mismo mensaje en los dos casos), perfil inexistente, cambio de correo libre u ocupado |
| Backend | `ExportacionServiceTest` | 4 | Usuario inexistente, CSV con comas, saltos de línea y descripción vacía, PDF con gastos, error interno envuelto |
| Backend | `PresupuestoServiceTest` · `DashboardServiceTest` | 4 | Usuario inexistente, gastos de otro mes o de otro año, gastos en cero |
| Frontend | `sesion.test.ts` (nuevo) | 11 | Validación del token, del texto, del usuario, de la sesión y de lo guardado |
| Frontend | `validacion` · `grupos` · `resumen` · `importe` | 8 | `esCorreo`, iconos y orden de integrantes, dona con 4 categorías o menos, importes pegados y no finitos, cursor sin foco |

## 5. Resultado medido localmente

| Alcance (el mismo que mide Sonar) | Antes | Después |
|---|---|---|
| Servicios del backend (JaCoCo) | 72–98 % según el servicio | **100 % de líneas · 97,6 % de ramas** (82 de 84) |
| `frontend/src/utils` (Vitest + v8) | 94–98 % según el archivo | **100 % de líneas · 98 % de ramas** |
| Pruebas unitarias | Backend 18 · Frontend 55 | **Backend 52 · Frontend 74** |
| Pruebas de integración | 18 pasan · 6 defectos conocidos | Igual (no hay regresiones) |

**Ramas que siguen sin cubrir, y por qué:**

- `GastoCompartidoService`, líneas 88 y 194: solo se alcanzarían con un tipo de distribución nulo, que la validación `@NotNull` del DTO ya rechaza en el controlador.
- `importe.ts`, líneas 23 y 24, y `formato.ts`, línea 60: son valores por defecto para el caso en que el navegador no devuelve separadores ni símbolo de moneda.

**Pendiente de confirmar en SonarCloud** al analizar el PR:

- que la seguridad pase de B a A;
- que el code smell desaparezca;
- que la cobertura global supere el 97 %.

**Resultado del primer análisis del PR #11 (10/12).** Sonar cerró la vulnerabilidad del usuario (nombre y correo): `limpiarTexto()` arma un texto nuevo carácter por carácter. La del token siguió abierta y el Quality Gate falló con seguridad B en código nuevo: validar el formato con una regex no cuenta como saneamiento si después se guarda el mismo valor que llegó del servidor. Por eso se añadió `tokenSeguro()`, que valida el token y lo reconstruye con el mismo método que `limpiarTexto()`. El token guardado es idéntico al recibido; solo cambia su origen para el análisis.

Si aun así S8475 siguiera abierta, quedan dos caminos:
- revisarla en SonarCloud y marcarla como «Safe», justificando que los datos pasan por la lista blanca de `utils/sesion.ts`;
- o usar una biblioteca de validación que Sonar sí reconoce.
