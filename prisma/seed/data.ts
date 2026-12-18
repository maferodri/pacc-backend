import type { Permiso } from './permisos';

/** Un rol del sistema junto con los permisos (en código) que otorga. */
export type RolSeed = {
  nombre: string;
  descripcion: string;
  permisos: Permiso[];
};

/**
 * Catálogo de roles. Debe coincidir con el login del frontend:
 * `Frontend/src/shared/models/roles.ts` (ROLES y ROLE_DESCRIPTIONS).
 */
export const ROLES: RolSeed[] = [
  {
    nombre: 'Super Administrador',
    descripcion: 'Gestiona usuarios, roles, estructuras y unidades administrativas.',
    permisos: ['Manejar Usuarios'],
  },
  {
    nombre: 'Administrador',
    descripcion: 'Administra el PACC consolidado, presupuestos, techos y fechas.',
    permisos: ['Editar Consolidados', 'Modificar Techos Presupuestarios', 'Reasignar Presupuestos', 'Extender Fechas Límite'],
  },
  {
    nombre: 'Jefe de Unidad',
    descripcion: 'Crea y actualiza el PACC de su unidad administrativa.',
    permisos: ['Crear PACC'],
  },
];

/**
 * Estructuras organizacionales.
 * `codigo` es obligatorio por requisito de negocio.
 */
export const ESTRUCTURAS = [
  { codigo: 'EST-FING', descripcion: 'Facultad de Ingeniería' },
  { codigo: 'EST-FCIEN', descripcion: 'Facultad de Ciencias' },
];

export type UnidadSeed = {
  nombre: string;
  descripcion: string;
  techo: number;
  fechaPacc: string; // YYYY-MM-DD
  activo: boolean;
  estructuraCodigo: string;
};

/** Unidades administrativas con techo y fecha límite del PACC. */
export const UNIDADES: UnidadSeed[] = [
  { nombre: 'Decanato', descripcion: 'Autoridad máxima de la facultad.', techo: 350000, fechaPacc: '2026-03-31', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Secretaría Académica', descripcion: 'Gestión académica y coordinación de procesos de docencia.', techo: 210000, fechaPacc: '2026-03-15', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Maestrías', descripcion: 'Programas de posgrado de la facultad.', techo: 180000, fechaPacc: '2026-04-30', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ingeniería en Sistemas', descripcion: 'Departamento de Ingeniería en Sistemas Computacionales.', techo: 450000, fechaPacc: '2026-03-31', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ingeniería Industrial', descripcion: 'Departamento de Ingeniería Industrial.', techo: 300000, fechaPacc: '2026-03-31', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ingeniería Civil', descripcion: 'Departamento de Ingeniería Civil.', techo: 280000, fechaPacc: '2026-03-31', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ingeniería Eléctrica', descripcion: 'Departamento de Ingeniería Eléctrica.', techo: 190000, fechaPacc: '2026-03-31', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ingeniería Mecánica', descripcion: 'Departamento de Ingeniería Mecánica.', techo: 260000, fechaPacc: '2026-03-31', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ingeniería Química', descripcion: 'Departamento de Ingeniería Química.', techo: 200000, fechaPacc: '2026-04-30', activo: true, estructuraCodigo: 'EST-FING' },
  { nombre: 'Ciencias Básicas', descripcion: 'Departamento de Ciencias Básicas.', techo: 150000, fechaPacc: '2026-04-30', activo: true, estructuraCodigo: 'EST-FCIEN' },
];

export type UsuarioSeed = {
  primerNombre: string;
  segundoNombre?: string;
  primerApellido: string;
  segundoApellido?: string;
  correo: string;
  activo: boolean;
  roles: string[]; // nombres de ROLES (puede tener varios)
  unidades: string[]; // nombres de UNIDADES
};

/**
 * Usuarios demo. Cada rol del login (Super Administrador, Administrador y
 * Jefe de Unidad) tiene al menos dos usuarios; varios tienen más de un rol.
 */
export const USUARIOS: UsuarioSeed[] = [
  // Super Administrador
  { primerNombre: 'Sofía', segundoNombre: 'Elena', primerApellido: 'Ramírez', correo: 'sofia.ramirez@unah.edu.hn', activo: true, roles: ['Super Administrador', 'Administrador'], unidades: [] },
  { primerNombre: 'Daniel', segundoNombre: 'Eduardo', primerApellido: 'Ochoa', correo: 'daniel.ochoa@unah.edu.hn', activo: true, roles: ['Super Administrador'], unidades: [] },
  // Administrador
  { primerNombre: 'Roberto', segundoNombre: 'Enrique', primerApellido: 'Cáceres', correo: 'roberto.caceres@unah.edu.hn', activo: true, roles: ['Administrador'], unidades: ['Decanato'] },
  { primerNombre: 'Patricia', segundoNombre: 'Isabel', primerApellido: 'Bonilla', correo: 'patricia.bonilla@unah.edu.hn', activo: true, roles: ['Administrador'], unidades: ['Decanato'] },
  { primerNombre: 'Ana', segundoNombre: 'Lucía', primerApellido: 'Martínez', correo: 'ana.martinez@unah.edu.hn', activo: true, roles: ['Administrador'], unidades: ['Decanato'] },
  { primerNombre: 'Jorge', primerApellido: 'Martínez', correo: 'jorge.martinez@unah.edu.hn', activo: true, roles: ['Administrador'], unidades: ['Secretaría Académica'] },
  // Jefe de Unidad
  { primerNombre: 'María', segundoNombre: 'Fernanda', primerApellido: 'López', segundoApellido: 'Hernández', correo: 'maria.lopez@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Ingeniería en Sistemas'] },
  { primerNombre: 'José', segundoNombre: 'Antonio', primerApellido: 'Rivera', segundoApellido: 'Mejía', correo: 'jose.rivera@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Ingeniería Civil'] },
  { primerNombre: 'Carlos', segundoNombre: 'Roberto', primerApellido: 'Mejía', correo: 'carlos.mejia@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Secretaría Académica'] },
  { primerNombre: 'Ricardo', segundoNombre: 'Andrés', primerApellido: 'Zelaya', correo: 'ricardo.zelaya@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Secretaría Académica', 'Maestrías'] },
  { primerNombre: 'Karla', segundoNombre: 'Sofía', primerApellido: 'Aguilar', correo: 'karla.aguilar@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Maestrías'] },
  { primerNombre: 'Luis', segundoNombre: 'Fernando', primerApellido: 'Pineda', correo: 'luis.pineda@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Maestrías'] },
  { primerNombre: 'Gabriela', segundoNombre: 'Alejandra', primerApellido: 'Cruz', correo: 'gabriela.cruz@unah.edu.hn', activo: true, roles: ['Jefe de Unidad'], unidades: ['Secretaría Académica'] },
  { primerNombre: 'Elena', segundoNombre: 'Beatriz', primerApellido: 'Suazo', correo: 'elena.suazo@unah.edu.hn', activo: false, roles: ['Jefe de Unidad'], unidades: ['Ingeniería Eléctrica'] },
];

/** Grupos, subgrupos, objetos específicos y objetos de gasto (catálogo). */
export type GrupoSeed = {
  codigo: string;
  nombre: string;
  subgrupos: {
    codigo: string;
    nombre: string;
    objetosEspecificos: { codigo: string; nombre: string; objetosGasto: { codigo: string; nombre: string }[] }[];
  }[];
};

export const GRUPOS: GrupoSeed[] = [
  {
    codigo: '2',
    nombre: 'Servicios no personales',
    subgrupos: [
      {
        codigo: '26',
        nombre: 'Servicios de mantenimiento y reparación',
        objetosEspecificos: [
          {
            codigo: '261',
            nombre: 'Mantenimiento y reparación',
            objetosGasto: [
              { codigo: '26101', nombre: 'Servicios de mantenimiento' },
              { codigo: '26102', nombre: 'Servicios básicos' },
            ],
          },
          {
            codigo: '262',
            nombre: 'Servicios básicos',
            objetosGasto: [{ codigo: '26201', nombre: 'Servicios básicos' }],
          },
        ],
      },
    ],
  },
  {
    codigo: '3',
    nombre: 'Materiales y suministros',
    subgrupos: [
      {
        codigo: '23',
        nombre: 'Productos de papel, cartón y otros',
        objetosEspecificos: [
          {
            codigo: '231',
            nombre: 'Papelería y útiles',
            objetosGasto: [{ codigo: '23101', nombre: 'Papelería' }],
          },
          {
            codigo: '232',
            nombre: 'Material de limpieza',
            objetosGasto: [{ codigo: '23201', nombre: 'Material de limpieza' }],
          },
        ],
      },
      {
        codigo: '25',
        nombre: 'Productos químicos y combustibles',
        objetosEspecificos: [
          {
            codigo: '251',
            nombre: 'Combustibles y lubricantes',
            objetosGasto: [{ codigo: '25101', nombre: 'Combustibles' }],
          },
          {
            codigo: '252',
            nombre: 'Productos químicos',
            objetosGasto: [{ codigo: '25201', nombre: 'Productos químicos' }],
          },
        ],
      },
    ],
  },
  {
    codigo: '4',
    nombre: 'Bienes de uso',
    subgrupos: [
      {
        codigo: '24',
        nombre: 'Maquinaria y equipo',
        objetosEspecificos: [
          {
            codigo: '241',
            nombre: 'Equipo de cómputo',
            objetosGasto: [{ codigo: '24101', nombre: 'Equipo de cómputo' }],
          },
          {
            codigo: '242',
            nombre: 'Mobiliario',
            objetosGasto: [{ codigo: '24201', nombre: 'Mobiliario' }],
          },
        ],
      },
    ],
  },
];

/** Estados oficiales del flujo del PACC. */
export const ESTADOS_PACC = ['Planificado', 'Reformulado', 'Licitación en proceso', 'Comprado', 'Entregado', 'Cancelado'];

/** Periodo: 1, 2 o 3 (trimestres del año). */
export type PaccSeed = {
  unidad: string;
  correlativoPoa: string;
  objetoGasto: string; // código
  descripcion: string;
  cantidad: number;
  unidadMedida: string;
  precioUnitario: number;
  periodo: 1 | 2 | 3;
  estado: string;
  numeroCompra?: number;
  urlImagen?: string;
};

export const PACC_ITEMS: PaccSeed[] = [
  { unidad: 'Ingeniería en Sistemas', correlativoPoa: 'POA-2026-ISC-01', objetoGasto: '23101', descripcion: 'Resma de papel bond tamaño carta 80g', cantidad: 40, unidadMedida: 'Resma', precioUnitario: 185.5, periodo: 1, estado: 'Planificado', urlImagen: 'https://picsum.photos/seed/pacc-001/900/600' },
  { unidad: 'Ingeniería en Sistemas', correlativoPoa: 'POA-2026-ISC-04', objetoGasto: '24101', descripcion: 'Laptop 14" Core i7 16GB RAM 512GB SSD', cantidad: 3, unidadMedida: 'Unidad', precioUnitario: 28500, periodo: 1, estado: 'Licitación en proceso', urlImagen: 'https://picsum.photos/seed/pacc-002/900/600' },
  { unidad: 'Ingeniería en Sistemas', correlativoPoa: 'POA-2026-ISC-09', objetoGasto: '26101', descripcion: 'Renovación de licencias de antivirus (100 equipos)', cantidad: 100, unidadMedida: 'Licencia', precioUnitario: 420, periodo: 1, estado: 'Reformulado', urlImagen: 'https://picsum.photos/seed/pacc-003/900/600' },
  { unidad: 'Ingeniería en Sistemas', correlativoPoa: 'POA-2026-ISC-12', objetoGasto: '24101', descripcion: 'Switch de 48 puertos administrable', cantidad: 2, unidadMedida: 'Unidad', precioUnitario: 12300, periodo: 2, estado: 'Comprado', numeroCompra: 200, urlImagen: 'https://picsum.photos/seed/pacc-004/900/600' },
  { unidad: 'Ingeniería en Sistemas', correlativoPoa: 'POA-2026-ISC-18', objetoGasto: '24101', descripcion: 'Monitor 27" QHD para laboratorio', cantidad: 10, unidadMedida: 'Unidad', precioUnitario: 6750, periodo: 3, estado: 'Entregado', numeroCompra: 201, urlImagen: 'https://picsum.photos/seed/pacc-005/900/600' },
  { unidad: 'Ingeniería Industrial', correlativoPoa: 'POA-2026-II-07', objetoGasto: '24201', descripcion: 'Silla ergonómica con soporte lumbar', cantidad: 25, unidadMedida: 'Unidad', precioUnitario: 3200, periodo: 1, estado: 'Comprado', numeroCompra: 202, urlImagen: 'https://picsum.photos/seed/pacc-006/900/600' },
  { unidad: 'Ingeniería Industrial', correlativoPoa: 'POA-2026-II-03', objetoGasto: '24101', descripcion: 'Impresora láser industrial monocromática', cantidad: 4, unidadMedida: 'Unidad', precioUnitario: 9850, periodo: 2, estado: 'Planificado' },
  { unidad: 'Ingeniería Industrial', correlativoPoa: 'POA-2026-II-11', objetoGasto: '23101', descripcion: 'Caja de lapiceros tinta negra (50 unidades)', cantidad: 20, unidadMedida: 'Caja', precioUnitario: 275, periodo: 2, estado: 'Entregado', numeroCompra: 203 },
  { unidad: 'Ingeniería Industrial', correlativoPoa: 'POA-2026-II-15', objetoGasto: '24201', descripcion: 'Escritorio gerencial 1.60 m con cajonera', cantidad: 6, unidadMedida: 'Unidad', precioUnitario: 7400, periodo: 3, estado: 'Reformulado', urlImagen: 'https://picsum.photos/seed/pacc-009/900/600' },
  { unidad: 'Ingeniería Civil', correlativoPoa: 'POA-2026-IC-03', objetoGasto: '26101', descripcion: 'Mantenimiento de equipo topográfico', cantidad: 1, unidadMedida: 'Servicio', precioUnitario: 18500, periodo: 1, estado: 'Entregado', numeroCompra: 204, urlImagen: 'https://picsum.photos/seed/pacc-010/900/600' },
  { unidad: 'Ingeniería Civil', correlativoPoa: 'POA-2026-IC-06', objetoGasto: '26101', descripcion: 'Cilindros de concreto para ensayo 6x12"', cantidad: 60, unidadMedida: 'Unidad', precioUnitario: 850, periodo: 2, estado: 'Licitación en proceso', urlImagen: 'https://picsum.photos/seed/pacc-011/900/600' },
  { unidad: 'Ingeniería Civil', correlativoPoa: 'POA-2026-IC-10', objetoGasto: '24101', descripcion: 'Estación de trabajo para diseño estructural', cantidad: 2, unidadMedida: 'Unidad', precioUnitario: 34900, periodo: 2, estado: 'Planificado' },
  { unidad: 'Ingeniería Civil', correlativoPoa: 'POA-2026-IC-14', objetoGasto: '25101', descripcion: 'Diésel para generador de laboratorio (galones)', cantidad: 400, unidadMedida: 'Galón', precioUnitario: 145.5, periodo: 3, estado: 'Comprado', numeroCompra: 205, urlImagen: 'https://picsum.photos/seed/pacc-013/900/600' },
  { unidad: 'Ingeniería Eléctrica', correlativoPoa: 'POA-2026-IE-05', objetoGasto: '24101', descripcion: 'Osciloscopio digital 100 MHz', cantidad: 2, unidadMedida: 'Unidad', precioUnitario: 42000, periodo: 1, estado: 'Planificado' },
  { unidad: 'Ingeniería Eléctrica', correlativoPoa: 'POA-2026-IE-08', objetoGasto: '24101', descripcion: 'Banco de resistencias de potencia', cantidad: 8, unidadMedida: 'Unidad', precioUnitario: 3450, periodo: 2, estado: 'Reformulado', urlImagen: 'https://picsum.photos/seed/pacc-015/900/600' },
  { unidad: 'Ingeniería Eléctrica', correlativoPoa: 'POA-2026-IE-09', objetoGasto: '26101', descripcion: 'Calibración de multímetros de precisión', cantidad: 12, unidadMedida: 'Servicio', precioUnitario: 1900, periodo: 2, estado: 'Entregado', numeroCompra: 206, urlImagen: 'https://picsum.photos/seed/pacc-016/900/600' },
  { unidad: 'Ingeniería Eléctrica', correlativoPoa: 'POA-2026-IE-13', objetoGasto: '24201', descripcion: 'Estantería metálica para laboratorio de máquinas', cantidad: 10, unidadMedida: 'Unidad', precioUnitario: 2850, periodo: 3, estado: 'Licitación en proceso', urlImagen: 'https://picsum.photos/seed/pacc-017/900/600' },
  { unidad: 'Ingeniería Mecánica', correlativoPoa: 'POA-2026-IM-02', objetoGasto: '24101', descripcion: 'Lámina de acero A36 4x8 pies (1/4")', cantidad: 30, unidadMedida: 'Lámina', precioUnitario: 3750, periodo: 1, estado: 'Comprado', numeroCompra: 207, urlImagen: 'https://picsum.photos/seed/pacc-018/900/600' },
  { unidad: 'Ingeniería Mecánica', correlativoPoa: 'POA-2026-IM-05', objetoGasto: '26101', descripcion: 'Mantenimiento de torno CNC', cantidad: 1, unidadMedida: 'Servicio', precioUnitario: 47000, periodo: 2, estado: 'Planificado' },
  { unidad: 'Ingeniería Mecánica', correlativoPoa: 'POA-2026-IM-09', objetoGasto: '25101', descripcion: 'Gasolina para motores de práctica (galones)', cantidad: 250, unidadMedida: 'Galón', precioUnitario: 152, periodo: 3, estado: 'Entregado', numeroCompra: 208, urlImagen: 'https://picsum.photos/seed/pacc-020/900/600' },
  { unidad: 'Ingeniería Mecánica', correlativoPoa: 'POA-2026-IM-12', objetoGasto: '23101', descripcion: 'Block de notas de taller (100 hojas)', cantidad: 50, unidadMedida: 'Block', precioUnitario: 95, periodo: 3, estado: 'Reformulado', urlImagen: 'https://picsum.photos/seed/pacc-021/900/600' },
  { unidad: 'Ingeniería Química', correlativoPoa: 'POA-2026-IQ-02', objetoGasto: '25201', descripcion: 'Reactivo ácido sulfúrico 2.5L', cantidad: 12, unidadMedida: 'Frasco', precioUnitario: 1250, periodo: 1, estado: 'Reformulado' },
  { unidad: 'Ingeniería Química', correlativoPoa: 'POA-2026-IQ-04', objetoGasto: '24101', descripcion: 'Balanza analítica 0.1 mg', cantidad: 2, unidadMedida: 'Unidad', precioUnitario: 65400, periodo: 2, estado: 'Licitación en proceso', urlImagen: 'https://picsum.photos/seed/pacc-023/900/600' },
  { unidad: 'Ingeniería Química', correlativoPoa: 'POA-2026-IQ-07', objetoGasto: '24101', descripcion: 'Laptop para estación de cromatografía', cantidad: 1, unidadMedida: 'Unidad', precioUnitario: 26900, periodo: 3, estado: 'Entregado', numeroCompra: 209, urlImagen: 'https://picsum.photos/seed/pacc-024/900/600' },
];

export type VersionSeed = {
  nombre: string;
  tipo: 'ORIGINAL' | 'COPIA' | 'RESTAURACION';
  descripcion: string;
  versionActiva: boolean;
  anio: number;
  /** Fecha de registro de la versión (YYYY-MM-DD). */
  fecha: string;
  /** Número (1-based) de la versión base; por defecto, la anterior. */
  versionBaseNumero?: number;
};

/** Versiones del PACC (cadena lineal: inicial -> reforma -> inclusión -> ajuste). */
export const VERSIONES: VersionSeed[] = [
  { nombre: 'Versión inicial', tipo: 'ORIGINAL', descripcion: 'PACC Consolidado', versionActiva: false, anio: 2026, fecha: '2026-01-15' },
  { nombre: 'Reforma presupuestaria', tipo: 'COPIA', descripcion: 'Ajuste por reducción presupuestaria del segundo trimestre', versionActiva: false, anio: 2026, fecha: '2026-04-02', versionBaseNumero: 1 },
  { nombre: 'Inclusión de nuevos procesos', tipo: 'COPIA', descripcion: 'Se agregan procesos de adquisición de equipo informático', versionActiva: false, anio: 2026, fecha: '2026-06-20', versionBaseNumero: 2 },
  { nombre: 'Ajuste final', tipo: 'COPIA', descripcion: 'Ajuste final del PACC consolidado antes de la ejecución', versionActiva: true, anio: 2026, fecha: '2026-09-08', versionBaseNumero: 3 },
];

/** Movimientos/traslados de presupuesto entre objetos de gasto de la misma unidad. */
export type MovimientoSeed = {
  unidad: string;
  origenCorrelativo: string; // Pacc.correlativo_poa de origen
  destinoCorrelativo: string; // Pacc.correlativo_poa de destino
  monto: number;
  justificacion: string;
};

export const MOVIMIENTOS: MovimientoSeed[] = [
  { unidad: 'Ingeniería en Sistemas', origenCorrelativo: 'POA-2026-ISC-01', destinoCorrelativo: 'POA-2026-ISC-04', monto: 2500, justificacion: 'Reasignación por prioridad de compra del departamento.' },
  { unidad: 'Ingeniería en Sistemas', origenCorrelativo: 'POA-2026-ISC-09', destinoCorrelativo: 'POA-2026-ISC-12', monto: 4250.5, justificacion: 'Ajuste por saldo no ejecutado en el periodo.' },
  { unidad: 'Ingeniería Industrial', origenCorrelativo: 'POA-2026-II-07', destinoCorrelativo: 'POA-2026-II-03', monto: 6000, justificacion: 'Traslado para cubrir mantenimiento no planificado.' },
  { unidad: 'Ingeniería Industrial', origenCorrelativo: 'POA-2026-II-11', destinoCorrelativo: 'POA-2026-II-15', monto: 7750.5, justificacion: 'Redistribución por reformulación del PAC.' },
  { unidad: 'Ingeniería Civil', origenCorrelativo: 'POA-2026-IC-03', destinoCorrelativo: 'POA-2026-IC-06', monto: 9500, justificacion: 'Corrección de imputación presupuestaria.' },
  { unidad: 'Ingeniería Civil', origenCorrelativo: 'POA-2026-IC-10', destinoCorrelativo: 'POA-2026-IC-14', monto: 11250.5, justificacion: 'Ajuste por saldo no ejecutado en el periodo.' },
  { unidad: 'Ingeniería Eléctrica', origenCorrelativo: 'POA-2026-IE-05', destinoCorrelativo: 'POA-2026-IE-08', monto: 13000, justificacion: 'Reasignación por prioridad de compra del departamento.' },
  { unidad: 'Ingeniería Eléctrica', origenCorrelativo: 'POA-2026-IE-09', destinoCorrelativo: 'POA-2026-IE-13', monto: 14750.5, justificacion: 'Traslado para cubrir mantenimiento no planificado.' },
  { unidad: 'Ingeniería Mecánica', origenCorrelativo: 'POA-2026-IM-02', destinoCorrelativo: 'POA-2026-IM-05', monto: 16500, justificacion: 'Redistribución por reformulación del PAC.' },
  { unidad: 'Ingeniería Mecánica', origenCorrelativo: 'POA-2026-IM-09', destinoCorrelativo: 'POA-2026-IM-12', monto: 18250.5, justificacion: 'Corrección de imputación presupuestaria.' },
];

