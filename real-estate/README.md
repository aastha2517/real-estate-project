# US Real Estate Platform

## Run

Use VS Code Live Server or another local web server to open `index.html`. The site calls the Realtor API for listing and location data.

## Setup

Keys are in `js/config.js`. They are visible to visitors, so replace them before publishing.

## Files

- `app.js`: storage, login, menu
- `api.js`: Realtor API
- `map.js`: Geoapify map
- `homes.js`: search, details, favorites, compare
- `requests.js`: broker, visits, admin, page start-up

Accounts and requests are saved only in the browser.
