
Aim: build a search to find properties which meet my preferences. 

Particularly flats in a given area, default to east london, which are:

- somewhat ugly buildings (eg council houses)
- >=3rd floor of a floor which doesn't have a lift
- >=10 minutes walk from nearest tube station

Things I care about more than the average for the market:
-green space
- relatively quiet
- not on main road

default to search for flat with 1 or 2 rooms

Should return list with rightmove links. Should include lots of info on the property.

For buy or rent: toggle it



For buy: max 500k default
For rent: max 2000pcm default

## How the app works (step by step)

1. User sets: area (default East London), buy/rent toggle, bedrooms (default 1-2), max price (500k buy / 2000pcm rent)
2. Rightmove is scraped with those filters (flats only, price capped, bedroom range)
3. First 12 results are geocoded via Nominatim (OSM geocoder) to get lat/lng
4. For each geocoded property, Overpass API queries nearby: tube stations, parks/gardens, main roads
5. Each property scored 0-100 across 5 categories (equal 20% weight each):
   - **Building Character**: keyword matching in description for council/estate/purpose-built/1960s/brutalist etc
   - **Floor Level**: regex for "3rd floor", "top floor" etc + bonus for "no lift" mentions
   - **Tube Distance**: higher score the further from tube (800m+ = good, 1200m+ = best)
   - **Green Space**: distance to nearest park + count of nearby green spaces
   - **Road Quietness**: distance from classified roads (A-roads, trunk roads)
6. Results sorted by overall score, displayed with score breakdown bars + Rightmove links

## Known limitations
- "Ugly building" detection is keyword-only (council, estate, brutalist etc in description text) — most listings won't mention these terms
- Floor info often missing from Rightmove summary text
- Only first 12 of ~25 results per page are enriched (rate limits)
- Overpass API can rate-limit (429) if too many concurrent requests

When developing: edit this file as you need so you have instructions. Update README.md file as you go for your and personal benefit
