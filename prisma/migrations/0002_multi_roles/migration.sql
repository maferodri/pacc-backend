-- Varios roles por usuario: se elimina Usuarios.rol_id (rol único)
-- y se usa la relación muchos-a-muchos implícita Usuarios <-> Roles.

-- DropForeignKey
ALTER TABLE [dbo].[Usuarios] DROP CONSTRAINT [FK__Usuarios__rol_id__05A3D694];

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
