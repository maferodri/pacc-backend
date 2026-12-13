# Módulos del backend

Cada carpeta es una **vertical de negocio** y sigue la división del frontend
(`pacc-frontend/src/views`). La descripción completa está en
[`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md).

Cada módulo debe crecer con estas capas:

```txt
<modulo>/
├── routes/        # endpoints (Express Router)
├── controllers/   # capa HTTP
├── services/      # reglas de negocio
├── repositories/  # consultas SQL Server
└── types/         # DTOs y tipos del dominio
```

Regla: un módulo no importa archivos internos de otro módulo. Lo compartido vive
en `src/shared`.
