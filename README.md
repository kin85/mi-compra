# Mi Compra

**https://kin85.github.io/mi-compra/**

Lista de la compra con **productos y precios reales de Consum**. Busca en el
catálogo de la tienda, añade productos y calcula el total de la compra mientras
la haces.

- 100 % estática: no hay servidor ni base de datos.
- Instalable en el móvil (PWA) y funciona sin conexión tras la primera visita.
- La lista se guarda en el propio dispositivo, sin cuentas ni registro.
- Los precios se actualizan a diario con una GitHub Action.

## Cómo funciona

```
GitHub Action (diaria) ──> descarga el catálogo de Consum
                       ──> genera public/data/catalog.json
                       ──> compila la web y la publica en GitHub Pages

Móvil ──> descarga el catálogo UNA vez (≈0,45 MB comprimido)
      ──> lo guarda en IndexedDB y busca en local
      ──> guarda tu lista en localStorage
```

La API interna de Consum no permite peticiones desde otro dominio (no envía
cabeceras CORS), así que el catálogo se descarga en tiempo de compilación, no
desde el navegador. Eso es justo lo que permite publicar sin servidor.

## Desarrollo

Requiere Node 20 o superior.

```bash
npm install
npm run catalog   # descarga el catálogo (≈40 s, 96 peticiones)
npm run dev       # http://localhost:5173
```

Otros comandos:

```bash
npm run build     # typecheck + build de producción
npm run preview   # sirve dist/
npm run icons     # regenera los iconos PNG de la PWA
npm run typecheck
```

> El catálogo (`public/data/*.json`) está en `.gitignore`: se genera en cada
> build. En local tienes que ejecutar `npm run catalog` al menos una vez.

## Publicación en GitHub Pages

1. Crea el repositorio `mi-compra` en tu cuenta.
2. Sube el proyecto a la rama `main`.
3. En **Settings → Pages**, elige **Source: GitHub Actions** (la Action también
   intenta habilitarlo sola la primera vez).
4. La web queda en `https://TU_USUARIO.github.io/mi-compra/`.
5. El flujo `.github/workflows/deploy.yml` se ejecuta:
   - en cada push a `main`,
   - todos los días a las 04:17 UTC (precios frescos),
   - a mano desde **Actions → Catálogo y despliegue → Run workflow**.

La Action compila con `BASE_PATH=/mi-compra/`, que es la ruta del proyecto en
GitHub Pages. Si usas un dominio propio o un repo `usuario.github.io`, cambia
ese valor por `/`.

> GitHub pausa los flujos programados tras 60 días sin actividad en el
> repositorio. Si los precios dejan de actualizarse, entra en **Actions** y
> pulsa **Run workflow**; con eso se reactiva.

## Estructura

```
scripts/build-catalog.ts   Ingesta de Consum y generación del catálogo
scripts/gen-icons.mjs      Iconos PNG de la PWA sin dependencias
src/App.tsx                Pantalla principal (búsqueda, lista y total)
src/lib/catalog.ts         Carga y caché del catálogo (IndexedDB)
src/lib/search.ts          Índice MiniSearch + reordenado por relevancia
src/lib/useShoppingList.ts Lista persistente y total
src/components/            Filas de producto/lista e iconos
.github/workflows/         Catálogo diario + despliegue en Pages
```

## Datos y precios

- Fuente: API interna de `tienda.consum.es` (no oficial, sin autenticación).
- Se descartan productos agotados o sin precio.
- Los precios y el surtido pueden variar según la zona; esta versión usa el
  catálogo por defecto.
- El total es exacto **a la fecha del catálogo**, que se muestra en la app.
  Puede diferir del precio final en tienda.

## Hoja de ruta

- [ ] Adaptador de Mercadona (mismo buscador, otro catálogo).
- [ ] Comparar el mismo producto entre supermercados (por EAN/nombre).
- [ ] Ofertas y cupones de Consum.
- [ ] Historial de precios y alertas de bajada.
