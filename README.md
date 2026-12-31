# Berlin Craft Beer Map 2027

**Where should I drink tonight?** A web map of 180 breweries, bars, beer gardens and beer shops in Berlin and Brandenburg. It suggests a place that is open this evening and that you can actually reach on foot, by bike or by train.

**Open the map: [beermap.berlin](https://beermap.berlin)**

![A walking route through Friedrichshain, with opening days for the week and the stops on the map](docs/desktop.png)

| Tonight                                     | A place                               | Routes                             |
| ------------------------------------------- | ------------------------------------- | ---------------------------------- |
| ![Suggestion for tonight](docs/tonight.png) | ![Details of a place](docs/place.png) | ![List of routes](docs/routes.png) |

## What it does

- **Tonight:** suggests open places near you, based on how you travel and whether a dog is coming along.
- **Map:** search and filters for open venues, food, gardens and beer. The search ignores accents, so `neukolln` finds Neukölln.
- **Routes:** ten walking, cycling and train routes, each showing on which of the next seven days all its stops are open.
- **Passport:** a stamp for each place you visit, kept only in your browser.

## How it is built

The site is plain HTML, CSS and JavaScript with [MapLibre GL](https://maplibre.org/). There is no framework, build step, account or cookie, and nothing loads from another server. Visits are counted with [GoatCounter](https://www.goatcounter.com/), and visitors can turn that off on the [privacy page](https://beermap.berlin/privacy.html).

```
site/                       the website, ready to serve as static files
  app.js, app.css           the whole app
  routes.js                 the ten routes
  privacy.html              how the site handles visitor data
  data/places.json          venues, with opening hours in minutes after midnight
  data/untappd.json         names of beers tried at some venues
  data/region.json          base map of Berlin and Brandenburg
  data/city.json            detailed base map of Berlin
pipeline/
  download.py               fetches map layers from Overture Maps on S3
  basemap.py                turns them into the two base map files
  opening_hours.py          parser for OpenStreetMap opening hours
tests/                      browser tests and parser tests
```

### Parts worth a look

**The base map has no tile server.** `basemap.py` reduces hundreds of thousands of Overture Maps features to about 5 MB of GeoJSON. It merges parallel railway tracks into one line, joins forests that paths cut apart, and keeps small streets only near venues.

**An evening does not end at midnight.** Until 04:00 the app still counts it as the evening before, always in Berlin time. A bar open from 17:00 to 01:00 is stored as 1020 to 1500 minutes, so late closing times need no special case.

**Uncertainty is visible.** Each venue is marked as in business, not confirmed or closed. It also shows where its hours came from and when they were checked.

## Run it

```sh
npm install
npm start            # http://localhost:8080
```

Tests:

```sh
npx playwright install chromium
npm test             # screens, accessibility, stamps and search, on phone and desktop

pip install -r requirements.txt
pytest               # opening hours parser
```

To rebuild the base map (takes a few minutes and downloads map data):

```sh
python pipeline/download.py
python pipeline/basemap.py
```

## Data

- Venue details were checked in late December 2026 and will go out of date. Check with the venue before you go.
- Places, addresses and map data come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and the [Overture Maps Foundation](https://overturemaps.org), with details added from venue websites. OpenStreetMap data is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/).
- The venue research table is not part of this repository. `data/untappd.json` lists beers tried at some of the venues, by name only.
- The typeface is [Barlow](site/fonts/OFL.txt) (SIL Open Font License). MapLibre GL JS is included under its [BSD license](site/lib/maplibre-LICENSE.txt), and GoatCounter’s `count.js` under its [ISC license](site/lib/count-LICENSE.txt).

## License

The code is available under the [MIT license](LICENSE). It does not cover:

- the personal notes in `site/data/notes.json` and the screenshots, which are not licensed for reuse
- the map and venue data, the Barlow typeface, MapLibre GL JS and `count.js`, which keep the terms listed under [Data](#data)

## Credits

Idea, original beer map, personal notes and product decisions by [Salih](https://github.com/sodabasi). Venue research and code were done with [Claude Code](https://claude.com/claude-code).

For adults aged 18 and over.
