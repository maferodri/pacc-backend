/* =========================================================
   PACC - Script de inicialización (SQL Server)
   Idempotente: se puede ejecutar varias veces sin error.
   ========================================================= */

IF DB_ID('DB_PACC_BACKEND') IS NULL
BEGIN
    CREATE DATABASE DB_PACC_BACKEND;
END
GO

USE DB_PACC_BACKEND;
GO

/* =========================================================
   TABLAS  (primero todas las tablas, luego las llaves foráneas)
   ========================================================= */

/* ---------- Seguridad ---------- */

IF OBJECT_ID('dbo.Roles', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Roles (
        rol_id           UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Roles_rol_id DEFAULT NEWID(),
        nombre           NVARCHAR(100)    NULL,
        descripcion      NVARCHAR(500)    NULL,
        usuario_registra UNIQUEIDENTIFIER NULL,
        fecha_registro   DATE             NULL CONSTRAINT DF_Roles_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Roles PRIMARY KEY (rol_id)
    );
END
GO

IF OBJECT_ID('dbo.Usuarios', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usuarios (
        usuario_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Usuarios_usuario_id DEFAULT NEWID(),
        rol_id           UNIQUEIDENTIFIER NULL,
        primer_nombre    NVARCHAR(100)    NULL,
        segundo_nombre   NVARCHAR(100)    NULL,
        primer_apellido  NVARCHAR(100)    NULL,
        segundo_apellido NVARCHAR(100)    NULL,
        correo           NVARCHAR(255)    NULL,
        activo           BIT              NULL CONSTRAINT DF_Usuarios_activo DEFAULT 1,
        usuario_registra UNIQUEIDENTIFIER NULL,
        fecha_registro   DATE             NULL CONSTRAINT DF_Usuarios_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Usuarios PRIMARY KEY (usuario_id)
    );
END
GO

/* ---------- Estructura organizacional ---------- */

IF OBJECT_ID('dbo.Estructura', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Estructura (
        estructura_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Estructura_id DEFAULT NEWID(),
        descripcion      NVARCHAR(500)    NULL,
        codigo           NVARCHAR(50)     NULL,   -- "No sabemos si va"
        activo           BIT              NULL CONSTRAINT DF_Estructura_activo DEFAULT 1,
        usuario_registra UNIQUEIDENTIFIER NULL,
        fecha_registro   DATE             NULL CONSTRAINT DF_Estructura_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Estructura PRIMARY KEY (estructura_id)
    );
END
GO

IF OBJECT_ID('dbo.Unidad_administrativa', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Unidad_administrativa (
        unidad_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Unidad_id DEFAULT NEWID(),
        estructura_id     UNIQUEIDENTIFIER NULL,
        nombre            NVARCHAR(200)    NULL,
        descripcion       NVARCHAR(500)    NULL,
        techo_presupuesto INT              NULL,   -- "No sabemos si va"
        fecha_pacc        DATE             NULL,
        activo            BIT              NULL CONSTRAINT DF_Unidad_activo DEFAULT 1,
        CONSTRAINT PK_Unidad_administrativa PRIMARY KEY (unidad_id)
    );
END
GO

IF OBJECT_ID('dbo.Usuario_unidad', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usuario_unidad (
        usuario_unidad_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_UsuarioUnidad_id DEFAULT NEWID(),
        usuario_id        UNIQUEIDENTIFIER NULL,
        unidad_id         UNIQUEIDENTIFIER NULL,
        fecha_asignacion  DATE             NULL,
        fecha_fin         DATE             NULL,
        activo            BIT              NULL CONSTRAINT DF_UsuarioUnidad_activo DEFAULT 1,
        CONSTRAINT PK_Usuario_unidad PRIMARY KEY (usuario_unidad_id)
    );
END
GO

/* ---------- Clasificador del gasto ---------- */

IF OBJECT_ID('dbo.Grupo_gasto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Grupo_gasto (
        grupo_id         INT IDENTITY(1,1) NOT NULL,
        codigo           NVARCHAR(50)      NULL,
        nombre           NVARCHAR(200)     NULL,
        usuario_registra UNIQUEIDENTIFIER  NULL,
        fecha_registro   DATE              NULL CONSTRAINT DF_Grupo_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Grupo_gasto PRIMARY KEY (grupo_id)
    );
END
GO

IF OBJECT_ID('dbo.Subgrupo_gasto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Subgrupo_gasto (
        subgrupo_id      INT IDENTITY(1,1) NOT NULL,
        grupo_id         INT               NOT NULL,
        codigo           NVARCHAR(50)      NULL,
        nombre           NVARCHAR(200)     NULL,
        usuario_registra UNIQUEIDENTIFIER  NULL,
        fecha_registro   DATE              NULL CONSTRAINT DF_Subgrupo_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Subgrupo_gasto PRIMARY KEY (subgrupo_id)
    );
END
GO

IF OBJECT_ID('dbo.objeto_especifico', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.objeto_especifico (
        objeto_especifico_id INT IDENTITY(1,1) NOT NULL,
        subgrupo_id          INT               NULL,
        codigo               NVARCHAR(50)      NULL,
        nombre               NVARCHAR(200)     NULL,
        usuario_registra     UNIQUEIDENTIFIER  NULL,
        fecha_registro       DATE              NULL CONSTRAINT DF_ObjEsp_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_objeto_especifico PRIMARY KEY (objeto_especifico_id)
    );
END
GO

IF OBJECT_ID('dbo.objeto_gasto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.objeto_gasto (
        objeto_gasto_id      INT IDENTITY(1,1) NOT NULL,
        objeto_especifico_id INT               NULL,
        codigo               NVARCHAR(50)      NULL,
        nombre               NVARCHAR(200)     NULL,
        usuario_registra     UNIQUEIDENTIFIER  NULL,
        fecha_registro       DATE              NULL CONSTRAINT DF_ObjGasto_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_objeto_gasto PRIMARY KEY (objeto_gasto_id)
    );
END
GO

IF OBJECT_ID('dbo.producto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.producto (
        producto_id      INT IDENTITY(1,1) NOT NULL,
        objeto_gasto_id  INT               NULL,
        nombre           NVARCHAR(200)     NULL,
        precio_unitario  DECIMAL(18,2)     NULL,
        sugerencia       NVARCHAR(500)     NULL,   -- "no se que es esto"
        usuario_registra UNIQUEIDENTIFIER  NULL,
        fecha_registro   DATE              NULL CONSTRAINT DF_Producto_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_producto PRIMARY KEY (producto_id)
    );
END
GO

/* ---------- Versiones y PACC ---------- */

IF OBJECT_ID('dbo.estado_pacc_id', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.estado_pacc_id (
        estado_pacc_id INT IDENTITY(1,1) NOT NULL,
        descripcion    NVARCHAR(200)     NULL,
        CONSTRAINT PK_estado_pacc_id PRIMARY KEY (estado_pacc_id)
    );
END
GO

IF OBJECT_ID('dbo.Version', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Version (
        version_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Version_id DEFAULT NEWID(),
        version_base_id  UNIQUEIDENTIFIER NULL,
        nombre           NVARCHAR(200)    NULL,
        tipo             NVARCHAR(100)    NULL,
        descripcion      NVARCHAR(500)    NULL,
        version_activa   UNIQUEIDENTIFIER NULL,
        usuario_registra UNIQUEIDENTIFIER NULL,
        fecha_registro   DATE             NULL CONSTRAINT DF_Version_fecha DEFAULT CAST(GETDATE() AS DATE),
        anio             INT              NULL,
        CONSTRAINT PK_Version PRIMARY KEY (version_id)
    );
END
GO

IF OBJECT_ID('dbo.Pacc', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Pacc (
        pacc_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Pacc_id DEFAULT NEWID(),
        producto_id          INT              NULL,
        unidad_id            UNIQUEIDENTIFIER NULL,
        objeto_gasto_id      INT              NULL,
        objeto_especifico_id INT              NULL,
        subgrupo_id          INT              NULL,
        grupo_id             INT              NULL,
        version_id           UNIQUEIDENTIFIER NULL,
        descripcion          NVARCHAR(500)    NULL,
        correlativo_poa      NVARCHAR(100)    NULL,
        cantidad             INT              NULL,
        unidad_medida        NVARCHAR(50)     NULL,
        precio_unitario      DECIMAL(18,2)    NULL,
        precio_total         DECIMAL(18,2)    NULL,
        periodo              TINYINT          NULL,
        estado_id            INT              NULL,
        numero_compra        INT              NULL,
        url_imagen           NVARCHAR(500)    NULL,
        usuario_registra     UNIQUEIDENTIFIER NULL,
        fecha_registro       DATE             NULL CONSTRAINT DF_Pacc_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Pacc PRIMARY KEY (pacc_id)
    );
END
GO

/* ---------- Transacciones presupuestarias ---------- */

IF OBJECT_ID('dbo.Transaccion', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Transaccion (
        transaccion_id   UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Transaccion_id DEFAULT NEWID(),
        version_base_id  UNIQUEIDENTIFIER NULL,
        justificacion    NVARCHAR(1000)   NULL,
        usuario_registra UNIQUEIDENTIFIER NULL,
        fecha_registro   DATE             NULL CONSTRAINT DF_Transaccion_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_Transaccion PRIMARY KEY (transaccion_id)
    );
END
GO

IF OBJECT_ID('dbo.movimiento_presupuesto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.movimiento_presupuesto (
        movimiento_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Movimiento_id DEFAULT NEWID(),
        transaccion_id   UNIQUEIDENTIFIER NOT NULL,
        pacc_id          UNIQUEIDENTIFIER NULL,
        es_entrada       BIT              NULL,
        monto            DECIMAL(18,2)    NULL,
        usuario_registra UNIQUEIDENTIFIER NULL,
        fecha_registro   DATE             NULL CONSTRAINT DF_Movimiento_fecha DEFAULT CAST(GETDATE() AS DATE),
        CONSTRAINT PK_movimiento_presupuesto PRIMARY KEY (movimiento_id)
    );
END
GO

/* =========================================================
   LLAVES FORÁNEAS (todas NO ACTION al borrar/actualizar)
   ========================================================= */

-- Usuarios / Roles
IF OBJECT_ID('dbo.fk_Usuarios_rol_id_Roles', 'F') IS NULL
    ALTER TABLE dbo.Usuarios ADD CONSTRAINT fk_Usuarios_rol_id_Roles
        FOREIGN KEY (rol_id) REFERENCES dbo.Roles (rol_id);
GO
IF OBJECT_ID('dbo.fk_Usuarios_usuario_registra_Usuarios', 'F') IS NULL
    ALTER TABLE dbo.Usuarios ADD CONSTRAINT fk_Usuarios_usuario_registra_Usuarios
        FOREIGN KEY (usuario_registra) REFERENCES dbo.Usuarios (usuario_id);
GO
IF OBJECT_ID('dbo.fk_Roles_usuario_registra_Usuarios', 'F') IS NULL
    ALTER TABLE dbo.Roles ADD CONSTRAINT fk_Roles_usuario_registra_Usuarios
        FOREIGN KEY (usuario_registra) REFERENCES dbo.Usuarios (usuario_id);
GO

-- Estructura / Unidades
IF OBJECT_ID('dbo.fk_Estructura_usuario_registra_Usuarios', 'F') IS NULL
    ALTER TABLE dbo.Estructura ADD CONSTRAINT fk_Estructura_usuario_registra_Usuarios
        FOREIGN KEY (usuario_registra) REFERENCES dbo.Usuarios (usuario_id);
GO
IF OBJECT_ID('dbo.fk_Unidad_administrativa_estructura_id_Estructura', 'F') IS NULL
    ALTER TABLE dbo.Unidad_administrativa ADD CONSTRAINT fk_Unidad_administrativa_estructura_id_Estructura
        FOREIGN KEY (estructura_id) REFERENCES dbo.Estructura (estructura_id);
GO
IF OBJECT_ID('dbo.fk_usuario_unidad_usuario_id_Usuarios', 'F') IS NULL
    ALTER TABLE dbo.Usuario_unidad ADD CONSTRAINT fk_usuario_unidad_usuario_id_Usuarios
        FOREIGN KEY (usuario_id) REFERENCES dbo.Usuarios (usuario_id);
GO
IF OBJECT_ID('dbo.fk_usuario_unidad_unidad_id_Unidad_administrativa', 'F') IS NULL
    ALTER TABLE dbo.Usuario_unidad ADD CONSTRAINT fk_usuario_unidad_unidad_id_Unidad_administrativa
        FOREIGN KEY (unidad_id) REFERENCES dbo.Unidad_administrativa (unidad_id);
GO

-- Clasificador del gasto
IF OBJECT_ID('dbo.fk_Subgrupo_gasto_grupo_id_Grupo_gasto', 'F') IS NULL
    ALTER TABLE dbo.Subgrupo_gasto ADD CONSTRAINT fk_Subgrupo_gasto_grupo_id_Grupo_gasto
        FOREIGN KEY (grupo_id) REFERENCES dbo.Grupo_gasto (grupo_id);
GO
IF OBJECT_ID('dbo.fk_objeto_especifico_subgrupo_id_Subgrupo_gasto', 'F') IS NULL
    ALTER TABLE dbo.objeto_especifico ADD CONSTRAINT fk_objeto_especifico_subgrupo_id_Subgrupo_gasto
        FOREIGN KEY (subgrupo_id) REFERENCES dbo.Subgrupo_gasto (subgrupo_id);
GO
IF OBJECT_ID('dbo.fk_objeto_gasto_objeto_especifico_id_objeto_especifico', 'F') IS NULL
    ALTER TABLE dbo.objeto_gasto ADD CONSTRAINT fk_objeto_gasto_objeto_especifico_id_objeto_especifico
        FOREIGN KEY (objeto_especifico_id) REFERENCES dbo.objeto_especifico (objeto_especifico_id);
GO
IF OBJECT_ID('dbo.fk_producto_objeto_gasto_id_objeto_gasto', 'F') IS NULL
    ALTER TABLE dbo.producto ADD CONSTRAINT fk_producto_objeto_gasto_id_objeto_gasto
        FOREIGN KEY (objeto_gasto_id) REFERENCES dbo.objeto_gasto (objeto_gasto_id);
GO

-- Version
IF OBJECT_ID('dbo.fk_Version_version_base_id_Version', 'F') IS NULL
    ALTER TABLE dbo.Version ADD CONSTRAINT fk_Version_version_base_id_Version
        FOREIGN KEY (version_base_id) REFERENCES dbo.Version (version_id);
GO
IF OBJECT_ID('dbo.fk_Version_version_activa_Version', 'F') IS NULL
    ALTER TABLE dbo.Version ADD CONSTRAINT fk_Version_version_activa_Version
        FOREIGN KEY (version_activa) REFERENCES dbo.Version (version_id);
GO

-- Pacc
IF OBJECT_ID('dbo.fk_Pacc_producto_id_producto', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_producto_id_producto
        FOREIGN KEY (producto_id) REFERENCES dbo.producto (producto_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_objeto_gasto_id_objeto_gasto', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_objeto_gasto_id_objeto_gasto
        FOREIGN KEY (objeto_gasto_id) REFERENCES dbo.objeto_gasto (objeto_gasto_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_objeto_especifico_id_objeto_especifico', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_objeto_especifico_id_objeto_especifico
        FOREIGN KEY (objeto_especifico_id) REFERENCES dbo.objeto_especifico (objeto_especifico_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_subgrupo_id_Subgrupo_gasto', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_subgrupo_id_Subgrupo_gasto
        FOREIGN KEY (subgrupo_id) REFERENCES dbo.Subgrupo_gasto (subgrupo_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_grupo_id_Grupo_gasto', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_grupo_id_Grupo_gasto
        FOREIGN KEY (grupo_id) REFERENCES dbo.Grupo_gasto (grupo_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_unidad_id_Unidad_administrativa', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_unidad_id_Unidad_administrativa
        FOREIGN KEY (unidad_id) REFERENCES dbo.Unidad_administrativa (unidad_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_version_id_Version', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_version_id_Version
        FOREIGN KEY (version_id) REFERENCES dbo.Version (version_id);
GO
IF OBJECT_ID('dbo.fk_Pacc_estado_id_estado_pacc_id', 'F') IS NULL
    ALTER TABLE dbo.Pacc ADD CONSTRAINT fk_Pacc_estado_id_estado_pacc_id
        FOREIGN KEY (estado_id) REFERENCES dbo.estado_pacc_id (estado_pacc_id);
GO

-- Transacciones
IF OBJECT_ID('dbo.fk_Transaccion_version_base_id_Version', 'F') IS NULL
    ALTER TABLE dbo.Transaccion ADD CONSTRAINT fk_Transaccion_version_base_id_Version
        FOREIGN KEY (version_base_id) REFERENCES dbo.Version (version_id);
GO
IF OBJECT_ID('dbo.fk_movimiento_presupuesto_pacc_id_Pacc', 'F') IS NULL
    ALTER TABLE dbo.movimiento_presupuesto ADD CONSTRAINT fk_movimiento_presupuesto_pacc_id_Pacc
        FOREIGN KEY (pacc_id) REFERENCES dbo.Pacc (pacc_id);
GO
IF OBJECT_ID('dbo.fk_movimiento_presupuesto_transaccion_id_Transaccion', 'F') IS NULL
    ALTER TABLE dbo.movimiento_presupuesto ADD CONSTRAINT fk_movimiento_presupuesto_transaccion_id_Transaccion
        FOREIGN KEY (transaccion_id) REFERENCES dbo.Transaccion (transaccion_id);
GO

PRINT 'init.sql ejecutado correctamente';
GO
