# Pizzaria Royal · Djerba

[Open the menu](https://pizzariaroyal.vercel.app/)

A French, Arabic and English menu with ingredient search and table-specific links. French is available even when JavaScript is disabled. The site serves static files, including its own fonts and images.

## Update the menu

Edit [data/menu.json](data/menu.json) and keep the order you want customers to see.

- Each category has an ID, an image filename, a title and an array of dishes. An optional short title is used for navigation.
- Provide names and any ingredient descriptions in French (`fr`), Arabic (`ar`) and English (`en`). Keep category IDs stable so existing links still work.
- Enter prices in Tunisian dinars as numbers. A regular dish has one price, such as `[8.5]`. A pizza has two, such as `[6.5, 11]`, in the same order as the size labels.
- Store category photos in [public/images](public/images). The template, layout and interactive controls live in [src](src).

## Preview locally

Use Node.js 22 or later. The preview server and build use only Node.js. Browser tests use Playwright Core and an installed copy of Google Chrome.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/) and refresh after editing. Set the `PORT` environment variable to change the port.

## Check and publish

```sh
npm test
npm run build
npm run test:browser
```

The build creates a self-contained site in `dist/`. The [Pages workflow](.github/workflows/pages.yml) tests pull requests and deploys the tested build when a change lands on `main`. Generated files stay out of Git.

To check the public site, set `SITE_URL` to its full URL and run `npm run test:browser`.

## Vercel

The [production site](https://pizzariaroyal.vercel.app/) is linked to the `main` branch through the Vercel GitHub integration. Each push deploys automatically. [GitHub Pages](https://elret3i124.github.io/pizzariaroyal/) stays available as a second URL. [vercel.json](vercel.json) builds the menu with `npm run build` and publishes `dist/`. No environment variables are required.

## Customer links

- [Table 7](https://pizzariaroyal.vercel.app/?table=7) displays a table number. It does not send messages or orders.
- [Arabic](https://pizzariaroyal.vercel.app/?lang=ar) uses right-to-left layout. The same parameter accepts `fr` and `en`. The browser remembers the selected language.
- [English at table 7](https://pizzariaroyal.vercel.app/?table=7&lang=en) combines both parameters.

## Assets

Font licenses are included in [public/fonts](public/fonts). The [cover](https://images.unsplash.com/photo-1513104890138-7c749659a591), [pizza](https://images.unsplash.com/photo-1574071318508-1cdbab80d002) and [drinks](https://images.unsplash.com/photo-1622483767028-3f66f32aef97) photos come from Unsplash. The Tabouna, Libanais and Plats images are illustrative generated images.
