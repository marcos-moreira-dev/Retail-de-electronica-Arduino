import { Category, PrismaClient, Product, Sku } from '@prisma/client';

import { decimal } from './shared.seed';

type CategoryBlueprint = {
  name: string;
  description: string;
  active: boolean;
  published: boolean;
};

type SkuBlueprint = {
  skuCode: string;
  brand: string | null;
  version: string | null;
  isOriginal: boolean;
  voltage: string | null;
  referencePrice: number | null;
  minStock: number;
  active: boolean;
  published: boolean;
};

type ProductBlueprint = {
  name: string;
  description: string;
  categoryName: string;
  active: boolean;
  published: boolean;
  skus: SkuBlueprint[];
};

const categoryBlueprints: CategoryBlueprint[] = [
  {
    name: 'Kits de inicio',
    description:
      'Paquetes para practicas de aula, laboratorio y primeras integraciones con Arduino compatible.',
    active: true,
    published: true,
  },
  {
    name: 'Sensores y actuadores',
    description:
      'Sensores ambientales, modulos de deteccion y actuadores para prototipos de automatizacion.',
    active: true,
    published: true,
  },
  {
    name: 'Placas y conectividad',
    description:
      'Placas de desarrollo, interfaces de red y modulos base para proyectos conectados.',
    active: true,
    published: true,
  },
  { name: 'Robotica educativa', description: 'Componentes para movilidad, control y guias de robotica academica.', active: true, published: false },
  { name: 'Energia y regulacion', description: 'Fuentes, reguladores y placas para alimentacion segura en prototipos.', active: true, published: false },
  { name: 'Prototipado avanzado', description: 'Accesorios de conexion, montaje y pruebas para desarrollo iterativo.', active: true, published: false },
  { name: 'Pantallas e interfaces', description: 'Displays, entradas tactiles y recursos de visualizacion.', active: true, published: false },
  { name: 'Herramientas de laboratorio', description: 'Herramientas de banco, medicion y mantenimiento electronico.', active: true, published: false },
  { name: 'Comunicacion serial', description: 'Modulos GSM, Bluetooth y serial para integraciones remotas.', active: true, published: false },
  { name: 'IoT escolar', description: 'Componentes orientados a proyectos conectados de aprendizaje guiado.', active: true, published: false },
  { name: 'Instrumentacion', description: 'Sensado, captura y lectura de variables para practicas tecnicas.', active: true, published: false },
  { name: 'Soldadura y reparacion', description: 'Consumibles y accesorios de soporte para mantenimiento electronico.', active: true, published: false },
  { name: 'Cables y conectores', description: 'Interconexion modular para bancos de prueba y montaje rapido.', active: true, published: false },
  { name: 'Potencia y drivers', description: 'Drivers, reles y etapas de potencia para control de cargas.', active: true, published: false },
  { name: 'Seguridad y alarmas', description: 'Detectores, buzzers y modulos para sistemas de seguridad basicos.', active: true, published: false },
  { name: 'Domotica maker', description: 'Dispositivos para automatizacion del hogar y practicas IoT.', active: true, published: false },
  { name: 'Fuentes y cargadores', description: 'Alimentacion DC y soluciones compactas para pruebas y despliegue.', active: true, published: false },
  { name: 'Audio y senal', description: 'Interfaces de audio y generacion de senal para laboratorio.', active: true, published: false },
  { name: 'Sensores industriales', description: 'Sensores de proceso, entorno y supervision industrial basica.', active: true, published: false },
  { name: 'Laboratorio STEM', description: 'Recursos transversales para proyectos STEM de colegio y universidad.', active: true, published: false },
  { name: 'Comunicacion LoRa', description: 'Modulos y accesorios para alcance extendido y telemetria.', active: true, published: false },
  { name: 'Redes embebidas', description: 'Interfaces Ethernet, Wi-Fi y accesorios de red para microcontroladores.', active: true, published: false },
  { name: 'Vision y deteccion', description: 'Soluciones sencillas para deteccion optica y seguimiento.', active: true, published: false },
  { name: 'Control de motores', description: 'Drivers y elementos para control de servos, DC y stepper.', active: true, published: false },
  { name: 'Electronica basica', description: 'Elementos y modulos de apoyo para aprendizaje inicial.', active: true, published: false },
  { name: 'Automatizacion basica', description: 'Modulos de conmutacion y control para practicas de automatizacion.', active: true, published: false },
  { name: 'Sensores de energia', description: 'Medicion y monitoreo de consumo electrico en baja escala.', active: true, published: false },
  { name: 'Monitoreo ambiental', description: 'Equipos y sensores para entorno, humedad y calidad del aire.', active: true, published: false },
  { name: 'Electronica aplicada', description: 'Catalogo complementario para practicas y proyectos de integracion.', active: true, published: false },
  { name: 'Linea descontinuada', description: 'Referencias historicas mantenidas solo para consulta administrativa.', active: false, published: false },
];

const featuredProductBlueprints: ProductBlueprint[] = [
  {
    name: 'Starter UNO Lab',
    description:
      'Kit con placa UNO compatible, protoboard, jumpers y sensores basicos para practicas guiadas.',
    categoryName: 'Kits de inicio',
    active: true,
    published: true,
    skus: [{ skuCode: 'KIT-UNO-LAB-STD', brand: 'ElectroPromedio', version: 'Aula', isOriginal: false, voltage: '5V', referencePrice: 38.9, minStock: 6, active: true, published: true }],
  },
  {
    name: 'Sensor Pack Campus',
    description:
      'Set de sensores ambientales para talleres universitarios, prototipos rapidos y experimentacion.',
    categoryName: 'Kits de inicio',
    active: true,
    published: true,
    skus: [{ skuCode: 'KIT-SENSOR-CAMPUS-STD', brand: 'ElectroPromedio', version: 'Campus', isOriginal: false, voltage: '5V', referencePrice: 27.5, minStock: 5, active: true, published: true }],
  },
  {
    name: 'ESP32 Maker',
    description:
      'Placa Wi-Fi y Bluetooth para soluciones IoT con documentacion accesible y enfoque academico.',
    categoryName: 'Placas y conectividad',
    active: true,
    published: true,
    skus: [{ skuCode: 'ESP32-MAKER-WROOM', brand: 'Espressif Compatible', version: 'WROOM', isOriginal: false, voltage: '3.3V', referencePrice: 18.4, minStock: 5, active: true, published: true }],
  },
  {
    name: 'Basic Soldering Iron',
    description:
      'Cautin de entrada para mesas de practica y mantenimiento ligero de laboratorio.',
    categoryName: 'Kits de inicio',
    active: true,
    published: true,
    skus: [{ skuCode: 'TOOL-SOLDER-IRON-60W', brand: 'Maker Tools', version: '60W', isOriginal: false, voltage: '110V', referencePrice: 14.75, minStock: 4, active: true, published: true }],
  },
  {
    name: 'Breadboard Jumper Kit',
    description:
      'Kit de protoboard, jumpers y alimentacion para arranques rapidos en clase o taller.',
    categoryName: 'Kits de inicio',
    active: true,
    published: true,
    skus: [{ skuCode: 'KIT-BREADBOARD-JUMPER', brand: 'ElectroPromedio', version: 'Full', isOriginal: false, voltage: '5V', referencePrice: 16.2, minStock: 5, active: true, published: true }],
  },
  {
    name: 'DHT Sensor',
    description:
      'Sensor de temperatura y humedad para practicas de monitoreo ambiental y automatizacion.',
    categoryName: 'Sensores y actuadores',
    active: true,
    published: true,
    skus: [{ skuCode: 'SENSOR-DHT-CAMPUS', brand: 'Compatible', version: 'DHT11', isOriginal: false, voltage: '5V', referencePrice: 4.6, minStock: 4, active: true, published: true }],
  },
  {
    name: 'HC-SR04 Compatible',
    description:
      'Sensor ultrasonico para distancia, robotica y retos de laboratorio con enfoque practico.',
    categoryName: 'Sensores y actuadores',
    active: true,
    published: true,
    skus: [{ skuCode: 'SENSOR-HCSR04-COMP', brand: 'Compatible', version: 'HC-SR04', isOriginal: false, voltage: '5V', referencePrice: 3.95, minStock: 4, active: true, published: true }],
  },
  {
    name: 'L298N Driver',
    description:
      'Driver de motores DC y robotica educativa para practicas de control de movimiento.',
    categoryName: 'Sensores y actuadores',
    active: true,
    published: true,
    skus: [{ skuCode: 'DRIVER-L298N-COMP', brand: 'Compatible', version: 'Dual H-Bridge', isOriginal: false, voltage: '5-35V', referencePrice: 7.8, minStock: 3, active: true, published: true }],
  },
  {
    name: 'LCD 16x2 I2C',
    description:
      'Display para interfaces sencillas en tableros de pruebas y practicas de visualizacion.',
    categoryName: 'Placas y conectividad',
    active: true,
    published: true,
    skus: [{ skuCode: 'DISPLAY-LCD16X2-I2C', brand: 'Compatible', version: 'I2C Backpack', isOriginal: false, voltage: '5V', referencePrice: null, minStock: 3, active: true, published: true }],
  },
  {
    name: 'LED Pack RGB',
    description:
      'Set surtido de LEDs RGB y resistencias para practicas de senalizacion y montaje basico.',
    categoryName: 'Kits de inicio',
    active: true,
    published: true,
    skus: [{ skuCode: 'LED-RGB-PACK-40', brand: 'ElectroPromedio', version: '40 piezas', isOriginal: false, voltage: '5V', referencePrice: 6.5, minStock: 6, active: true, published: true }],
  },
  {
    name: 'Micro Servo Compatible',
    description:
      'Micro servo para mecanismos sencillos, prototipos de movimiento y ejercicios de control PWM.',
    categoryName: 'Sensores y actuadores',
    active: true,
    published: true,
    skus: [{ skuCode: 'ACT-SERVO-MICRO-COMP', brand: 'Compatible', version: 'SG90', isOriginal: false, voltage: '4.8-6V', referencePrice: 5.7, minStock: 5, active: true, published: true }],
  },
  {
    name: 'Relay 2CH Module',
    description:
      'Modulo de reles para automatizacion basica, control de cargas y demostraciones de domotica.',
    categoryName: 'Sensores y actuadores',
    active: true,
    published: true,
    skus: [{ skuCode: 'MOD-RELAY-2CH-COMP', brand: 'Compatible', version: '2CH', isOriginal: false, voltage: '5V', referencePrice: 8.2, minStock: 6, active: true, published: true }],
  },
];

const extraProductTemplates = [
  { name: 'SIM800L Field Node', description: 'Modulo GSM para mensajeria, telemetria y practicas de conectividad movil.', categoryName: 'Comunicacion serial', baseCode: 'SIM800L-FIELD', basePrice: 21.4, minStock: 4, skuCount: 2 },
  { name: 'LoRa School Gateway', description: 'Modulo LoRa para ejercicios de largo alcance y redes de sensores.', categoryName: 'Comunicacion LoRa', baseCode: 'LORA-SCHOOL-GW', basePrice: 24.9, minStock: 3, skuCount: 2 },
  { name: 'Battery Shield Portable', description: 'Shield de bateria para pruebas moviles y prototipos portatiles.', categoryName: 'Energia y regulacion', baseCode: 'BATT-SHIELD-PORT', basePrice: 12.8, minStock: 4, skuCount: 2 },
  { name: 'Mini UPS Router Lab', description: 'UPS compacta para practicas de continuidad y alimentacion DC.', categoryName: 'Fuentes y cargadores', baseCode: 'UPS-ROUTER-LAB', basePrice: 32.6, minStock: 3, skuCount: 2 },
  { name: 'Smart Relay DIN Basic', description: 'Modulo de reles tipo DIN para automatizacion de banco y tableros de prueba.', categoryName: 'Automatizacion basica', baseCode: 'SMART-RELAY-DIN', basePrice: 18.3, minStock: 3, skuCount: 2 },
  { name: 'RFID Entry Kit', description: 'Kit de RFID para control de acceso, registro y practicas de identificacion.', categoryName: 'Seguridad y alarmas', baseCode: 'RFID-ENTRY-KIT', basePrice: 19.5, minStock: 4, skuCount: 2 },
  { name: 'Gas Sensor MQ Pack', description: 'Pack de sensores MQ para calidad de aire, gases y practicas de seguridad.', categoryName: 'Monitoreo ambiental', baseCode: 'MQ-GAS-PACK', basePrice: 14.2, minStock: 5, skuCount: 2 },
  { name: 'Turbidity Sensor Edu', description: 'Sensor de turbidez para laboratorio STEM y ejercicios de monitoreo de agua.', categoryName: 'Instrumentacion', baseCode: 'TURBIDITY-EDU', basePrice: 17.9, minStock: 3, skuCount: 2 },
  { name: 'Soil Moisture Classroom', description: 'Sensor de humedad de suelo para riego automatizado y proyectos escolares.', categoryName: 'IoT escolar', baseCode: 'SOIL-MOIST-CLASS', basePrice: 5.8, minStock: 6, skuCount: 2 },
  { name: 'Solar Charge Board', description: 'Placa de carga solar para practicas de energia renovable y campo.', categoryName: 'Sensores de energia', baseCode: 'SOLAR-CHARGE-BOARD', basePrice: 16.7, minStock: 4, skuCount: 2 },
  { name: 'DC Bench Supply Mini', description: 'Fuente de banco compacta para mesas de desarrollo y pruebas rapidas.', categoryName: 'Herramientas de laboratorio', baseCode: 'DC-BENCH-MINI', basePrice: 44.3, minStock: 2, skuCount: 2 },
  { name: 'Buck Converter Workshop', description: 'Conversor DC-DC para talleres de potencia y montaje de fuentes.', categoryName: 'Potencia y drivers', baseCode: 'BUCK-CONVERTER-WS', basePrice: 8.9, minStock: 5, skuCount: 2 },
  { name: 'Logic Analyzer Lite', description: 'Analizador logico economico para depuracion y aprendizaje de buses digitales.', categoryName: 'Laboratorio STEM', baseCode: 'LOGIC-ANALYZER-LITE', basePrice: 28.1, minStock: 3, skuCount: 1 },
  { name: 'Oscilloscope Probe Set', description: 'Juego de puntas para osciloscopio y practicas de medicion en banco.', categoryName: 'Herramientas de laboratorio', baseCode: 'OSC-PROBE-SET', basePrice: 13.6, minStock: 4, skuCount: 1 },
  { name: 'Multimeter Campus', description: 'Multimetro de entrada para laboratorio de electricidad y electronica.', categoryName: 'Soldadura y reparacion', baseCode: 'MULTIMETER-CAMPUS', basePrice: 22.4, minStock: 4, skuCount: 1 },
  { name: 'IR Remote Module', description: 'Modulo receptor y emisor IR para controles remotos y automatizacion basica.', categoryName: 'Domotica maker', baseCode: 'IR-REMOTE-MODULE', basePrice: 6.3, minStock: 5, skuCount: 1 },
  { name: 'Bluetooth Serial HC-05', description: 'Modulo Bluetooth clasico para telemetria local y control serial.', categoryName: 'Comunicacion serial', baseCode: 'BT-HC05-SERIAL', basePrice: 9.8, minStock: 5, skuCount: 1 },
  { name: 'CAN Bus Shield Study', description: 'Shield de comunicacion CAN para integraciones de vehiculos y equipos.', categoryName: 'Redes embebidas', baseCode: 'CAN-SHIELD-STUDY', basePrice: 23.5, minStock: 3, skuCount: 1 },
  { name: 'Ethernet Board W5500', description: 'Modulo Ethernet para servicios locales, API embebida y pruebas de red.', categoryName: 'Redes embebidas', baseCode: 'ETH-W5500-BOARD', basePrice: 15.7, minStock: 4, skuCount: 1 },
  { name: 'Stepper Driver A4988', description: 'Driver para motores stepper en CNC de laboratorio y robotica ligera.', categoryName: 'Control de motores', baseCode: 'STEPPER-A4988', basePrice: 4.9, minStock: 6, skuCount: 1 },
  { name: 'OLED Display Study Kit', description: 'Display OLED y accesorios para interfaces compactas y visualizacion.', categoryName: 'Pantallas e interfaces', baseCode: 'OLED-STUDY-KIT', basePrice: 11.4, minStock: 4, skuCount: 1 },
  { name: 'Capacitive Touch Board', description: 'Modulo tactil para interaccion de usuario y paneles sencillos.', categoryName: 'Vision y deteccion', baseCode: 'CAP-TOUCH-BOARD', basePrice: 6.9, minStock: 4, skuCount: 1 },
  { name: 'Encoder Wheel Lab', description: 'Encoder para practicas de control y robotica de posicionamiento.', categoryName: 'Robotica educativa', baseCode: 'ENCODER-WHEEL-LAB', basePrice: 7.6, minStock: 4, skuCount: 1 },
  { name: 'Buzzer Alarm Module', description: 'Modulo buzzer para alarmas, estados y notificaciones de prototipos.', categoryName: 'Electronica basica', baseCode: 'BUZZER-ALARM-MOD', basePrice: 3.1, minStock: 8, skuCount: 1 },
];

function buildExtraProducts(): ProductBlueprint[] {
  return extraProductTemplates.map((template, index) => {
    const productActive = index !== extraProductTemplates.length - 1;
    const skus: SkuBlueprint[] = [
      {
        skuCode: `${template.baseCode}-STD`,
        brand: 'Compatible',
        version: 'Standard',
        isOriginal: false,
        voltage: '5V',
        referencePrice: template.basePrice,
        minStock: template.minStock,
        active: productActive,
        published: false,
      },
    ];

    if (template.skuCount === 2) {
      skus.push({
        skuCode: `${template.baseCode}-PRO`,
        brand: 'Compatible',
        version: 'Pro',
        isOriginal: index % 3 === 0,
        voltage: index % 4 === 0 ? '3.3V' : '5V',
        referencePrice: template.basePrice + 4.25,
        minStock: Math.max(2, template.minStock - 1),
        active: productActive && index % 5 !== 0,
        published: false,
      });
    }

    return {
      name: template.name,
      description: template.description,
      categoryName: template.categoryName,
      active: productActive,
      published: false,
      skus,
    };
  });
}

export async function seedCatalog(prisma: PrismaClient) {
  const categories: Category[] = [];
  const products: Product[] = [];
  const skus: Sku[] = [];
  const categoryByName = new Map<string, Category>();
  const productByName = new Map<string, Product>();
  const skuByCode = new Map<string, Sku>();
  const featuredSkuCodes = new Set(
    featuredProductBlueprints.flatMap((product) =>
      product.skus.map((sku) => sku.skuCode),
    ),
  );

  for (const blueprint of categoryBlueprints) {
    const category = await prisma.category.create({ data: blueprint });
    categories.push(category);
    categoryByName.set(category.name, category);
  }

  const productBlueprints = [...featuredProductBlueprints, ...buildExtraProducts()];

  for (const blueprint of productBlueprints) {
    const category = categoryByName.get(blueprint.categoryName);
    if (!category) {
      throw new Error(
        `Categoria no encontrada para el seed de producto: ${blueprint.categoryName}`,
      );
    }

    const product = await prisma.product.create({
      data: {
        categoryId: category.id,
        name: blueprint.name,
        description: blueprint.description,
        active: blueprint.active,
        published: blueprint.published,
        skus: {
          create: blueprint.skus.map((sku) => ({
            skuCode: sku.skuCode,
            brand: sku.brand,
            version: sku.version,
            isOriginal: sku.isOriginal,
            voltage: sku.voltage,
            referencePrice:
              sku.referencePrice === null ? null : decimal(sku.referencePrice),
            minStock: sku.minStock,
            active: sku.active,
            published: sku.published,
          })),
        },
      },
      include: { skus: true },
    });

    products.push(product);
    productByName.set(product.name, product);

    product.skus.forEach((sku) => {
      skus.push(sku);
      skuByCode.set(sku.skuCode, sku);
    });
  }

  const featuredSkus = skus.filter((sku) => featuredSkuCodes.has(sku.skuCode));

  return {
    categories,
    products,
    skus,
    featuredSkus,
    categoryByName,
    productByName,
    skuByCode,
  };
}
