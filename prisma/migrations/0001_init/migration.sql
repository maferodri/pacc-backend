CREATE TABLE [Roles] (
	[rol_id] UNIQUEIDENTIFIER NOT NULL,
	[nombre] NVARCHAR(MAX),
	[descripcion] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([rol_id])
);

CREATE TABLE [Usuarios] (
	[usuario_id] UNIQUEIDENTIFIER NOT NULL,
	[rol_id] UNIQUEIDENTIFIER,
	[primer_nombre] NVARCHAR(MAX),
	[segundo_nombre] NVARCHAR(MAX),
	[primer_apellido] NVARCHAR(MAX),
	[segundo_apellido] NVARCHAR(MAX),
	[correo] NVARCHAR(MAX),
	[activo] BIT,
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([usuario_id])
);

CREATE TABLE [Estructura] (
	[estructura_id] UNIQUEIDENTIFIER NOT NULL,
	[descripcion] NVARCHAR(MAX),
	[codigo] NVARCHAR(MAX),
	[activo] BIT,
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([estructura_id])
);

EXEC sys.sp_addextendedproperty
    @name=N'MS_Description', @value=N'No sabemos si va',
    @level0type=N'SCHEMA',@level0name=N'dbo',
    @level1type=N'TABLE',@level1name=N'Estructura',
    @level2type=N'COLUMN',@level2name=N'codigo';

CREATE TABLE [Unidad_administrativa] (
	[unidad_id] UNIQUEIDENTIFIER NOT NULL,
	[estructura_id] UNIQUEIDENTIFIER,
	[nombre] NVARCHAR(MAX),
	[descripcion] NVARCHAR(MAX),
	[techo_presupuesto] INTEGER,
	[fecha_pacc] DATE,
	[activo] BIT,
	PRIMARY KEY([unidad_id])
);

EXEC sys.sp_addextendedproperty
    @name=N'MS_Description', @value=N'No sabemos si va',
    @level0type=N'SCHEMA',@level0name=N'dbo',
    @level1type=N'TABLE',@level1name=N'Unidad_administrativa',
    @level2type=N'COLUMN',@level2name=N'techo_presupuesto';

CREATE TABLE [Usuario_unidad] (
	[usuario_unidad_id] UNIQUEIDENTIFIER NOT NULL,
	[usuario_id] UNIQUEIDENTIFIER,
	[unidad_id] UNIQUEIDENTIFIER,
	[fecha_asignacion] DATE,
	[fecha_fin] DATE,
	[activo] BIT,
	PRIMARY KEY([usuario_unidad_id])
);

CREATE TABLE [Grupo_gasto] (
	[grupo_id] INTEGER NOT NULL IDENTITY,
	[codigo] NVARCHAR(MAX),
	[nombre] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([grupo_id])
);

CREATE TABLE [Subgrupo_gasto] (
	[subgrupo_id] INTEGER NOT NULL IDENTITY,
	[grupo_id] INTEGER,
	[codigo] NVARCHAR(MAX),
	[nombre] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([subgrupo_id])
);

CREATE TABLE [objeto_especifico] (
	[objeto_especifico_id] INTEGER NOT NULL IDENTITY,
	[subgrupo_id] INTEGER,
	[codigo] NVARCHAR(MAX),
	[nombre] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([objeto_especifico_id])
);

CREATE TABLE [objeto_gasto] (
	[objeto_gasto_id] INTEGER NOT NULL IDENTITY,
	[objeto_especifico_id] INTEGER,
	[codigo] NVARCHAR(MAX),
	[nombre] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([objeto_gasto_id])
);

CREATE TABLE [producto] (
	[producto_id] INTEGER NOT NULL IDENTITY,
	[objeto_gasto_id] INTEGER,
	[nombre] NVARCHAR(MAX),
	[precio_unitario] FLOAT,
	[sugerencia] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([producto_id])
);

EXEC sys.sp_addextendedproperty
    @name=N'MS_Description', @value=N'no se que es esto',
    @level0type=N'SCHEMA',@level0name=N'dbo',
    @level1type=N'TABLE',@level1name=N'producto',
    @level2type=N'COLUMN',@level2name=N'sugerencia';

CREATE TABLE [Pacc] (
	[pacc_id] UNIQUEIDENTIFIER NOT NULL,
	[producto_id] INTEGER,
	[unidad_id] UNIQUEIDENTIFIER,
	[objeto_gasto_id] INTEGER,
	[objeto_especifico_id] INTEGER,
	[subgrupo_id] INTEGER,
	[grupo_id] INTEGER,
	[version_id] UNIQUEIDENTIFIER,
	[descripcion] NVARCHAR(MAX),
	[correlativo_poa] NVARCHAR(MAX),
	[cantidad] INTEGER,
	[unidad_medida] NVARCHAR(MAX),
	[precio_unitario] FLOAT,
	[precio_total] FLOAT,
	[periodo] TINYINT,
	[estado_id] INTEGER,
	[numero_compra] INTEGER,
	[url_imagen] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([pacc_id])
);

CREATE TABLE [Version] (
	[version_id] UNIQUEIDENTIFIER NOT NULL,
	[version_base_id] UNIQUEIDENTIFIER,
	[nombre] NVARCHAR(MAX),
	[tipo] NVARCHAR(MAX),
	[descripcion] NVARCHAR(MAX),
	[version_activa] BIT,
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	[anio] INTEGER,
	PRIMARY KEY([version_id])
);

CREATE TABLE [Transaccion] (
	[transaccion_id] UNIQUEIDENTIFIER NOT NULL,
	[version_base_id] UNIQUEIDENTIFIER,
	[justificacion] NVARCHAR(MAX),
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([transaccion_id])
);

CREATE TABLE [movimiento_presupuesto] (
	[movimiento_id] UNIQUEIDENTIFIER,
	[transaccion_id] UNIQUEIDENTIFIER NOT NULL,
	[pacc_id] UNIQUEIDENTIFIER,
	[es_entrada] BIT,
	[monto] FLOAT,
	[usuario_registra] UNIQUEIDENTIFIER,
	[fecha_registro] DATE,
	PRIMARY KEY([movimiento_id])
);

CREATE TABLE [estado_pacc_id] (
	[estado_pacc_id] INTEGER NOT NULL IDENTITY,
	[descripcion] NVARCHAR(MAX),
	PRIMARY KEY([estado_pacc_id])
);


ALTER TABLE [Usuarios]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Roles]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Unidad_administrativa]
ADD FOREIGN KEY([estructura_id])
REFERENCES [Estructura]([estructura_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Estructura]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Usuario_unidad]
ADD FOREIGN KEY([usuario_id])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Usuario_unidad]
ADD FOREIGN KEY([unidad_id])
REFERENCES [Unidad_administrativa]([unidad_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Subgrupo_gasto]
ADD FOREIGN KEY([grupo_id])
REFERENCES [Grupo_gasto]([grupo_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [objeto_especifico]
ADD FOREIGN KEY([subgrupo_id])
REFERENCES [Subgrupo_gasto]([subgrupo_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [objeto_gasto]
ADD FOREIGN KEY([objeto_especifico_id])
REFERENCES [objeto_especifico]([objeto_especifico_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [producto]
ADD FOREIGN KEY([objeto_gasto_id])
REFERENCES [objeto_gasto]([objeto_gasto_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([producto_id])
REFERENCES [producto]([producto_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([objeto_gasto_id])
REFERENCES [objeto_gasto]([objeto_gasto_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([unidad_id])
REFERENCES [Unidad_administrativa]([unidad_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([version_id])
REFERENCES [Version]([version_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Version]
ADD FOREIGN KEY([version_base_id])
REFERENCES [Version]([version_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([estado_id])
REFERENCES [estado_pacc_id]([estado_pacc_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([objeto_especifico_id])
REFERENCES [objeto_especifico]([objeto_especifico_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([subgrupo_id])
REFERENCES [Subgrupo_gasto]([subgrupo_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Pacc]
ADD FOREIGN KEY([grupo_id])
REFERENCES [Grupo_gasto]([grupo_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [Transaccion]
ADD FOREIGN KEY([version_base_id])
REFERENCES [Version]([version_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [movimiento_presupuesto]
ADD FOREIGN KEY([pacc_id])
REFERENCES [Pacc]([pacc_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE [movimiento_presupuesto]
ADD FOREIGN KEY([transaccion_id])
REFERENCES [Transaccion]([transaccion_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER TABLE [Usuarios]
ADD FOREIGN KEY([rol_id])
REFERENCES [Roles]([rol_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER TABLE [Grupo_gasto]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER TABLE [Subgrupo_gasto]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER TABLE [objeto_especifico]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER TABLE [objeto_gasto]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER TABLE [producto]
ADD FOREIGN KEY([usuario_registra])
REFERENCES [Usuarios]([usuario_id])
ON UPDATE NO ACTION ON DELETE NO ACTION;
