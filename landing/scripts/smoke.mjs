import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const landingRoot = process.cwd();
const defaultSiteUrl = 'http://localhost:4321';
const siteUrl = (process.env.PUBLIC_SITE_URL || defaultSiteUrl).replace(/\/+$/, '');

async function readDistFile(relativePath) {
  return readFile(path.join(landingRoot, 'dist', relativePath), 'utf8');
}

async function assertFileContains(relativePath, expectations) {
  const contents = await readDistFile(relativePath);

  for (const expectation of expectations) {
    if (!contents.includes(expectation)) {
      throw new Error(`Falta "${expectation}" en dist/${relativePath}`);
    }
  }
}

async function getFirstProductDetailPage() {
  const entries = await readdir(path.join(landingRoot, 'dist', 'producto'), {
    withFileTypes: true
  });
  const firstProductDir = entries.find((entry) => entry.isDirectory());

  if (!firstProductDir) {
    throw new Error('No se encontro ningun detalle de producto en dist/producto');
  }

  return path.join('producto', firstProductDir.name, 'index.html');
}

await assertFileContains('index.html', [
  'rel="canonical"',
  'rel="alternate"',
  'property="og:title"',
  'name="twitter:card"',
  'application/ld+json',
  'Saltar al contenido principal',
  'trust-strip',
  'Entrar a la tienda',
  'site-menu__summary'
]);

await assertFileContains(path.join('catalogo', 'index.html'), [
  'catalog-shell',
  'catalog-teaser',
  'catalog-pill-row',
  'property="og:title"'
]);

await assertFileContains(path.join('en', 'index.html'), [
  `href="${siteUrl}/en"`,
  'property="og:locale"',
  'Skip to main content',
  'Open store',
  'trust-strip'
]);

const productDetailPage = await getFirstProductDetailPage();

await assertFileContains(productDetailPage, [
  '"@type":"Product"',
  'Variantes disponibles en la tienda'
]);

console.log('Smoke OK');
