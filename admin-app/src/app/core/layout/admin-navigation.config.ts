import { AdminRoleName } from '../api/admin-api.models';

export type AdminNavItem = {
  label: string;
  href: string;
  roles: AdminRoleName[];
  icon: string;
  description: string;
  keywords: string[];
};

export type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

export type AdminSearchEntry = {
  label: string;
  href: string;
  icon: string;
  description: string;
  searchText: string;
};

export const ADMIN_NAVIGATION: AdminNavGroup[] = [
  {
    title: 'General',
    items: [
      {
        label: 'Dashboard',
        href: '/dashboard',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'layout-dashboard',
        description: 'KPIs, alertas operativas y resumen comercial del sistema.',
        keywords: ['inicio', 'resumen', 'kpi', 'alertas']
      },
      {
        label: 'Reportes',
        href: '/reportes',
        roles: ['ADMIN'],
        icon: 'report-analytics',
        description: 'Analitica de ventas, clientes, pedidos pendientes y stock critico.',
        keywords: ['metricas', 'analitica', 'top productos', 'top clientes']
      },
      {
        label: 'Auditoria',
        href: '/auditoria',
        roles: ['ADMIN'],
        icon: 'shield-lock',
        description: 'Trazabilidad de acciones administrativas y request ids.',
        keywords: ['logs', 'cambios', 'historial', 'tracking']
      }
    ]
  },
  {
    title: 'Operacion',
    items: [
      {
        label: 'Inventario / Stock',
        href: '/inventario/stock',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'package',
        description: 'Disponibilidad comercial, stock minimo y ajustes manuales.',
        keywords: ['existencias', 'bodega', 'ajuste', 'sku']
      },
      {
        label: 'Inventario / Movimientos',
        href: '/inventario/movimientos',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'stack-2',
        description: 'Kardex operativo de entradas, salidas, ajustes y devoluciones.',
        keywords: ['kardex', 'historial inventario', 'entrada', 'salida']
      },
      {
        label: 'Compras',
        href: '/compras',
        roles: ['ADMIN', 'BODEGA'],
        icon: 'shopping-bag',
        description: 'Recepcion de mercaderia y seguimiento de compras administrativas.',
        keywords: ['proveedor', 'recepcion', 'abastecimiento']
      },
      {
        label: 'Pedidos',
        href: '/pedidos',
        roles: ['ADMIN', 'VENDEDOR'],
        icon: 'clipboard-list',
        description: 'Gestion de pedidos web, mostrador y WhatsApp.',
        keywords: ['ordenes', 'checkout', 'carrito', 'public code']
      },
      {
        label: 'Logistica',
        href: '/logistica',
        roles: ['ADMIN', 'VENDEDOR'],
        icon: 'truck-delivery',
        description: 'Seguimiento de envios, retiros y estados de shipping.',
        keywords: ['envios', 'reparto', 'tracking', 'despacho']
      },
      {
        label: 'Ventas',
        href: '/ventas',
        roles: ['ADMIN', 'VENDEDOR'],
        icon: 'tags',
        description: 'Cierre comercial, pagos, devoluciones y balance de ventas.',
        keywords: ['cobro', 'pagos', 'facturacion simulada', 'retornos']
      }
    ]
  },
  {
    title: 'Catalogo y maestros',
    items: [
      {
        label: 'Categorias',
        href: '/catalogo/categorias',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'category-2',
        description: 'Familias comerciales visibles para el catalogo y el storefront.',
        keywords: ['publicacion', 'familias', 'catalogo']
      },
      {
        label: 'Productos',
        href: '/catalogo/productos',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'cpu',
        description: 'Productos comerciales agrupados por categoria.',
        keywords: ['catalogo', 'ficha producto', 'publicado']
      },
      {
        label: 'SKUs',
        href: '/catalogo/skus',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'bolt',
        description: 'Variantes operativas con precio de referencia y stock minimo.',
        keywords: ['sku code', 'marca', 'version', 'precio']
      },
      {
        label: 'Clientes',
        href: '/clientes',
        roles: ['ADMIN', 'VENDEDOR', 'BODEGA'],
        icon: 'users',
        description: 'Base de clientes usada por pedidos, ventas y storefront.',
        keywords: ['compradores', 'contactos', 'cedula', 'ruc']
      },
      {
        label: 'Proveedores',
        href: '/proveedores',
        roles: ['ADMIN', 'BODEGA'],
        icon: 'building-store',
        description: 'Maestro de proveedores conectado a compras e inventario.',
        keywords: ['abastecimiento', 'vendor', 'proveedor']
      }
    ]
  },
  {
    title: 'Seguridad y acceso',
    items: [
      {
        label: 'Usuarios',
        href: '/seguridad/usuarios',
        roles: ['ADMIN'],
        icon: 'user-circle',
        description: 'Cuentas administrativas, usernames, roles y estado operativo.',
        keywords: ['acceso', 'credenciales', 'operacion', 'administradores']
      },
      {
        label: 'Roles',
        href: '/seguridad/roles',
        roles: ['ADMIN'],
        icon: 'shield-check',
        description: 'Matriz de permisos y modulos visibles del sistema por rol.',
        keywords: ['permisos', 'seguridad', 'autorizacion', 'bodega', 'vendedor']
      }
    ]
  }
];

/**
 * Convierte la navegacion visible en un indice de comandos para que el buscador del shell no sea
 * solo decorativo y pueda abrir modulos reales por nombre, descripcion o alias funcionales.
 */
export function buildAdminSearchIndex(groups: AdminNavGroup[]): AdminSearchEntry[] {
  return groups.flatMap((group) =>
    group.items.map((item) => ({
      label: item.label,
      href: item.href,
      icon: item.icon,
      description: item.description,
      searchText: [group.title, item.label, item.description, ...item.keywords].join(' ').toLowerCase()
    }))
  );
}

/**
 * Filtra el indice de comandos con una coincidencia por tokens para admitir consultas cortas como
 * "ventas pago" o "usuarios acceso" sin exigir un match textual exacto del nombre del modulo.
 */
export function matchAdminSearchEntries(
  entries: AdminSearchEntry[],
  query: string,
  maxResults = 7
): AdminSearchEntry[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery.length < 2) {
    return [];
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  return entries.filter((entry) => tokens.every((token) => entry.searchText.includes(token))).slice(0, maxResults);
}

/**
 * Resume por rol los modulos visibles del backoffice para reutilizar la misma fuente de verdad en
 * la shell, la pagina de roles y cualquier documento interno sobre permisos funcionales.
 */
export function listAdminModulesByRole(
  role: AdminRoleName,
  groups: AdminNavGroup[] = ADMIN_NAVIGATION
): Array<{ title: string; items: AdminNavItem[] }> {
  return groups
    .map((group) => ({
      title: group.title,
      items: group.items.filter((item) => item.roles.includes(role))
    }))
    .filter((group) => group.items.length > 0);
}
