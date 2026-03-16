/*
 * Static asset registry for landing images. Components import assets through this module so image selection remains centralized.
 */

import type { ImageMetadata } from 'astro';

import categoryKits from './categories/categoria-kits.webp';
import categoryBoards from './categories/categoria-placas.webp';
import categorySensors from './categories/categoria-sensores.webp';
import heroMain from './hero/hero-electronica-01.webp';
import landingHomeOg from './og/landing-home-og.jpg';
import productBasicSolderingIron from './products/basic-soldering-iron.webp';
import productBreadboardJumperKit from './products/breadboard-jumper-kit.webp';
import productDhtSensor from './products/dht-sensor.webp';
import productEsp32Maker from './products/esp32-maker.webp';
import productHcSr04Compatible from './products/hc-sr04-compatible.webp';
import productL298nDriver from './products/l298n-driver.webp';
import productLcd16x2I2c from './products/lcd-16x2-i2c.webp';
import productLedPackRgb from './products/led-pack-rgb.webp';
import productMicroServoCompatible from './products/micro-servo-compatible.webp';
import productRelay2chModule from './products/relay-2ch-module.webp';
import productSensorPackCampus from './products/sensor-pack-campus.webp';
import productStarterUnoLab from './products/starter-uno-lab.webp';

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const categoryAssetsByKey: Record<string, ImageMetadata> = {
  [normalizeKey('Kits de inicio')]: categoryKits,
  [normalizeKey('Sensores y actuadores')]: categorySensors,
  [normalizeKey('Placas y conectividad')]: categoryBoards,
  [normalizeKey('kits-de-inicio')]: categoryKits,
  [normalizeKey('sensores-y-actuadores')]: categorySensors,
  [normalizeKey('placas-y-conectividad')]: categoryBoards
};

const productAssetsByKey: Record<string, ImageMetadata> = {
  [normalizeKey('basic-soldering-iron')]: productBasicSolderingIron,
  [normalizeKey('Basic Soldering Iron')]: productBasicSolderingIron,
  [normalizeKey('breadboard-jumper-kit')]: productBreadboardJumperKit,
  [normalizeKey('Breadboard Jumper Kit')]: productBreadboardJumperKit,
  [normalizeKey('dht-sensor')]: productDhtSensor,
  [normalizeKey('DHT Sensor')]: productDhtSensor,
  [normalizeKey('starter-uno-lab')]: productStarterUnoLab,
  [normalizeKey('Starter UNO Lab')]: productStarterUnoLab,
  [normalizeKey('sensor-pack-campus')]: productSensorPackCampus,
  [normalizeKey('Sensor Pack Campus')]: productSensorPackCampus,
  [normalizeKey('esp32-maker')]: productEsp32Maker,
  [normalizeKey('ESP32 Maker')]: productEsp32Maker,
  [normalizeKey('hc-sr04-compatible')]: productHcSr04Compatible,
  [normalizeKey('HC-SR04 Compatible')]: productHcSr04Compatible,
  [normalizeKey('l298n-driver')]: productL298nDriver,
  [normalizeKey('L298N Driver')]: productL298nDriver,
  [normalizeKey('lcd-16x2-i2c')]: productLcd16x2I2c,
  [normalizeKey('LCD 16x2 I2C')]: productLcd16x2I2c,
  [normalizeKey('led-pack-rgb')]: productLedPackRgb,
  [normalizeKey('LED Pack RGB')]: productLedPackRgb,
  [normalizeKey('micro-servo-compatible')]: productMicroServoCompatible,
  [normalizeKey('Micro Servo Compatible')]: productMicroServoCompatible,
  [normalizeKey('relay-2ch-module')]: productRelay2chModule,
  [normalizeKey('Relay 2CH Module')]: productRelay2chModule
};

export function getLandingCategoryAsset(key: string): ImageMetadata | undefined {
  return categoryAssetsByKey[normalizeKey(key)];
}

export function getLandingProductAsset(key: string): ImageMetadata | undefined {
  return productAssetsByKey[normalizeKey(key)];
}

export const landingHeroMainAsset = heroMain;
export const landingHomeOgAsset = landingHomeOg;
