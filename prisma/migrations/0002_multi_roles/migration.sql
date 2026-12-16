-- Varios roles por usuario: se elimina Usuarios.rol_id (rol único)
-- y se usa la relación muchos-a-muchos implícita Usuarios <-> Roles.

-- DropForeignKey
-- SQL Server genera el nombre de la FK automáticamente en 0001_init, así que
-- se busca por tabla/columna en lugar de asumir un nombre concreto.
DECLARE @fk_rol sysname
DECLARE @sql nvarchar(max)
SELECT @fk_rol = fk.name
FROM sys.foreign_keys fk
JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
JOIN sys.columns c ON c.object_id = fkc.parent_object_id AND c.column_id = fkc.parent_column_id
WHERE fk.parent_object_id = OBJECT_ID('dbo.Usuarios') AND c.name = 'rol_id'
IF @fk_rol IS NOT NULL
BEGIN
  SET @sql = 'ALTER TABLE [dbo].[Usuarios] DROP CONSTRAINT ' + QUOTENAME(@fk_rol)
  EXEC(@sql)
END

-- AlterTable
ALTER TABLE [dbo].[Usuarios] DROP COLUMN [rol_id];

-- CreateTable
CREATE TABLE [dbo].[_Usuarios_rol_idToRoles] (
    [A] UNIQUEIDENTIFIER NOT NULL,
    [B] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [_Usuarios_rol_idToRoles_AB_unique] UNIQUE NONCLUSTERED ([A],[B])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [_Usuarios_rol_idToRoles_B_index] ON [dbo].[_Usuarios_rol_idToRoles]([B]);

-- AddForeignKey
ALTER TABLE [dbo].[_Usuarios_rol_idToRoles] ADD CONSTRAINT [_Usuarios_rol_idToRoles_A_fkey] FOREIGN KEY ([A]) REFERENCES [dbo].[Roles]([rol_id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[_Usuarios_rol_idToRoles] ADD CONSTRAINT [_Usuarios_rol_idToRoles_B_fkey] FOREIGN KEY ([B]) REFERENCES [dbo].[Usuarios]([usuario_id]) ON DELETE CASCADE ON UPDATE CASCADE;
