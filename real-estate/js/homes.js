// Property cards, search, details, favorites and comparison.
const NO_PHOTO = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#ccd3dc"/><text x="400" y="260" font-size="36" text-anchor="middle">No photo</text></svg>');
const PER_PAGE = 6;
let found = [];
let page = 1;
let mapOpen = false;
let timer = null;

function formatPrice(home) {
  if (!home.price) return "Price not listed";
  return "$" + home.price.toLocaleString("en-US") + (home.purpose === "rent" ? "/month" : "");
}
function facts(h) { return h.bedrooms + " beds, " + h.bathrooms + " baths, " + h.sqft + " sq ft"; }
function image(url, css) {
  return '<img class="' + css + '" src="' + safe(url || NO_PHOTO) + '" alt="Property photo" onerror="this.onerror=null;this.src=NO_PHOTO">';
}
function showCards(homes, area) {
  area.innerHTML = homes.map(function (h) {
    return '<div class="col-md-6 col-lg-4"><div class="card property-card h-100">' + image(h.photos[0], "card-img-top") +
      '<div class="card-body"><div class="price">' + formatPrice(h) + '</div><h3>' + safe(h.title) + '</h3><p class="mb-1">' +
      safe(h.city + ", " + h.state) + '</p><p>' + facts(h) + '</p><a class="btn btn-teal" href="property-details.html?id=' +
      encodeURIComponent(h.id) + '">View details</a></div></div></div>';
  }).join("") || "<p>No properties found.</p>";
}

// Buy and Rent pages
function showResults() {
  const min = Number(el("minPrice").value);
  const max = Number(el("maxPrice").value) || Infinity;
  const type = el("typeSelect").value;
  const order = el("sortSelect").value;
  const homes = found.filter(function (h) {
    return h.price >= min && h.price <= max && (!type || h.propertyType === type) &&
      h.bedrooms >= Number(el("bedSelect").value) && h.bathrooms >= Number(el("bathSelect").value);
  });
  if (order === "low") homes.sort(function (a, b) { return a.price - b.price; });
  if (order === "high") homes.sort(function (a, b) { return b.price - a.price; });
  if (order === "size") homes.sort(function (a, b) { return b.sqft - a.sqft; });
  const shown = homes.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  el("resultCount").textContent = "Homes found: " + homes.length;
  showCards(shown, el("resultList"));
  el("pagination").innerHTML = "";
  for (let i = 1; i <= Math.ceil(homes.length / PER_PAGE) && homes.length > PER_PAGE; i++) {
    const item = document.createElement("li");
    item.className = "page-item" + (i === page ? " active" : "");
    item.innerHTML = '<button class="page-link">' + i + "</button>";
    item.onclick = function () { page = i; showResults(); };
    el("pagination").appendChild(item);
  }
  if (mapOpen) showMap(shown, el("mapColumn"));
}
function setView(open) {
  mapOpen = open;
  el("mapColumn").classList.toggle("d-none", !open);
  el("listColumn").className = open ? "col-lg-7" : "col-12";
  el("resultArea").classList.toggle("with-map", open);
  el("mapButton").classList.toggle("active", open);
  el("listButton").classList.toggle("active", !open);
  showResults();
}
async function runSearch() {
  const max = Number(el("maxPrice").value);
  el("searchError").textContent = "";
  if (max && Number(el("minPrice").value) > max) { el("searchError").textContent = "Minimum price must be below maximum."; return; }
  el("suggestions").innerHTML = "";
  el("resultList").innerHTML = "<p>Loading homes…</p>";
  try {
    found = await searchHomes(el("locationInput").value.trim(), document.body.dataset.purpose);
    page = 1;
    showResults();
  } catch (e) {
    found = [];
    el("resultList").textContent = "Homes could not load: " + e.message;
  }
}

// Suggestions wait until typing stops, to save API calls.
function suggest() {
  clearTimeout(timer);
  el("suggestions").innerHTML = "";
  timer = setTimeout(async function () {
    const typed = el("locationInput").value.trim();
    if (typed.length < 3) return;
    try {
      const places = await getSuggestions(typed);
      if (typed !== el("locationInput").value.trim()) return;
      for (const place of places) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "list-group-item list-group-item-action";
        button.textContent = place;
        button.onclick = function () { el("locationInput").value = place; el("suggestions").innerHTML = ""; };
        el("suggestions").appendChild(button);
      }
    } catch (e) { el("searchError").textContent = "Suggestions could not load."; }
  }, 500);
}
async function showFeatured() {
  const list = el("featuredList");
  list.innerHTML = "<p>Loading homes…</p>";
  try {
    const sale = await searchHomes("", "buy");
    const rent = await searchHomes("", "rent");
    showCards(sale.slice(0, 3).concat(rent.slice(0, 3)), list);
  } catch (e) { list.textContent = "Homes could not load: " + e.message; }
}

// Favorites and compare
function savedIds(key) {
  const user = currentUser();
  return load(key, []).filter(function (x) { return user && x.userId === user.id; }).map(function (x) { return x.propertyId; });
}
function toggleSaved(key, id) {
  const userId = currentUser().id;
  const items = load(key, []);
  const others = items.filter(function (x) { return x.userId !== userId || x.propertyId !== id; });
  if (others.length === items.length) others.push({ userId: userId, propertyId: id });
  save(key, others);
}
function isBuyer() {
  if (!currentUser()) { goToLogin(); return false; }
  if (currentUser().role === "buyer") return true;
  el("actionMessage").textContent = "Only Buyer/Tenant accounts can do this.";
  return false;
}
function setupSaveButton(button, key, id, onText, offText, limit) {
  function label() { button.textContent = savedIds(key).includes(id) ? offText : onText; }
  button.onclick = function () {
    if (!isBuyer()) return;
    if (limit && !savedIds(key).includes(id) && savedIds(key).length >= limit) {
      el("actionMessage").textContent = "Compare 3 homes at most."; return;
    }
    toggleSaved(key, id);
    label();
    el("actionMessage").innerHTML = 'Saved. <a href="dashboard.html">Open dashboard</a>';
  };
  label();
}

// Details page
async function showDetails() {
  const area = el("details");
  area.innerHTML = "<p>Loading…</p>";
  let home;
  try { home = await getHome(param("id")); }
  catch (e) { area.textContent = "This property could not load: " + e.message; return; }
  if (!home.photos.length) {
    try { home.photos = (findList(await api("/property/photos", { property_id: home.id })) || []).map(photoUrl).filter(Boolean); }
    catch (e) { console.warn(e); }
  }
  const slides = (home.photos.length ? home.photos : [""]).map(function (url, i) {
    return '<div class="carousel-item' + (i ? "" : " active") + '">' + image(url, "d-block w-100 gallery-image") + "</div>";
  }).join("");
  area.innerHTML = '<div id="gallery" class="carousel slide"><div class="carousel-inner">' + slides + "</div>" +
    ["prev", "next"].map(function (d) {
      return '<button class="carousel-control-' + d + '" type="button" data-bs-target="#gallery" data-bs-slide="' + d + '" aria-label="' + d + '"><span class="carousel-control-' + d + '-icon"></span></button>';
    }).join("") + '</div><h1 class="mt-3">' + safe(home.title) + '</h1><div class="price">' + formatPrice(home) + "</div><p>" +
    safe(home.address + ", " + home.city + ", " + home.state + " " + home.zip) + "</p><p>" + facts(home) + "</p><p>" + safe(home.description) +
    '</p><button id="favoriteButton" class="btn btn-teal me-2"></button><button id="compareButton" class="btn btn-teal me-2"></button>' +
    '<a class="btn btn-teal" href="broker.html?id=' + encodeURIComponent(home.id) + '">Request broker help</a>' +
    '<form id="visitForm" class="input-group my-3"><input type="date" id="visitDate" class="form-control" aria-label="Visit date" required>' +
    '<button class="btn btn-teal">Request visit</button></form><p id="actionMessage" role="status"></p>' +
    '<h2>Location</h2><div id="detailMap"></div><h2 class="mt-4">Similar properties</h2><div id="similarList" class="row g-4"></div>';
  setupSaveButton(el("favoriteButton"), "favorites", home.id, "Favorite", "Remove favorite");
  setupSaveButton(el("compareButton"), "compareProperties", home.id, "Compare", "Remove from compare", 3);
  setupVisitForm(home);
  showMap([home], el("detailMap"));
  try {
    const data = await api("/property/similar_homes", { property_id: home.id });
    const similar = (findList(data) || []).slice(0, 6).map(function (raw) { return toHome(raw, home.purpose); });
    remember(similar);
    showCards(similar, el("similarList"));
  } catch (e) { el("similarList").textContent = "Similar homes are not available."; }
}

// Buyer dashboard
async function loadSaved(key) {
  const homes = [];
  for (const id of savedIds(key)) {
    try { homes.push(await getHome(id)); } catch (e) { console.warn(e); }
  }
  return homes;
}
async function showSavedHomes() {
  showCards(await loadSaved("favorites"), el("favoriteList"));
  const homes = await loadSaved("compareProperties");
  if (!homes.length) { el("compareArea").innerHTML = "<p>Open a home and press Compare.</p>"; return; }
  const rows = [["Home", "title"], ["Price", "price"], ["City", "city"], ["Type", "propertyType"], ["Bedrooms", "bedrooms"], ["Bathrooms", "bathrooms"], ["Sq ft", "sqft"]];
  el("compareArea").innerHTML = '<div class="table-responsive"><table class="table table-bordered bg-white">' + rows.map(function (row) {
    return "<tr><th>" + row[0] + "</th>" + homes.map(function (h) { return "<td>" + safe(row[1] === "price" ? formatPrice(h) : h[row[1]]) + "</td>"; }).join("") + "</tr>";
  }).join("") + "<tr><th></th>" + homes.map(function (h) {
    return '<td><button class="btn btn-sm btn-outline-danger" data-remove="' + safe(h.id) + '">Remove</button></td>';
  }).join("") + "</tr></table></div>";
  for (const button of el("compareArea").querySelectorAll("[data-remove]")) {
    button.onclick = function () { toggleSaved("compareProperties", button.dataset.remove); showSavedHomes(); };
  }
}
