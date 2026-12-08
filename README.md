## Cómo ejecutar el proyecto

### Requisitos
- Java 21
- Node.js (versión LTS) y npm
- PostgreSQL con una base de datos llamada `finsafe_db`

### Backend (puerto 8080)
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### Frontend (puerto 5173)
```powershell
cd frontend
npm install
npm run dev
```

El frontend reenvía las llamadas `/api/*` al backend mediante el proxy de Vite
(`frontend/vite.config.ts`), por lo que el backend debe estar corriendo.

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