<p align="center">
  ➡️
  <a href="https://gtfstohtml.com/docs/">Documentation</a> |
  <a href="https://gtfstohtml.com/docs/quick-start">Quick Start</a> |
  <a href="https://gtfstohtml.com/docs/configuration">Configuration</a> |
  <a href="https://gtfstohtml.com/docs/contact">Questions and Support</a>
  ⬅️
  <br /><br />
  <img src="www/static/img/gtfs-to-html-logo.svg" alt="GTFS-to-HTML" />
  <br /><br />
  <a href="https://www.npmjs.com/package/gtfs-to-html" rel="nofollow"><img src="https://img.shields.io/npm/v/gtfs-to-html.svg?style=flat" style="max-width: 100%;"></a>
  <a href="https://www.npmjs.com/package/gtfs-to-html" rel="nofollow"><img src="https://img.shields.io/npm/dm/gtfs-to-html.svg?style=flat" style="max-width: 100%;"></a>
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg">
  <br /><br />
  Create human-readable, user-friendly transit timetables in HTML, PDF or CSV format directly from GTFS.
  <br /><br />
  <a href="https://nodei.co/npm/gtfs-to-html/" rel="nofollow"><img src="https://nodei.co/npm/gtfs-to-html.png?downloads=true" alt="NPM" style="max-width: 100%;"></a>
</p>

<hr>

See [gtfstohtml.com](https://gtfstohtml.com) for full documentation.

Most transit agencies have schedule data in [GTFS ](https://developers.google.com/transit/gtfs/) format but need to show each route's schedule to users on a website. GTFS-to-HTML automates the process of creating nicely formatted HTML timetables for inclusion on a transit agency website. This makes it easy to keep timetables up to date and accurate when schedule changes happen and reduces the likelihood of errors.

<img width="1265" src="https://user-images.githubusercontent.com/96217/28296063-aed45568-6b1a-11e7-9794-94b3d915d668.png">

## Features

### Configurable and customizable

`gtfs-to-html` has many options that configure how timetables are presented. It also allows using a completely custom template which makes it easy to build chunks of HTML that will fit perfectly into any website using any HTML structure and classes that you'd like. Or, create printable PDF versions or CSV exports of timetables using the `outputFormat` config option.

If you use a custom layout or `noHead` and load the default map or alert scripts yourself, load `js/is-valid-http-url.js` before `js/system-map.js`, `js/timetable-map.js`, or `js/timetable-alerts.js`. The default layout handles this automatically. Pug templates can call `isValidHttpUrl(value)` to check for an absolute HTTP or HTTPS URL without embedded credentials.

To translate generated timetable labels, edit `formatTimetableLabel(timetable)` in your custom `formatting_functions.pug`. This helper controls words such as `Route`, `to`, and `Loop` in menus, headings, captions, and table summaries. Explicit `timetable_label` values from `timetables.txt` are used unchanged. Existing custom templates can continue displaying `timetable.timetable_label`. To adopt template-based label formatting, copy the `formatTimetableLabel` and `timetablePageHasDifferentLabels` helpers from the default template and replace direct display of `timetable.timetable_label` with `formatTimetableLabel(timetable)`.

### Accessibility for all

`gtfs-to-html` properly formats timetables to ensure they are screen-reader accessible and WCAG 2.0 compliant.

### Mobile responsiveness built in

Built-in styling makes `gtfs-to-html` timetables ready to size and scroll easily on mobile phones and tablets.

### Schedule changes? A cinch.

By generating future timetables and including dates in table metadata, your timetables can appear in advance of a schedule change, and you can validate that your new timetables and GTFS are correct.

### Auto-generated maps

`gtfs-to-html` can also generate a map for each route that can be included with the schedule page. The map shows all stops for the route and lists all routes that serve each stop. Maps can also show realtime vehicle locations and predicted arrival times from GTFS-realtime data.

Note: If you only want maps of GTFS data, use the [gtfs-to-geojson](https://github.com/blinktaginc/gtfs-to-geojson) package instead and skip making timetables entirely. If offers many different formats of GeoJSON for routes and stops.

`gtfs-to-html` uses the [`node-gtfs`](https://github.com/blinktaginc/node-gtfs) library to handle importing and querying GTFS data.

## GTFS-to-HTML on the web

You can now use `gtfs-to-html` without actually downloading any code or doing any configuration. [run.gtfstohtml.com](https://run.gtfstohtml.com) provides a web based interface for finding GTFS feeds for agencies, setting configuration and then generates a previewable and downloadable set of timetables.

## Current Usage

Many transit agencies use `gtfs-to-html` to generate the schedule pages used on their websites, including:

| Agency                                                               | Location                            |
| -------------------------------------------------------------------- | ----------------------------------- |
| [Asheville Rides Transit (ART)](https://www.ridetheart.com)          | Asheville, North Carolina           |
| [Bayway Transit](https://www.baywaytransit.org)                      | Panama City, Florida                |
| [Brockton Area Transit Authority](https://ridebat.com)               | Brockton, Massachusetts             |
| [Capital Transit](https://juneaucapitaltransit.org)                  | Juneau, Alaska                      |
| [Cascades East Transit](https://cascadeseasttransit.com)             | Bend, Oregon                        |
| [Central Transit](https://centraltransit.org)                        | Ellensburg, Washington              |
| [Commute.org](https://commute.org)                                   | San Mateo County, California        |
| [County Connection](https://countyconnection.com)                    | Contra Costa County, California     |
| [Fairfax Connector](https://www.fairfaxcounty.gov/connector/)        | Fairfax County, Virginia            |
| [Jefferson Parish Transit](https://jptransit.org)                    | Jefferson Parish, Louisiana         |
| [Kings Area Rural Transit (KART)](https://www.kartbus.org)           | Kings County, California            |
| [Madera County Connection](https://mcctransit.com)                   | Madera County, California           |
| [Marin Transit](https://marintransit.gov)                            | Marin County, California            |
| [Mountain Transit](https://mountaintransit.org)                      | Big Bear Valley, California         |
| [Mountain View Community Shuttle](https://mvcommunityshuttle.com)    | Mountain View, California           |
| [MVgo](https://mvgo.org)                                             | Mountain View, California           |
| [Petaluma Transit](https://transit.cityofpetaluma.net)               | Petaluma, California                |
| [Placer County Transit](https://placercountytransit.com)             | Placer County, California           |
| [rabbittransit](https://www.rabbittransit.org)                       | York and Adams County, Pennsylvania |
| [River Valley Transit](https://rivervalleytransit.com)               | Middletown, Connecticut             |
| [Rogue Valley Transportation District](https://rvtd.org)             | Medford, Oregon                     |
| [Santa Barbara Metropolitan Transit District](https://sbmtd.gov)     | Santa Barbara, California           |
| [Santa Cruz METRO](https://scmetro.org)                              | Santa Cruz, California              |
| [Skamania County Transit](https://gorgetransit.com)                  | Skamania County, Washington         |
| [Sonoma County Transit](https://sctransit.com)                       | Sonoma County, California           |
| [South Central Transit](https://southcentraltransit.org)             | South Central Illinois              |
| [STAR Transit](https://www.startransit.org)                          | Balch Springs, Texas                |
| [Sunline Transit Agency](https://www.sunline.org)                    | Riverside County, California        |
| [Tahoe Transportation District](https://www.tahoetransportation.org) | Lake Tahoe, California              |
| [Transcollines](https://transcollines.ca)                            | Les Collines-de-l'Outaouais, Quebec |

Are you using `gtfs-to-html`? Let us know via email [gtfs@blinktag.com](mailto:gtfs@blinktag.com) or via opening a github issue or pull request if your agency is using this library.

`gtfs-to-html` is used as an integral part of [`transit-custom-posts`](https://trilliumtransit.github.io/transit-custom-posts/) - a GTFS-optimized Wordpress plugin for transit websites.

<img width="1265" src="https://user-images.githubusercontent.com/96217/28296063-aed45568-6b1a-11e7-9794-94b3d915d668.png">

<img width="1265" src="https://user-images.githubusercontent.com/96217/29205138-dd3ee5c6-7e2f-11e7-9d86-f17cebd5f118.png">

## Installation, Configuration and Usage documentation

Running GTFS-to-HTML locally requires Node.js 24.22.3 or newer. It uses the built-in `node:sqlite` module, so you don't need to install a separate SQLite package.

[See GTFS-to-HTML Documentation](https://gtfstohtml.com)

## Changelog

[See Changelog](https://github.com/blinktaginc/gtfs-to-html/blob/main/CHANGELOG.md)

## Contributing

Pull requests are welcome, as well as [feedback and reporting issues](https://github.com/blinktaginc/gtfs-to-html/issues).

### Development Setup

    pnpm install
    pnpm run build

`pnpm install` installs dependencies. `pnpm run build` compiles TypeScript and vendors browser-compatible libraries (maplibre-gl, pbf, etc.) from devDependencies into `dist/browser` via `scripts/copy-browser-assets.js`. MapLibre GL JS v6 is bundled as a classic browser script with an embedded module worker to support both hosted pages and local HTML/PDF rendering. Maps require WebGL2. These vendored files are included in the published npm package so consumers don't need to run any postinstall steps.
