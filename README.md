# Property Finder

Search for flats on Rightmove, enriched with OpenStreetMap data and scored against personal preferences.

## Preferences Scored

- **Building Character** - Council/estate/purpose-built indicators
- **High Floor / No Lift** - 3rd floor+ without lift access
- **Tube Distance** - Prefers 10+ min walk from tube
- **Green Space** - Nearby parks and gardens
- **Quiet Location** - Distance from major roads

## Running

```bash
npm install
npm run dev
```

Open http://localhost:3000

## How It Works

1. Scrapes Rightmove search results (using cheerio to parse HTML/JSON)
2. Geocodes each property address via Nominatim (OSM)
3. Queries Overpass API for nearby tube stations, parks, and roads
4. Scores each property 0-100 based on weighted preferences
5. Displays sorted results with score breakdowns and Rightmove links

## Tech

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- cheerio (HTML parsing)
- Nominatim + Overpass API (free, no keys needed)

## Supported Areas

East London (default), North/South/West/Central London, Hackney, Tower Hamlets, Newham, Walthamstow, Stratford, Lewisham, Greenwich, Southwark, Lambeth, Camden, Islington, and more.

Default search: 1-2 bedroom flats for rent in East London.
# property_finder
