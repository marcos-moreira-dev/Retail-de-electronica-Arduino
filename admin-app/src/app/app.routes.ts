import { Routes } from '@angular/router';

import {
  adminAuthGuard,
  adminGuestGuard,
  adminRoleChildGuard
} from './core/auth/admin-auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [adminGuestGuard],
    loadComponent: () =>
      import('./features/login/login-page.component').then((m) => m.LoginPageComponent),
    title: 'Admin | Login'
  },
  {
    path: '',
    canActivate: [adminAuthGuard],
    canActivateChild: [adminRoleChildGuard],
    loadComponent: () =>
      import('./core/layout/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-page.component').then((m) => m.DashboardPageComponent),
        title: 'Admin | Dashboard',
        data: {
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'catalogo/categorias',
        loadComponent: () =>
          import('./features/catalog/admin-categories-page.component').then(
            (m) => m.AdminCategoriesPageComponent
          ),
        title: 'Admin | Categorias',
        data: {
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'catalogo/productos',
        loadComponent: () =>
          import('./features/catalog/admin-products-page.component').then(
            (m) => m.AdminProductsPageComponent
          ),
        title: 'Admin | Productos',
        data: {
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'catalogo/skus',
        loadComponent: () =>
          import('./features/catalog/admin-skus-page.component').then(
            (m) => m.AdminSkusPageComponent
          ),
        title: 'Admin | SKUs',
        data: {
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'inventario/stock',
        loadComponent: () =>
          import('./features/inventory/admin-inventory-stock-page.component').then(
            (m) => m.AdminInventoryStockPageComponent
          ),
        title: 'Admin | Inventario / Stock',
        data: {
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'inventario/movimientos',
        loadComponent: () =>
          import('./features/inventory/admin-inventory-movements-page.component').then(
            (m) => m.AdminInventoryMovementsPageComponent
          ),
        title: 'Admin | Inventario / Movimientos',
        data: {
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'compras',
        loadComponent: () =>
          import('./features/purchases/admin-purchases-page.component').then(
            (m) => m.AdminPurchasesPageComponent
          ),
        title: 'Admin | Compras',
        data: {
          roles: ['ADMIN', 'BODEGA']
        }
      },
      {
        path: 'compras/:id',
        loadComponent: () =>
          import('./features/purchases/admin-purchase-detail-page.component').then(
            (m) => m.AdminPurchaseDetailPageComponent
          ),
        title: 'Admin | Compra',
        data: {
          roles: ['ADMIN', 'BODEGA']
        }
      },
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./features/orders/admin-orders-page.component').then(
            (m) => m.AdminOrdersPageComponent
          ),
        title: 'Admin | Pedidos',
        data: {
          roles: ['ADMIN', 'VENDEDOR']
        }
      },
      {
        path: 'logistica',
        loadComponent: () =>
          import('./features/orders/admin-logistics-page.component').then(
            (m) => m.AdminLogisticsPageComponent
          ),
        title: 'Admin | Logistica',
        data: {
          roles: ['ADMIN', 'VENDEDOR']
        }
      },
      {
        path: 'pedidos/:id',
        loadComponent: () =>
          import('./features/orders/admin-order-detail-page.component').then(
            (m) => m.AdminOrderDetailPageComponent
          ),
        title: 'Admin | Pedido',
        data: {
          roles: ['ADMIN', 'VENDEDOR']
        }
      },
      {
        path: 'ventas',
        loadComponent: () =>
          import('./features/sales/admin-sales-page.component').then((m) => m.AdminSalesPageComponent),
        title: 'Admin | Ventas',
        data: {
          roles: ['ADMIN', 'VENDEDOR']
        }
      },
      {
        path: 'ventas/:id',
        loadComponent: () =>
          import('./features/sales/admin-sale-detail-page.component').then(
            (m) => m.AdminSaleDetailPageComponent
          ),
        title: 'Admin | Venta',
        data: {
          roles: ['ADMIN', 'VENDEDOR']
        }
      },
      {
        path: 'ventas/:saleId/devoluciones/:returnId',
        loadComponent: () =>
          import('./features/sales/admin-return-detail-page.component').then(
            (m) => m.AdminReturnDetailPageComponent
          ),
        title: 'Admin | Devolucion',
        data: {
          roles: ['ADMIN', 'VENDEDOR']
        }
      },
      {
        path: 'clientes',
        loadComponent: () =>
          import('./features/masters/admin-masters-page.component').then(
            (m) => m.AdminMastersPageComponent
          ),
        title: 'Admin | Clientes',
        data: {
          kind: 'customers',
          roles: ['ADMIN', 'VENDEDOR', 'BODEGA']
        }
      },
      {
        path: 'proveedores',
        loadComponent: () =>
          import('./features/masters/admin-masters-page.component').then(
            (m) => m.AdminMastersPageComponent
          ),
        title: 'Admin | Proveedores',
        data: {
          kind: 'suppliers',
          roles: ['ADMIN', 'BODEGA']
        }
      },
      {
        path: 'seguridad/usuarios',
        loadComponent: () =>
          import('./features/security/admin-users-page.component').then(
            (m) => m.AdminUsersPageComponent
          ),
        title: 'Admin | Usuarios',
        data: {
          roles: ['ADMIN']
        }
      },
      {
        path: 'seguridad/roles',
        loadComponent: () =>
          import('./features/security/admin-roles-page.component').then(
            (m) => m.AdminRolesPageComponent
          ),
        title: 'Admin | Roles',
        data: {
          roles: ['ADMIN']
        }
      },
      {
        path: 'reportes',
        loadComponent: () =>
          import('./features/reports/admin-reports-page.component').then(
            (m) => m.AdminReportsPageComponent
          ),
        title: 'Admin | Reportes',
        data: {
          roles: ['ADMIN']
        }
      },
      {
        path: 'auditoria',
        loadComponent: () =>
          import('./features/audit/admin-audit-page.component').then((m) => m.AdminAuditPageComponent),
        title: 'Admin | Auditoria',
        data: {
          roles: ['ADMIN']
        }
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
