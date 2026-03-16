import {
  Customer,
  CustomerAccount,
  CustomerAddress,
  PrismaClient,
  ShoppingCart,
  Supplier,
} from '@prisma/client';

import { atOffset, uniqueCedulaRuc, uniquePhone } from './shared.seed';

const supplierNames = [
  'Andes Components',
  'Costa Maker Supply',
  'Pacific Boards',
  'Nodo Didactico',
  'Guayas Embedded',
  'Electronica del Puerto',
  'Raptor Sensors',
  'Lab Circuit Ecuador',
  'Plataforma IoT EC',
  'Microcontrol Norte',
  'Signal Works',
  'Robotica Escolar EC',
  'Sigma Modules',
  'Vision Industrial Lab',
  'Power Stage Supply',
  'Sierra Tech Parts',
  'Bodega Electromaker',
  'Campus Modules',
  'Orion Embedded',
  'Insumos Maker GYE',
  'Delta Control Parts',
  'Smart Relay Supply',
  'Futura Boards',
  'Workshop Tools EC',
  'Prototipo Total',
  'Linea Sensorial',
  'Kits y Conectores',
  'Redes Embebidas SA',
  'Control y Potencia EC',
  'Factory Demo Supply',
];

const zones = [
  'Urdesa',
  'Kennedy',
  'Alborada',
  'Via a la Costa',
  'Samborondon',
  'Centro',
  'Ceibos',
  'Mapasingue',
  'Garzota',
  'Sauces',
];

const firstNames = [
  'Ana',
  'Luis',
  'Maria',
  'Jorge',
  'Camila',
  'Diego',
  'Fernanda',
  'Bryan',
  'Karla',
  'Julio',
  'Micaela',
  'Ruben',
  'Daniela',
  'Sebastian',
  'Martha',
];

const lastNames = [
  'Moreira',
  'Mendoza',
  'Alvarado',
  'Lopez',
  'Cevallos',
  'Vera',
  'Paredes',
  'Macias',
  'Delgado',
  'Morales',
];

export async function seedMasters(prisma: PrismaClient) {
  const suppliers: Supplier[] = [];
  const customers: Customer[] = [];
  const accounts: CustomerAccount[] = [];
  const carts: ShoppingCart[] = [];
  const customerAddresses: CustomerAddress[] = [];
  const addressesByCustomerId = new Map<number, CustomerAddress[]>();

  for (let index = 0; index < supplierNames.length; index += 1) {
    const supplier = await prisma.supplier.create({
      data: {
        name: supplierNames[index],
        phone: uniquePhone(200 + index),
        email: `compras${index + 1}@supplier.demo.ec`,
        address: `Bodega ${index + 1}, ${zones[index % zones.length]}, Guayaquil`,
        active: index !== supplierNames.length - 1,
      },
    });
    suppliers.push(supplier);
  }

  for (let index = 0; index < 30; index += 1) {
    const firstName = firstNames[index % firstNames.length];
    const lastName = lastNames[index % lastNames.length];
    const suffix =
      index >= firstNames.length ? ` ${String(index + 1).padStart(2, '0')}` : '';
    const fullName = `${firstName} ${lastName}${suffix}`;
    const email = `cliente${String(index + 1).padStart(2, '0')}@demo.ec`;

    const customer = await prisma.customer.create({
      data: {
        fullName,
        phone: uniquePhone(index + 1),
        email,
        cedulaRuc: uniqueCedulaRuc(index + 1),
        address: `Mz ${index + 4} Villa ${index + 11}, ${zones[index % zones.length]}, Guayaquil`,
        active: true,
      },
    });
    customers.push(customer);

    const primaryAddress = await prisma.customerAddress.create({
      data: {
        customerId: customer.id,
        label: 'Casa',
        recipientName: customer.fullName,
        phone: customer.phone,
        address: `Cdla. ${zones[index % zones.length]}, calle principal ${index + 10}, solar ${index + 2}`,
        reference: `Casa color ${index % 2 === 0 ? 'gris' : 'azul'} frente al parque`,
        preferred: true,
        active: true,
      },
    });

    const secondaryAddress = await prisma.customerAddress.create({
      data: {
        customerId: customer.id,
        label: 'Trabajo',
        recipientName: customer.fullName,
        phone: uniquePhone(300 + index),
        address: `Av. ${zones[(index + 3) % zones.length]} oficina ${index + 101}`,
        reference: `Torre ${String.fromCharCode(65 + (index % 5))}, piso ${(index % 8) + 1}`,
        preferred: false,
        active: true,
      },
    });

    const account = await prisma.customerAccount.create({
      data: {
        customerId: customer.id,
        providerSubject: `google-demo-${String(index + 1).padStart(3, '0')}`,
        email,
        emailVerified: index % 5 !== 0,
        avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=cliente-${index + 1}`,
        active: true,
        lastLoginAt: atOffset(index % 12, 12, index % 6),
      },
    });
    accounts.push(account);

    const cart = await prisma.shoppingCart.create({
      data: {
        customerAccountId: account.id,
      },
    });
    carts.push(cart);

    customerAddresses.push(primaryAddress, secondaryAddress);
    addressesByCustomerId.set(customer.id, [primaryAddress, secondaryAddress]);
  }

  return {
    suppliers,
    customers,
    accounts,
    carts,
    customerAddresses,
    addressesByCustomerId,
  };
}
