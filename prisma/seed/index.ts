/**
 * Seed completo tipo demo (ejecución única).
 *
 * Uso:  npm run db:seed
 *
 * Limpia todas las tablas del dominio en orden inverso a las FKs y vuelve a
 * sembrar: estructura, unidades, roles (los 3 del login), usuarios (con varios
 * roles), catálogo de gasto (grupo > subgrupo > objeto específico > objeto de
 * gasto), versiones, PACC y movimientos/traslados de presupuesto.
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaMssql } from '@prisma/adapter-mssql';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  ESTADOS_PACC,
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

/** Lee una referencia del seed y falla con un mensaje claro si no existe. */
function requerido<T>(mapa: Map<string, T>, clave: string, contexto: string): T {
  const valor = mapa.get(clave);
  if (valor === undefined) {
    throw new Error(`${contexto} desconocido en el seed: "${clave}"`);
  }
  return valor;
}

/** Borra todas las tablas del dominio (single-use seed). */
async function limpiar(): Promise<void> {
  // Hijos primero para respetar las FK (incluidas las de auditoría a Usuarios).
  await prisma.movimiento_presupuesto.deleteMany();
  await prisma.transaccion.deleteMany();
  await prisma.pacc.deleteMany();
  await prisma.version.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.objeto_gasto.deleteMany();
  await prisma.objeto_especifico.deleteMany();
  await prisma.subgrupo_gasto.deleteMany();
  await prisma.grupo_gasto.deleteMany();
  await prisma.estado_pacc_id.deleteMany();
  await prisma.usuario_unidad.deleteMany();
  // Pivote M:N de roles (no tiene modelo en Prisma).
  await prisma.$executeRawUnsafe('DELETE FROM [_Usuarios_rol_idToRoles]');
  await prisma.roles.deleteMany();
  await prisma.unidad_administrativa.deleteMany();
  await prisma.estructura.deleteMany();
  await prisma.usuarios.deleteMany();
  console.log('🧹  Tablas limpiadas.');
}

async function sembrar(): Promise<void> {
  // ── Roles ─────────────────────────────────────────────────
  // Los permisos son constantes en código y se guardan en la descripción.
  const rolPorNombre = new Map<string, string>();
  for (const r of ROLES) {
    const id = randomUUID();
    await prisma.roles.create({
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
  // El primer Super Administrador se usa como registro de auditoría del resto.
  const usuarioPorCorreo = new Map<string, string>();
  let adminUsuarioId: string | undefined;
  for (const u of USUARIOS) {
    const id = randomUUID();
    const roles = u.roles.map((nombre) => requerido(rolPorNombre, nombre, 'Rol'));
    await prisma.usuarios.create({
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
          connect: roles.map((rol_id) => ({ rol_id })),
        },
      },
    });
    usuarioPorCorreo.set(u.correo, id);
    if (!adminUsuarioId && u.roles.includes('Super Administrador')) {
      adminUsuarioId = id;
    }
  }
  if (!adminUsuarioId) {
    throw new Error('El seed requiere al menos un usuario con rol "Super Administrador".');
  }
  await prisma.roles.updateMany({ data: { usuario_registra: adminUsuarioId } });
  console.log(`👥  ${USUARIOS.length} usuarios.`);

  // ── Estructuras ───────────────────────────────────────────
  const estructuraPorCodigo = new Map<string, string>();
  for (const e of ESTRUCTURAS) {
    const id = randomUUID();
    await prisma.estructura.create({
      data: {
        estructura_id: id,
        codigo: e.codigo,
        descripcion: e.descripcion,
        activo: true,
        usuario_registra: adminUsuarioId,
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
    await prisma.unidad_administrativa.create({
      data: {
        unidad_id: id,
        nombre: u.nombre,
        descripcion: u.descripcion,
        techo_presupuesto: u.techo,
        fecha_pacc: fecha(u.fechaPacc),
        activo: u.activo,
        estructura_id: requerido(estructuraPorCodigo, u.estructuraCodigo, 'Estructura'),
      },
    });
    unidadPorNombre.set(u.nombre, id);
  }
  console.log(`🏢  ${UNIDADES.length} unidades administrativas.`);

  // ── Asignaciones usuario <-> unidad ───────────────────────
  let asignacionesUnidad = 0;
  for (const u of USUARIOS) {
    const usuarioId = requerido(usuarioPorCorreo, u.correo, 'Usuario');
    for (const nombreUnidad of u.unidades) {
      await prisma.usuario_unidad.create({
        data: {
          usuario_unidad_id: randomUUID(),
          usuario_id: usuarioId,
          unidad_id: requerido(unidadPorNombre, nombreUnidad, 'Unidad administrativa'),
          fecha_asignacion: HOY,
          activo: true,
        },
      });
      asignacionesUnidad++;
    }
  }
  console.log(`🔗  ${asignacionesUnidad} asignaciones usuario-unidad.`);

  // ── Catálogo de gasto ─────────────────────────────────────
  const objetoGastoPorCodigo = new Map<string, number>();
  for (const g of GRUPOS) {
    const grupo = await prisma.grupo_gasto.create({
      data: {
        codigo: g.codigo,
        nombre: g.nombre,
        usuario_registra: adminUsuarioId,
        fecha_registro: HOY,
      },
    });
    for (const sg of g.subgrupos) {
      const subgrupo = await prisma.subgrupo_gasto.create({
        data: {
          grupo_id: grupo.grupo_id,
          codigo: sg.codigo,
          nombre: sg.nombre,
          usuario_registra: adminUsuarioId,
          fecha_registro: HOY,
        },
      });
      for (const oe of sg.objetosEspecificos) {
        const especifico = await prisma.objeto_especifico.create({
          data: {
            subgrupo_id: subgrupo.subgrupo_id,
            codigo: oe.codigo,
            nombre: oe.nombre,
            usuario_registra: adminUsuarioId,
            fecha_registro: HOY,
          },
        });
        for (const og of oe.objetosGasto) {
          const gasto = await prisma.objeto_gasto.create({
            data: {
              objeto_especifico_id: especifico.objeto_especifico_id,
              codigo: og.codigo,
              nombre: og.nombre,
              usuario_registra: adminUsuarioId,
              fecha_registro: HOY,
            },
          });
          objetoGastoPorCodigo.set(og.codigo, gasto.objeto_gasto_id);
        }
      }
    }
  }
  console.log(`📚  Catálogo de gasto cargado (${objetoGastoPorCodigo.size} objetos de gasto).`);

  // ── Productos del catálogo (precios recomendados) ─────────
  const productoPorClave = new Map<string, number>();
  for (const p of PACC_ITEMS) {
    const clave = `${p.objetoGasto}|${p.descripcion}`;
    if (productoPorClave.has(clave)) continue;
    const producto = await prisma.producto.create({
      data: {
        objeto_gasto_id: requerido(
          objetoGastoPorCodigo,
          p.objetoGasto,
          'Objeto de gasto del producto',
        ),
        nombre: p.descripcion,
        precio_unitario: p.precioUnitario,
        usuario_registra: adminUsuarioId,
        fecha_registro: HOY,
      },
    });
    productoPorClave.set(clave, producto.producto_id);
  }
  console.log(`🛒  ${productoPorClave.size} productos del catálogo.`);

  // ── Estados del PACC ──────────────────────────────────────
  const estadoPorNombre = new Map<string, number>();
  for (const descripcion of ESTADOS_PACC) {
    const estado = await prisma.estado_pacc_id.create({ data: { descripcion } });
    estadoPorNombre.set(descripcion, estado.estado_pacc_id);
  }

  // ── Versiones (cadena con versión base y activa) ──────────
  const versionIds: string[] = [];
  for (const [i, v] of VERSIONES.entries()) {
    const id = randomUUID();
    let versionBaseId: string | null = null;
    if (i > 0) {
      const baseNumero = v.versionBaseNumero ?? i;
      if (!Number.isInteger(baseNumero) || baseNumero < 1 || baseNumero > i) {
        throw new Error(`Versión "${v.nombre}": versionBaseNumero inválido (${baseNumero}).`);
      }
      versionBaseId = versionIds[baseNumero - 1];
    }
    await prisma.version.create({
      data: {
        version_id: id,
        nombre: v.nombre,
        tipo: v.tipo,
        descripcion: v.descripcion,
        version_activa: v.versionActiva,
        anio: v.anio,
        fecha_registro: fecha(v.fecha),
        usuario_registra: adminUsuarioId,
        version_base_id: versionBaseId,
      },
    });
    versionIds.push(id);
  }
  const versionesActivas = VERSIONES.filter((v) => v.versionActiva);
  if (versionesActivas.length !== 1) {
    throw new Error(`Debe haber exactamente una versión activa (hay ${versionesActivas.length}).`);
  }
  const versionActiva = versionIds[VERSIONES.findIndex((v) => v.versionActiva)];
  console.log(`🗂️   ${VERSIONES.length} versiones del PACC.`);

  // ── PACC ──────────────────────────────────────────────────
  // Cada versión tiene su propio contenido (como ocurre al copiar una versión).
  const paccPorCorrelativo = new Map<string, string>();
  const unidadPaccPorCorrelativo = new Map<string, string>();
  let totalPacc = 0;
  for (const versionId of versionIds) {
    const esVersionActiva = versionId === versionActiva;
    for (const p of PACC_ITEMS) {
      const id = randomUUID();
      const precioTotal = Math.round(p.cantidad * p.precioUnitario * 100) / 100;
      await prisma.pacc.create({
        data: {
          pacc_id: id,
          producto_id:
            productoPorClave.get(`${p.objetoGasto}|${p.descripcion}`) ?? null,
          unidad_id: requerido(unidadPorNombre, p.unidad, 'Unidad administrativa'),
          objeto_gasto_id: requerido(
            objetoGastoPorCodigo,
            p.objetoGasto,
            `Objeto de gasto de ${p.correlativoPoa}`,
          ),
          version_id: versionId,
          correlativo_poa: p.correlativoPoa,
          descripcion: p.descripcion,
          cantidad: p.cantidad,
          unidad_medida: p.unidadMedida,
          precio_unitario: p.precioUnitario,
          precio_total: precioTotal,
          periodo: p.periodo,
          estado_id: requerido(estadoPorNombre, p.estado, `Estado del PACC ${p.correlativoPoa}`),
          numero_compra: p.numeroCompra ?? null,
          url_imagen: p.urlImagen ?? null,
          usuario_registra: adminUsuarioId,
          fecha_registro: HOY,
        },
      });
      totalPacc++;
      if (esVersionActiva) {
        paccPorCorrelativo.set(p.correlativoPoa, id);
        unidadPaccPorCorrelativo.set(p.correlativoPoa, p.unidad);
      }
    }
  }
  console.log(`📋  ${totalPacc} ítems de PACC (${versionIds.length} versiones).`);

  // ── Transacciones y movimientos de presupuesto ────────────
  let totalMovimientos = 0;
  for (const m of MOVIMIENTOS) {
    for (const correlativo of [m.origenCorrelativo, m.destinoCorrelativo]) {
      const unidad = requerido(
        unidadPaccPorCorrelativo,
        correlativo,
        `PACC del movimiento de ${m.unidad}`,
      );
      if (unidad !== m.unidad) {
        throw new Error(
          `Movimiento de "${m.unidad}" referencia ${correlativo}, que pertenece a "${unidad}".`,
        );
      }
    }

    const transaccionId = randomUUID();
    await prisma.transaccion.create({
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
        pacc_id: requerido(paccPorCorrelativo, m.origenCorrelativo, 'PACC origen'),
        es_entrada: false,
        monto: m.monto,
        usuario_registra: adminUsuarioId,
        fecha_registro: HOY,
      },
    });
    await prisma.movimiento_presupuesto.create({
      data: {
        movimiento_id: randomUUID(),
        transaccion_id: transaccionId,
        pacc_id: requerido(paccPorCorrelativo, m.destinoCorrelativo, 'PACC destino'),
        es_entrada: true,
        monto: m.monto,
        usuario_registra: adminUsuarioId,
        fecha_registro: HOY,
      },
    });
    totalMovimientos += 2;
  }
  console.log(`💸  ${MOVIMIENTOS.length} transacciones, ${totalMovimientos} movimientos.`);
}

async function verificar(): Promise<void> {
  const [
    usuarios,
    roles,
    pivote,
    estructuras,
    unidades,
    versiones,
    pacc,
    transacciones,
    movimientos,
  ] = await Promise.all([
    prisma.usuarios.count(),
    prisma.roles.count(),
    prisma.$queryRawUnsafe<{ n: number }[]>('SELECT COUNT(*) AS n FROM [_Usuarios_rol_idToRoles]'),
    prisma.estructura.count(),
    prisma.unidad_administrativa.count(),
    prisma.version.count(),
    prisma.pacc.count(),
    prisma.transaccion.count(),
    prisma.movimiento_presupuesto.count(),
  ]);
  console.log('\n✅  Seed completado:');
  console.log(
    `    Usuarios: ${usuarios} | Roles: ${roles} | Filas usuario-rol: ${pivote[0]?.n ?? 0}`,
  );
  console.log(`    Estructuras: ${estructuras} | Unidades: ${unidades} | Versiones: ${versiones}`);
  console.log(`    PACC: ${pacc} | Transacciones: ${transacciones} | Movimientos: ${movimientos}`);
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
