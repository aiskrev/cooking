# 01 · Инвентар на повърхностите за снимки (Фаза A/B/J)

Пълният инвентар на изходните файлове е в `reports/image-protection/source-inventory.{json,csv}` (3403 реда; SHA-256, размери,
роли, произход, следен ли е в Git). Обобщение: `reports/image-protection/source-inventory-summary.json`.

## Изходни файлове (обобщение)
| Показател | Стойност |
|---|---|
| Рецепти / снимки | 314 / 3403 (всички WebP, 877 426 094 байта) |
| Ориентация | 1704 хоризонтални, 1632 портретни, 67 квадратни |
| Дълга страна | min 259, max 2048; над 1600 px: 4 |
| Роли в съдържанието | заглавна 313, стъпка 1698, галерия 1451 (hero/social/carousel – 0) |
| Следени в Git | 3403 от 3403 |
| Дублирани по SHA-256 | 0 групи |
| Произход | 3395 AI-генерирани, 8 с непотвърден произход |

## Повърхности и как са защитени сега
| Повърхност | Код | Роля | Защита |
|---|---|---|---|
| Герой на рецептата | `RecipePage.astro` → `Photo role="hero"` | hero | знак в пикселите, AVIF+WebP |
| Лайтбокс (увеличен изглед, `srcset` 800/1120/1600) | `images.ts: lightboxData` | lightbox | знак; няма чист вариант |
| Фото-история (карусел) | `Carousel.astro` | gallery | знак |
| Карти (каталог, свързани, начална) | `RecipeCard`, `RecipeFeature`, `CategoryTiles`, `HomePage`, `DCard` | card | знак; под 700 px само монограма |
| Начален герой | `HomePage`, `discovery/Hero` | hero | знак |
| Миниатюри за търсене и Pagefind | `thumbUrl`, `discovery.ts` | thumb | само монограма |
| Open Graph / Twitter | `ogImage` | social | отделна производна 1200×630 JPEG, знак с усилване ×1.3 |
| JSON-LD `image` (1:1, 4:3, 16:9) | `schemaImages` | schema | знак |
| JSON-LD `HowToStep.image` | `stepImageUrl` | lightbox (споделен файл) | знак |
| `<picture>` резервен формат | `Photo.astro` (`fallbackFormat="webp"`) | както основния | всички кандидати минават през една услуга – няма смесване |
| Печат | глобален CSS на страницата | както героя | непроменен знак (препоръка в `04`) |
| RSS / sitemap | `src/lib/rss.ts`, `@astrojs/sitemap` | – | не съдържат снимки (проверено от `check-image-protection`) |
| LQIP (20×25 px, base64) | `recipes.ts: makeLqip` | – | **остатъчен риск**: размита миниатюра от оригинала; без стойност за повторна употреба; не е с знак |
| Лого/марка | `public/brand/*`, `Base.astro` | – | не са снимки на ястия; не се пипат |

Правилото „всяка публична снимка е със знак“ се налага на едно място – услугата за изображения (`src/lib/watermark/astro-service.mjs`) –
и се проверява при всяко публикуване (`scripts/check-image-protection.mjs`), а не по „око“.
