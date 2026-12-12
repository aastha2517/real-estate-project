US Real Estate Platform

A multi-page website for searching homes to buy or rent in the US. It uses live listing data from the Realtor API and shows results on an interactive Geoapify map. Built with plain HTML, CSS, JavaScript and Bootstrap 5, with no framework and no build step.

Explaination URL :https://drive.google.com/file/d/1A4aZdIu1ar0roKMcDrIFDpLtLVnOETfG/view?usp=sharing

Features :

For visitors

Search by city, state or ZIP code, with live location suggestions
Separate Buy and Rent pages
Filters for price, property type, bedrooms and bathrooms
Sorting by price or size, and pagination
List view and map view, with pins that open a popup
Property details page with a photo slideshow, map and similar homes

For buyers and tenants (login required)

Save favorite homes
Compare up to 3 homes side by side
Request a visit on a chosen date
Request broker help and send feedback
A personal dashboard that tracks requests and visits

For brokers

A dashboard of requests assigned to them
Update request and visit status
Search live listings within the client's budget and recommend a home

For admins

Statistics, users, brokers and feedback lists
Assign or change a broker on any request
Tech stack
Part	Used
Frontend :	HTML5, CSS3, JavaScript (ES6)
UI	: Bootstrap 5
Listing data	: Realtor API (RapidAPI)
Map	Leaflet with Geoapify tiles and geocoding
Storage	: Browser localStorage

Project structure :
real-estate/
├── index.html, buy.html, rent.html, property-details.html
├── login.html, dashboard.html, broker.html
├── broker-dashboard.html, admin.html
├── css/   style.css, map.css, responsive.css
└── js/
    ├── config.js    API keys and default location
    ├── app.js       storage, login, navbar
    ├── api.js       Realtor API requests
    ├── map.js       Geoapify map
    ├── homes.js     search, details, favorites, compare
    └── requests.js  broker, visits, admin, page start-up

What you learn from this project

JavaScript

Functions and file structure: splitting code by job (api, map, UI)
async / await and fetch: calling an API and waiting for the result
try / catch: handling errors so the page shows a message instead of breaking
DOM: building HTML from data and handling clicks and form submits
Array methods: filter, map, sort, find, slice for search, filters and pagination
localStorage and JSON: saving and reading data in the browser

Working with APIs

Request headers and API keys, and how REST endpoints and parameters work
Reading an unfamiliar JSON response and turning it into your own format (toHome)
Debugging errors such as 401, 403 and 429, and why API quotas matter
Debouncing: waiting until typing stops so you don't waste API calls
Caching: saving responses so the site still works when the API fails

Web development

Bootstrap grid, forms, navbar and carousel, and responsive design
Leaflet maps, markers, popups and geocoding an address into coordinates
Role-based access: buyer, broker and admin see different pages
Basic security: safe() escapes user text to prevent XSS

UI Gallery :
<img width="1920" height="1080" alt="hero-sec-api" src="https://github.com/user-attachments/assets/bfd8a69c-da08-461d-b0ed-96bb45559250" />
<img width="1920" height="1080" alt="section-api" src="https://github.com/user-attachments/assets/607f4f04-a2fc-4020-9201-273aa106fdb5" />
<img width="1920" height="1080" alt="buy-api" src="https://github.com/user-attachments/assets/f165ce71-2990-4c3f-a87a-963030a15bc1" />
<img width="1920" height="1080" alt="request-api" src="https://github.com/user-attachments/assets/ef55654a-c248-4585-b710-15373ab8e4dc" />
<img width="1920" height="1080" alt="registration-api" src="https://github.com/user-attachments/assets/5a16d1b1-7fe8-4d62-a2fd-7842e83a140c" />
<img width="1920" height="1080" alt="dashboard-api" src="https://github.com/user-attachments/assets/552fa5b9-43db-4c73-8e0d-f9dfb7830b3f" />
