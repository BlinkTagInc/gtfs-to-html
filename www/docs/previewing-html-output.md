---
id: previewing-html-output
title: Previewing HTML output
---

## Previewing HTML output

It can be useful to run the example Express application included in the `dist/app` folder as a way to quickly preview all routes or see changes you are making to custom template.

Set [`sqlitePath`](configuration.md#sqlitepath) to a file such as `./gtfs.sqlite` in `config.json`. Leave [`deleteDbAfter`](configuration.md#deletedbafter) and [`skipImport`](configuration.md#skipimport) set to `false` for the initial import.

You can view an individual route HTML on demand by running the included Express app:

```bash
node ./dist/bin/gtfs-to-html.js
node ./dist/app
```

By default, `gtfs-to-html` will look for a `config.json` file in the project root. To specify a different path for the configuration file:

```bash
node ./dist/bin/gtfs-to-html.js --configPath ./custom-config.json
node ./dist/app --configPath ./custom-config.json
```

Open [localhost:3000](http://localhost:3000) or the port printed by the server. You can restart the server without importing again until the feed changes.
