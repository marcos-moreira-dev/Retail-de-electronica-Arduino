/*
 * Local fallback dataset used when the backend catalog is temporarily unavailable. It is intentionally curated, small and good enough for a commercial showcase fallback.
 */

export type LandingCategory = {
  name: string;
  description: string;
  href: string;
  imagePath: string;
};

export type LandingProduct = {
  id: string;
  name: string;
  description: string;
  price: string;
  category: string;
  badge: string;
  imagePath: string;
};

export const categories: LandingCategory[] = [
  {
    name: 'Kits de inicio',
    description: 'Paquetes para primeros proyectos con componentes compatibles y guías simples.',
    href: '/catalogo',
    imagePath: 'landing/public/images/categories/categoria-kits.webp'
  },
  {
    name: 'Sensores y actuadores',
    description: 'Módulos para automatización doméstica, laboratorio y prototipos de clase.',
    href: '/catalogo',
    imagePath: 'landing/public/images/categories/categoria-sensores.webp'
  },
  {
    name: 'Placas y conectividad',
    description: 'Arduino, ESP32 y accesorios para proyectos conectados con alcance académico o comercial.',
    href: '/catalogo',
    imagePath: 'landing/public/images/categories/categoria-placas.webp'
  }
];

export const featuredProducts: LandingProduct[] = [
  {
    id: 'basic-soldering-iron',
    name: 'Basic Soldering Iron',
    description: 'Cautín básico para prácticas de soldadura en laboratorio y proyectos de aula.',
    price: '$15.90',
    category: 'Kits de inicio',
    badge: 'Herramienta base',
    imagePath: 'landing/public/images/products/basic-soldering-iron.webp'
  },
  {
    id: 'breadboard-jumper-kit',
    name: 'Breadboard Jumper Kit',
    description: 'Protoboard y jumpers para pruebas rápidas sin soldadura permanente.',
    price: '$9.80',
    category: 'Kits de inicio',
    badge: 'Uso diario',
    imagePath: 'landing/public/images/products/breadboard-jumper-kit.webp'
  },
  {
    id: 'dht-sensor',
    name: 'DHT Sensor',
    description: 'Sensor de temperatura y humedad para prácticas de monitoreo ambiental.',
    price: '$6.40',
    category: 'Sensores y actuadores',
    badge: 'Medición rápida',
    imagePath: 'landing/public/images/products/dht-sensor.webp'
  },
  {
    id: 'starter-uno-lab',
    name: 'Starter UNO Lab',
    description: 'Kit con placa UNO, protoboard, jumpers y sensores básicos.',
    price: '$38.90',
    category: 'Kits de inicio',
    badge: 'Más vendido',
    imagePath: 'landing/public/images/products/starter-uno-lab.webp'
  },
  {
    id: 'sensor-pack-campus',
    name: 'Sensor Pack Campus',
    description: 'Set de sensores ambientales para prácticas universitarias y proyectos rápidos.',
    price: '$27.50',
    category: 'Sensores y actuadores',
    badge: 'Ideal para clases',
    imagePath: 'landing/public/images/products/sensor-pack-campus.webp'
  },
  {
    id: 'esp32-maker',
    name: 'ESP32 Maker',
    description: 'Placa Wi-Fi y Bluetooth para soluciones IoT con documentación accesible.',
    price: '$18.40',
    category: 'Placas y conectividad',
    badge: 'Proyecto conectado',
    imagePath: 'landing/public/images/products/esp32-maker.webp'
  },
  {
    id: 'hc-sr04-compatible',
    name: 'HC-SR04 Compatible',
    description: 'Sensor ultrasónico para detección de distancia en robótica educativa.',
    price: '$5.20',
    category: 'Sensores y actuadores',
    badge: 'Laboratorio',
    imagePath: 'landing/public/images/products/hc-sr04-compatible.webp'
  },
  {
    id: 'l298n-driver',
    name: 'L298N Driver',
    description: 'Driver para motores DC con control práctico en prototipos de movilidad.',
    price: '$8.60',
    category: 'Placas y conectividad',
    badge: 'Control de motor',
    imagePath: 'landing/public/images/products/l298n-driver.webp'
  },
  {
    id: 'lcd-16x2-i2c',
    name: 'LCD 16x2 I2C',
    description: 'Pantalla de texto para interfaces simples con conexión I2C.',
    price: '$7.90',
    category: 'Placas y conectividad',
    badge: 'Interfaz visual',
    imagePath: 'landing/public/images/products/lcd-16x2-i2c.webp'
  },
  {
    id: 'led-pack-rgb',
    name: 'LED Pack RGB',
    description: 'Pack surtido de LEDs para señalización y prácticas de electrónica básica.',
    price: '$4.90',
    category: 'Sensores y actuadores',
    badge: 'Práctica rápida',
    imagePath: 'landing/public/images/products/led-pack-rgb.webp'
  },
  {
    id: 'micro-servo-compatible',
    name: 'Micro Servo Compatible',
    description: 'Micro servo para mecanismos de precisión y ejercicios de control.',
    price: '$6.80',
    category: 'Sensores y actuadores',
    badge: 'Movimiento',
    imagePath: 'landing/public/images/products/micro-servo-compatible.webp'
  },
  {
    id: 'relay-2ch-module',
    name: 'Relay 2CH Module',
    description: 'Módulo de relé de dos canales para automatización y conmutación.',
    price: '$6.20',
    category: 'Placas y conectividad',
    badge: 'Automatización',
    imagePath: 'landing/public/images/products/relay-2ch-module.webp'
  }
];
