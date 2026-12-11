## Cómo ejecutar el proyecto

### Requisitos
- Java 21
- Node.js (versión LTS) y npm
- PostgreSQL con una base de datos llamada `finsafe_db`

### Backend (puerto 8080)
Los secretos no están en el repositorio: se pasan por variables de entorno.

| Variable | Para qué | Si falta |
|---|---|---|
| `SPRING_DATASOURCE_PASSWORD` | Contraseña del PostgreSQL local (usuario `postgres`) | El backend no conecta con la base |
| `JWT_SECRET` | Clave para firmar las sesiones (32 caracteres o más) | Usa una aleatoria: las sesiones se cierran al reiniciar |
| `CORS_ORIGENES` | Orígenes permitidos, separados por comas | Solo `http://localhost:5173` y `:4173` |

```powershell
cd backend
$env:SPRING_DATASOURCE_PASSWORD = "<tu contraseña local>"
$env:JWT_SECRET = "<una clave larga y aleatoria>"
.\mvnw.cmd spring-boot:run
```
En Linux o macOS: `export SPRING_DATASOURCE_PASSWORD=… JWT_SECRET=…` y `./mvnw spring-boot:run`.

### Frontend (puerto 5173)
```powershell
cd frontend
npm install
npm run dev
```

El frontend reenvía las llamadas `/api/*` al backend mediante el proxy de Vite
(`frontend/vite.config.ts`), por lo que el backend debe estar corriendo.

### Backend con la base de Supabase (FIN-35)
La base oficial de FinSafe está en Supabase. Para usarla en vez de un PostgreSQL local,
se activa el perfil `supabase` y se pasan los datos de conexión por variables de entorno
(pídelos al líder del equipo; **nunca** se suben al repositorio):
```bash
export SPRING_PROFILES_ACTIVE=supabase
export SUPABASE_DB_HOST=aws-2-us-east-1.pooler.supabase.com SUPABASE_DB_USER=postgres.<id-del-proyecto>
export SUPABASE_DB_PASSWORD=<contraseña de la base>
cd backend && ./mvnw spring-boot:run
```
Detalle en `docs/despliegue/FIN-35-supabase.md`.

### Pruebas de integración frontend–backend
Con el backend y el frontend (`npm run dev`) en marcha:
```bash
cd frontend
npm run test:integracion
```
Detalle y resultados en `docs/calidad/FIN-31-pruebas-integracion.md`.

### Estructura del frontend (`frontend/src`)
- `api/`: cliente HTTP y servicios por módulo
- `components/`: componentes reutilizables
- `context/`: estado global (autenticación)
- `layouts/`: layouts de página
- `pages/`: vistas (Login, Registro, Dashboard, Presupuestos, Transacciones, Perfil)
- `routes/`: enrutador y rutas protegidas
- `types/`: tipos TypeScript basados en los DTOs del backend
- `utils/`: funciones auxiliares