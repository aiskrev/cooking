// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { createHash } from 'node:crypto';
import { INLINE_STYLES } from './src/lib/inline-styles.mjs';
import { SEASON_SCRIPT } from './src/lib/seasons/switch-script.mjs';

// Публичният адрес на сайта се задава при сборка: SITE_URL=https://recepti.вашдомейн.bg
const site = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/+$/, '');
// Лични и служебни страници (същият списък като privateRoutes в src/i18n/index.ts)
const PRIVATE = /^\/(bg|en)\/(lyubimi|favorites|spisak|shopping-list|vhod|sign-in|registratsia|register|zabravena-parola|forgot-password|nova-parola|reset-password|potvarzhdenie|verify-email|profil|account|moderatsia|moderation|ebag-kolichka|ebag-cart|sedmichno-menyu|weekly-menu|plan-za-gotvene|cooking-plan|dnevnik|cooking-diary)\/$/;

export default defineConfig({
  site,
  output: 'static',
  // Администрацията сглобява нова версия в отделна папка и после я включва (ASTRO_OUT_DIR); иначе – ./dist
  outDir: process.env.ASTRO_OUT_DIR || './dist',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Малките стилове на една страница (до 8 KB) са вградени: отделната заявка бави първото показване повече от байтовете.
  // menu.css се тегли с прозореца „Добави в менюто“ (src/scripts/menu-add.ts) и остава файл: CSP не допуска data: стилове.
  // __ASSIST__: външният помощник (F07) влиза в скриптовете само при ENABLE_ASSIST=1; иначе файлът му изобщо не се създава.
  vite: { define: { __ASSIST__: JSON.stringify(process.env.ENABLE_ASSIST === '1') }, build: { assetsInlineLimit: (file, content) => (file.endsWith('/menu.css') || file.endsWith('/voice.css') ? false : file.endsWith('.css') && content.length < 8192 ? true : undefined) } },
  // ВСЯКА публична снимка минава през услугата с вграден watermark (src/lib/watermark/astro-service.mjs, docs/image-protection/).
  // Кодиране на снимките: същата резолюция, по-малко байтове (пести място на сървъра). AVIF е основният формат; WebP е само резервен.
  // Проверено на 1:1 срещу оригинала – разликата не се вижда. Смяна на тези числа изисква изчистване на кеша на изображенията.
  image: { service: { entrypoint: './src/lib/watermark/astro-service.mjs', config: { webp: { quality: 72, effort: 5 }, avif: { quality: 45, effort: 4 } } } },
  compressHTML: true,
  // В карта на сайта: всички публикувани страници и на двата езика (/bg/…, /en/…). Не влизат: корен „/“ (само пренасочване),
  // „Любими“ и „Списък“ (/bg/lyubimi/, /bg/spisak/ – лични, noindex), страниците на профила (вход, регистрация, нова парола, потвърждаване,
  // профил, модерация – noindex) и 404. Връзките между езиците са в <head> (hreflang), само за реални двойки.
  integrations: [
    sitemap({
      filter: (page) => {
        const p = new URL(page).pathname;
        return p !== '/' && !PRIVATE.test(p) && !p.startsWith('/app/') && !p.startsWith('/404');
      },
    }),
  ],
  security: {
    csp: {
      // 'wasm-unsafe-eval' – нужно на търсачката Pagefind (WebAssembly)
      scriptDirective: {
        resources: ["'self'", "'wasm-unsafe-eval'"],
        // Единственият вграден скрипт на сезонния календар (src/lib/seasons/switch-script.mjs)
        hashes: [`sha256-${createHash('sha256').update(SEASON_SCRIPT).digest('base64')}`],
      },
      // Точните отпечатъци на двата стила в <head> (Base.astro) – без 'unsafe-inline'
      styleDirective: { hashes: INLINE_STYLES.map((css) => /** @type {const} */ (`sha256-${createHash('sha256').update(css).digest('base64')}`)) },
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
});
