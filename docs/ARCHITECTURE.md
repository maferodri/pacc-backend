# Arquitectura del backend (vertical slicing)

Este backend sigue la misma idea que el frontend: dividir por **verticales de
negocio**, no por capas horizontales. Cada módulo vive completo en
`src/modules/<dominio>/` y agrupa sus rutas, controladores, servicios, acceso a
datos y tipos.

La referencia de pantallas y del modelo de dominios es el frontend:
`pacc-frontend/src/views` (ver `pacc-frontend/docs/ARCHITECTURE.md`).

> Estado actual: **esquema + conexión**. `src/shared/db` expone un pool único a
> SQL Server (`getPool`, `query`, `checkDatabase`, `closeDatabase`). El backend
> abre la conexión al arrancar y la cierra al apagar. Los repositories de cada
> módulo deben usar `query`/`getPool` de `src/shared/db`, no crear conexiones
> propias. Endpoints existentes: `GET /health` y `GET /health/db`.

## Estructura

```txt
src/
├── app.ts                 # composición: middlewares + montaje de routers
├── index.ts               # arranque del servidor
├── config/                # parámetros globales (env, cors)
├── shared/                # código transversal, sin lógica de un dominio
│   ├── db/                # pool y helpers de conexión a SQL Server
│   ├── middlewares/       # manejo de errores, auth, validación
│   └── types/             # tipos utilitarios compartidos
└── modules/               # verticales (un directorio por dominio)
    └── <dominio>/
        ├── routes/        # endpoints (Express Router)
        ├── controllers/   # capa HTTP: parsea request y responde
        ├── services/      # reglas de negocio (sin Express)
        ├── repositories/  # consultas SQL Server (sin Express)
        └── types/         # DTOs y tipos del dominio
```

`repositories/` es el equivalente del `data/` del frontend: ahí vive el acceso a
datos. Cuando existan endpoints, se implementan en este orden:

```txt
routes -> controllers -> services -> repositories -> SQL Server
```

## Reglas de dependencias

- Un **módulo no importa archivos internos de otro módulo**.
- Si dos módulos necesitan lo mismo:
  - un tipo/contrato de dominio → `src/shared/types`
  - una utilidad → `src/shared`
  - un dato de otro dominio → se expone una **función pública del service** del
    módulo dueño (no se importa su repository).
- `app.ts` es el único punto que conoce todos los routers; los monta bajo `/api`.
- Los **controllers** no escriben SQL: delegan en services/repositories.
- Los **services** no conocen Express: reciben y devuelven datos.

## Módulos y su origen en el frontend

| Módulo | Vertical(es) del frontend | Tablas principales |
| --- | --- | --- |
| `dashboard` | `admin/dashboard`, `jefes/DashboardJefes` | `Pacc`, `Transaccion`, `movimiento_presupuesto` |
| `pacc` | `admin/consolidado`, `jefes/pac` | `Pacc`, `estado_pacc_id`, `Version`, catálogo |
| `presupuesto` | `admin/presupuesto` | `Pacc`, `objeto_gasto`, `Unidad_administrativa` |
| `catalogos-gasto` | (sin pantalla propia; alimenta presupuesto y pacc) | `Grupo_gasto`, `Subgrupo_gasto`, `objeto_especifico`, `objeto_gasto`, `producto` |
| `reasignacion` | `admin/reasignacion` | `Transaccion`, `movimiento_presupuesto`, `Pacc` |
| `historial` | `admin/historial` | `Transaccion`, `movimiento_presupuesto` |
| `techos` | `configuracion/techos` | `Unidad_administrativa.techo_presupuesto` |
| `versiones` | `configuracion/historial-versiones` | `Version` |
| `seguridad` | `sadmin/usuarios`, `sadmin/roles`, `sadmin/permisos` | `Roles`, `Usuarios` (+ `Permisos` pendiente) |
| `organizacion` | `sadmin/estructuras`, `sadmin/unidades`, `configuracion/ajustes-fechas` | `Estructura`, `Unidad_administrativa`, `Usuario_unidad` |

## Contrato de respuesta

El frontend ya define el contrato de los listados en
`src/shared/types/PaginatedResponse.ts`. El backend debe respetarlo:

```txt
GET /api/<recurso>?page=1&pageSize=10&<filtros>
```

```ts
interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  error: string;
  success: boolean;
}
```

## Reglas de negocio que ya existen en el frontend

`pacc-frontend/src/views/admin/reasignacion/validacion.ts` contiene las reglas
del traslado presupuestario y debe portarse al `service` de `reasignacion`:

- Debe seleccionarse una unidad administrativa.
- Debe haber al menos una cuenta de origen y una de destino.
- No se puede repetir una cuenta dentro de origen ni dentro de destino.
- Una cuenta de destino no puede ser también de origen.
- Los montos deben ser mayores a cero y no superar el saldo disponible.
- El total extraído debe ser igual al total recibido.
- El motivo debe tener al menos 10 caracteres.

## Decisiones pendientes (antes de los endpoints)

1. **Saldos**: el frontend usa `saldo_disponible` y `saldo_comprometido` por
   `ObjetoGasto`, pero en `db/init.sql` no existe una tabla de presupuesto por
   cuenta. Hay que decidir si el saldo se calcula (`techo - comprometido`) o se
   agrega una tabla.
2. **Movimientos**: `movimiento_presupuesto` apunta a `pacc_id`, mientras que el
   traslado del frontend mueve saldo entre **objetos de gasto**. Falta definir
   si el movimiento referencia el ítem PACC o la cuenta.
3. **Permisos**: `/sadmin/permisos` existe en el frontend, pero no hay tabla
   `Permisos` en `db/init.sql`.
4. **Atomicidad**: un traslado debe crear una `Transaccion` y sus
   `movimiento_presupuesto` dentro de una sola transacción SQL.

## Siguiente paso

Definir los endpoints por módulo (método, ruta, DTO de entrada/salida) y luego
implementarlos en `routes -> controllers -> services -> repositories`.
