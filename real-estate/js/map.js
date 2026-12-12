// Geoapify map, drawn with Leaflet.
let map = null;
let mapVersion = 0;

async function findPoint(home) {
  if (home.latitude && home.longitude) return [home.latitude, home.longitude];
  const text = [home.address, home.city, home.state, home.zip].join(" ");
  try {
    const response = await fetch("https://api.geoapify.com/v1/geocode/search?limit=1&apiKey=" + GEOAPIFY_KEY + "&text=" + encodeURIComponent(text));
    const found = (await response.json()).features[0].properties;
    return [found.lat, found.lon];
  } catch (e) { return null; }
}

async function showMap(homes, area) {
  const version = ++mapVersion;
  if (map) map.remove();
  map = null;
  if (!window.L) { area.textContent = "The map library could not load."; return; }
  area.innerHTML = '<div class="live-map"></div><p class="small text-danger mt-1"></p>';
  map = L.map(area.firstChild).setView([39.8, -98.6], 4);
  const tiles = L.tileLayer("https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=" + GEOAPIFY_KEY, {
    maxZoom: 19,
    attribution: 'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | &copy; OpenMapTiles &copy; OpenStreetMap contributors'
  }).addTo(map);
  tiles.on("tileerror", function () { area.lastChild.textContent = "Map images could not load. Check GEOAPIFY_KEY in js/config.js."; });

  const points = [];
  for (const home of homes) {
    const point = await findPoint(home);
    if (version !== mapVersion) return;
    if (!point) continue;
    points.push(point);
    L.marker(point).addTo(map).bindPopup("<strong>" + formatPrice(home) + "</strong><br>" + safe(home.title) +
      '<br><a href="property-details.html?id=' + encodeURIComponent(home.id) + '">View details</a>');
  }
  map.invalidateSize();
  if (points.length) map.fitBounds(points, { padding: [30, 30], maxZoom: 15 });
}
