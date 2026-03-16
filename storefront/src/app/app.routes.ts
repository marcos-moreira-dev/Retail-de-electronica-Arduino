import { Route, Routes } from '@angular/router';

import { storefrontSessionChildGuard } from './core/auth/storefront-auth.guard';

const protectedStorefrontChildren: Route[] = [
  {
    path: 'carrito',
    loadComponent: () =>
      import('./features/cart/cart-page.component').then((m) => m.CartPageComponent),
    title: 'Storefront | Carrito'
  },
  {
    path: 'checkout',
    loadComponent: () =>
      import('./features/checkout/checkout-page.component').then((m) => m.CheckoutPageComponent),
    title: 'Storefront | Checkout'
  },
  {
    path: 'cuenta/direcciones',
    loadComponent: () =>
      import('./features/account/account-addresses-page.component').then(
        (m) => m.AccountAddressesPageComponent
      ),
    title: 'Storefront | Direcciones'
  },
  {
    path: 'ordenes',
    loadComponent: () =>
      import('./features/orders/orders-page.component').then((m) => m.OrdersPageComponent),
    title: 'Storefront | Ordenes'
  },
  {
    path: 'ordenes/:publicCode/tracking',
    loadComponent: () =>
      import('./features/orders/order-tracking-page.component').then(
        (m) => m.OrderTrackingPageComponent
      ),
    title: 'Storefront | Tracking'
  },
  {
    path: 'ordenes/:publicCode',
    loadComponent: () =>
      import('./features/orders/order-detail-page.component').then(
        (m) => m.OrderDetailPageComponent
      ),
    title: 'Storefront | Detalle de orden'
  }
];

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/storefront-shell.component').then((m) => m.StorefrontShellComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/home/home-page.component').then((m) => m.HomePageComponent),
        title: 'Storefront | Inicio'
      },
      {
        path: 'catalogo',
        loadComponent: () =>
          import('./features/catalog/catalog-page.component').then((m) => m.CatalogPageComponent),
        title: 'Storefront | Catalogo'
      },
      {
        path: 'productos/:id',
        loadComponent: () =>
          import('./features/product-detail/product-detail-page.component').then(
            (m) => m.ProductDetailPageComponent
          ),
        title: 'Storefront | Producto'
      },
      {
        path: 'cuenta',
        loadComponent: () =>
          import('./features/account/account-overview-page.component').then(
            (m) => m.AccountOverviewPageComponent
          ),
        title: 'Storefront | Mi cuenta'
      },
      {
        path: '',
        canActivateChild: [storefrontSessionChildGuard],
        children: protectedStorefrontChildren
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
