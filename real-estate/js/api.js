// Realtor API requests.
async function api(path, params) {
  const url = "https://" + API_HOST + path + "?" + new URLSearchParams(params);
  const response = await fetch(url, { headers: { "X-RapidAPI-Key": API_KEY, "X-RapidAPI-Host": API_HOST } });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error || data.message || "Request failed (" + response.status + ")");
  return data;
}

// Finds the first list inside a response.
function findList(data, depth) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object" || depth > 3) return null;
  const first = ["properties", "results", "listings", "autocomplete", "data"];
  for (const key of first.concat(Object.keys(data))) {
    const list = findList(data[key], (depth || 0) + 1);
    if (list) return list;
  }
  return null;
}

function photoUrl(p) {
  const url = typeof p === "string" ? p : p && (p.href || p.url);
  return url || "";
}

function typeName(type) {
  const text = String(type || "").toLowerCase();
  if (text.includes("town")) return "Townhouse";
  if (text.includes("condo") || text.includes("coop")) return "Condo";
  if (text.includes("apartment")) return "Apartment";
  if (text.includes("single") || text.includes("house")) return "House";
  return "Other";
}

// Turns one API record into the shape the site uses.
function toHome(raw, purpose) {
  const place = raw.location || {};
  const address = place.address || raw.address || {};
  const info = typeof raw.description === "object" && raw.description ? raw.description : raw;
  const point = address.coordinate || place.coordinate || raw.coordinates || raw;
  const line = typeof address === "string" ? address : address.line || "";
  let photos = (raw.photos || []).map(photoUrl).filter(Boolean);
  if (!photos.length && photoUrl(raw.primary_photo)) photos = [photoUrl(raw.primary_photo)];
  return {
    id: String(raw.property_id || raw.id || raw.listing_id || ""),
    title: line || "Property",
    address: line,
    city: address.city || raw.city || "",
    state: address.state_code || raw.state_code || "",
    zip: address.postal_code || raw.postal_code || "",
    price: Number(raw.list_price || raw.list_price_min || raw.price || 0),
    bedrooms: Number(info.beds || info.beds_min || 0),
    bathrooms: Number(info.baths || info.baths_consolidated || info.baths_min || 0),
    sqft: Number(info.sqft || info.sqft_min || 0),
    propertyType: typeName(info.type || raw.prop_type),
    description: info.text || (typeof raw.description === "string" ? raw.description : ""),
    purpose: purpose || (raw.status === "for_rent" ? "rent" : "buy"),
    photos: photos,
    latitude: point.lat || point.latitude || null,
    longitude: point.lon || point.lng || point.longitude || null
  };
}

// Remembers recent homes, so details still work if a response is incomplete.
function remember(homes) {
  const saved = load("homeCache", {});
  for (const home of homes) saved[home.id] = home;
  const ids = Object.keys(saved);
  while (ids.length > 200) delete saved[ids.shift()];
  save("homeCache", saved);
}


async function searchHomes(place, purpose) {
  const path = purpose === "rent" ? "/search/forrent" : "/search/forsale";
  const data = await api(path, { location: place || DEFAULT_LOCATION, page: 1, limit: 48 });
  const homes = (findList(data) || []).map(function (raw) { return toHome(raw, purpose); });
  remember(homes);
  return homes;
}


async function getHome(id) {
  const old = load("homeCache", {})[id];
  try {
    let data = await api("/property/details", { property_id: id });
    for (const key of ["data", "home", "property", "property_details"]) {
      if (data[key]) data = data[key];
    }
    const home = toHome(data, old && old.purpose);
    home.id = id;
    if (old) {
      for (const key in old) {
        const empty = !home[key] || home[key].length === 0 || home[key] === "Property" || home[key] === "Other";
        if (empty) home[key] = old[key];
      }
    }
    if (!home.price && !home.address) throw new Error("Property not found");
    remember([home]);
    return home;
  } catch (e) {
    if (old) return old;
    throw e;
  }
}

async function getSuggestions(text) {
  const list = findList(await api("/suggestion", { location: text })) || [];
  return list.map(function (item) {
    if (typeof item === "string") return item;
    if (item.area_type === "postal_code") return item.postal_code;
    if (item.city) return item.city + ", " + item.state_code;
    return item.label || item.name || "";
  }).filter(function (name, i, all) { return name && all.indexOf(name) === i; }).slice(0, 6);
}
