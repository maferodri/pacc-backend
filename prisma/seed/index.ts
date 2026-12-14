/**
 * Seed completo tipo demo (ejecución única).
 *
 * Uso:  npm run db:seed
 *
 * Limpia todas las tablas del dominio en orden inverso a las FKs y vuelve a
 * sembrar: estructura, unidades, roles, usuarios (con varios roles), catálogo
 * de gasto (grupo > subgrupo > objeto específico > objeto de gasto), versiones,
 * PACC y movimientos/traslados de presupuesto.
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaMssql } from '@prisma/adapter-mssql';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  ESTRUCTURAS,
  GRUPOS,
  MOVIMIENTOS,
  PACC_ITEMS,
  ROLES,
  UNIDADES,
  USUARIOS,
  VERSIONES,
} from './data';

const prisma = new PrismaClient({
  adapter: new PrismaMssql(process.env.DATABASE_URL as string),
});

const HOY = new Date();

function fecha(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Borra todas las tablas del dominio (single-use seed). */
async function limpiar(): Promise<void> {
  // Hijos primero para respetar las FK.
  await prisma.movimiento_presupuesto.deleteMany();
  await prisma.Transaccion.deleteMany();
  await prisma.Pacc.deleteMany();
  await prisma.Version.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.objeto_gasto.deleteMany();
  await prisma.objeto_especifico.deleteMany();
  await prisma.Subgrupo_gasto.deleteMany();
  await prisma.Grupo_gasto.deleteMany();
  await prisma.estado_pacc_id.deleteMany();
  await prisma.Usuario_unidad.deleteMany();
  // Pivote M:N de roles (no tiene modelo en Prisma).
  await prisma.$executeRawUnsafe('DELETE FROM [_Usuarios_rol_idToRoles]');
  await prisma.Usuarios.deleteMany();
  await prisma.Roles.deleteMany();
  await prisma.Unidad_administrativa.deleteMany();
  await prisma.Estructura.deleteMany();
  console.log('🧹  Tablas limpiadas.');
}

async function sembrar(): Promise<void> {
  // ── Estructuras ───────────────────────────────────────────
  const estructuraPorCodigo = new Map<string, string>();
  for (const e of ESTRUCTURAS) {
    const id = randomUUID();
    await prisma.Estructura.create({
      data: {
        estructura_id: id,
        codigo: e.codigo,
        descripcion: e.descripcion,
        activo: true,
        fecha_registro: HOY,
      },
    });
    estructuraPorCodigo.set(e.codigo, id);
  }
  console.log(`🏛️   ${ESTRUCTURAS.length} estructuras.`);

  // ── Unidades administrativas ──────────────────────────────
  const unidadPorNombre = new Map<string, string>();
  for (const u of UNIDADES) {
    const id = randomUUID();
    await prisma.Unidad_administrativa.create({
      data: {
        unidad_id: id,
        nombre: u.nombre,
        descripcion: u.descripcion,
        techo_presupuesto: u.techo,
        fecha_pacc: fecha(u.fechaPacc),
        activo: u.activo,
        estructura_id: estructuraPorCodigo.get(u.estructuraCodigo) ?? null,
      },
    });
    unidadPorNombre.set(u.nombre, id);
  }
  console.log(`🏢  ${UNIDADES.length} unidades administrativas.`);

  // ── Roles (permisos son constantes en código, se guardan en descripción) ─
  const rolPorNombre = new Map<string, string>();
  for (const r of ROLES) {
    const id = randomUUID();
    await prisma.Roles.create({
      data: {
        rol_id: id,
        nombre: r.nombre,
        descripcion: `${r.descripcion} Permisos: ${r.permisos.join(', ') || 'ninguno'}.`,
        fecha_registro: HOY,
      },
    });
    rolPorNombre.set(r.nombre, id);
  }
  console.log(`🔐  ${ROLES.length} roles.`);

  // ── Usuarios (varios roles por usuario vía M:N) ───────────
  // El primer usuario se usa como registro de auditoría del resto.
  const adminCorreo = USUARIOS[0].correo;
  const usuarioPorCorreo = new Map<string, string>();
  let asignacionesUnidad = 0;
  for (const u of USUARIOS) {
    const id = randomUUID();
    await prisma.Usuarios.create({
      data: {
        usuario_id: id,
        primer_nombre: u.primerNombre,
        segundo_nombre: u.segundoNombre ?? null,
        primer_apellido: u.primerApellido,
        segundo_apellido: u.segundoApellido ?? null,
        correo: u.correo,
        activo: u.activo,
        fecha_registro: HOY,
        usuario_registra: null,
        Roles: {
          connect: u.roles.map((nombre) => ({ rol_id: rolPorNombre.get(nombre)! })),
        },
      },
    });
    usuarioPorCorreo.set(u.correo, id);

    for (const nombreUnidad of u.unidades) {
      await prisma.Usuario_unidad.create({
        data: {
          usuario_unidad_id: randomUUID(),
          usuario_id: id,
          unidad_id: unidadPorNombre.get(nombreUnidad) ?? null,
          fecha_asignacion: HOY,
          activo: true,
        },
      });
      asignacionesUnidad++;
    }
  }
  const adminUsuarioId = usuarioPorCorreo.get(adminCorreo)!;
  console.log(`👥  ${USUARIOS.length} usuarios, ${asignacionesUnidad} asignaciones a unidades.`);

  // ── Catálogo de gasto ─────────────────────────────────────
  const objetoGastoPorCodigo = new Map<string, number>();
  for (const g of GRUPOS) {
    const grupo = await prisma.Grupo_gasto.create({
      data: { codigo: g.codigo, nombre: g.nombre, fecha_registro: HOY },
    });
    for (const sg of g.subgrupos) {
      const subgrupo = await prisma.Subgrupo_gasto.create({
        data: { grupo_id: grupo.grupo_id, codigo: sg.codigo, nombre: sg.nombre, fecha_registro: HOY },
      });
      for (const oe of sg.objetosEspecificos) {
        const especifico = await prisma.objeto_especifico.create({
          data: { subgrupo_id: subgrupo.subgrupo_id, codigo: oe.codigo, nombre: oe.nombre, fecha_registro: HOY },
        });
        for (const og of oe.objetosGasto) {
          const gasto = await prisma.objeto_gasto.create({
            data: { objeto_especifico_id: especifico.objeto_especifico_id, codigo: og.codigo, nombre: og.nombre, fecha_registro: HOY },
          });
          objetoGastoPorCodigo.set(og.codigo, gasto.objeto_gasto_id);
        }
      }
    }
  }
  console.log(`📚  Catálogo de gasto cargado (${objetoGastoPorCodigo.size} objetos de gasto).`);

  // ── Estados del PACC ──────────────────────────────────────
  const estadoPorNombre = new Map<string, number>();
  for (const descripcion of ['Planificado', 'Reformulado', 'Licitación en proceso', 'Comprado', 'Entregado']) {
    const estado = await prisma.estado_pacc_id.create({ data: { descripcion } });
    estadoPorNombre.set(descripcion, estado.estado_pacc_id);
  }

  // ── Versiones (cadena con versión base y activa) ──────────
  const versionIds: string[] = [];
  for (const [i, v] of VERSIONES.entries()) {
    const id = randomUUID();
    await prisma.Version.create({
      data: {
        version_id: id,
        nombre: v.nombre,
        tipo: v.tipo,
        descripcion: v.descripcion,
        version_activa: v.versionActiva,
        anio: v.anio,
        fecha_registro: HOY,
        usuario_registra: adminUsuarioId,
        version_base_id: i > 0 ? versionIds[i - 1] : null,
      },
    });
    versionIds.push(id);
  }
  const versionActiva = versionIds[versionIds.length - 1];
  console.log(`🗂️   ${VERSIONES.length} versiones del PACC.`);

  // ── PACC ──────────────────────────────────────────────────
  const paccPorCorrelativo = new Map<string, string>();
  for (const p of PACC_ITEMS) {
    const id = randomUUID();
    const precioTotal = Math.round(p.cantidad * p.precioUnitario * 100) / 100;
    await prisma.Pacc.create({
      data: {
        pacc_id: id,
        unidad_id: unidadPorNombre.get(p.unidad) ?? null,
        objeto_gasto_id: objetoGastoPorCodigo.get(p.objetoGasto) ?? null,
        version_id: versionActiva,
        correlativo_poa: p.correlativoPoa,
        descripcion: p.descripcion,
        cantidad: p.cantidad,
        unidad_medida: p.unidadMedida,
        precio_unitario: p.precioUnitario,
        precio_total: precioTotal,
        periodo: p.periodo,
        estado_id: estadoPorNombre.get(p.estado) ?? null,
        numero_compra: p.numeroCompra ? Number(p.numeroCompra) : null,
        url_imagen: p.urlImagen ?? null,
        fecha_registro: HOY,
      },
    });
    paccPorCorrelativo.set(p.correlativoPoa, id);
  }
  console.log(`📋  ${PACC_ITEMS.length} ítems de PACC.`);

  // ── Transacciones y movimientos de presupuesto ────────────
  let totalMovimientos = 0;
  for (const m of MOVIMIENTOS) {
    const transaccionId = randomUUID();
    await prisma.Transaccion.create({
      data: {
        transaccion_id: transaccionId,
        version_base_id: versionActiva,
        justificacion: m.justificacion,
        fecha_registro: HOY,
        usuario_registra: adminUsuarioId,
      },
    });

    // Traslado: salida del objeto de origen y entrada al destino.
    await prisma.movimiento_presupuesto.create({
      data: {
        movimiento_id: randomUUID(),
        transaccion_id: transaccionId,
        pacc_id: paccPorCorrelativo.get(m.origenCorrelativo) ?? null,
        es_entrada: false,
        monto: m.monto,
        fecha_registro: HOY,
      },
    });
    await prisma.movimiento_presupuesto.create({
      data: {
        movimiento_id: randomUUID(),
        transaccion_id: transaccionId,
        pacc_id: paccPorCorrelativo.get(m.destinoCorrelativo) ?? null,
        es_entrada: true,
        monto: m.monto,
        fecha_registro: HOY,
      },
    });
    totalMovimientos += 2;
  }
  console.log(`💸  ${MOVIMIENTOS.length} transacciones, ${totalMovimientos} movimientos.`);
}

async function verificar(): Promise<void> {
  const [usuarios, roles, pivote, unidades, pacc, movimientos] = await Promise.all([
    prisma.Usuarios.count(),
    prisma.Roles.count(),
    prisma.$queryRawUnsafe<{ n: number }[]>('SELECT COUNT(*) AS n FROM [_Usuarios_rol_idToRoles]'),
    prisma.Unidad_administrativa.count(),
    prisma.Pacc.count(),
    prisma.movimiento_presupuesto.count(),
  ]);
  console.log('\n✅  Seed completado:');
  console.log(`    Usuarios: ${usuarios} | Roles: ${roles} | Filas usuario-rol: ${pivote[0]?.n ?? 0}`);
  console.log(`    Unidades: ${unidades} | PACC: ${pacc} | Movimientos: ${movimientos}`);
}

async function main(): Promise<void> {
  await limpiar();
  await sembrar();
  await verificar();
}

main()
  .catch((e) => {
    console.error('❌  Error en el seed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
