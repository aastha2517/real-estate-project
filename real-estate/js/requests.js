// Broker requests, visits, feedback, admin, and page start-up.
const REQUEST_STATUSES = ["Pending", "Assigned", "Reviewing Requirements", "Properties Recommended", "Visit Requested", "Visit Scheduled", "Completed", "Cancelled"];
const VISIT_STATUSES = ["Requested", "Scheduled", "Completed", "Cancelled"];

function options(choices, selected) {
  return choices.map(function (c) {
    const value = Array.isArray(c) ? c[0] : c;
    const label = Array.isArray(c) ? c[1] : c;
    return '<option value="' + safe(value) + '"' + (value === selected ? " selected" : "") + ">" + safe(label) + "</option>";
  }).join("");
}
function box(area, html) {
  const div = document.createElement("div");
  div.className = "bg-white p-3 rounded mb-2";
  div.innerHTML = html;
  area.appendChild(div);
  return div;
}
function describe(r) {
  return "<strong>" + safe((r.purpose === "rent" ? "Rent in " : "Buy in ") + r.location) + "</strong><div>Budget: $" +
    Number(r.budget).toLocaleString("en-US") + ". " + safe(r.message) + "</div>";
}

// Picks the broker who has the fewest requests.
function assignBroker() {
  const requests = load("assistanceRequests", []);
  function count(b) { return requests.filter(function (r) { return r.brokerId === b.id; }).length; }
  return load("brokers", []).sort(function (a, b) { return count(a) - count(b); })[0];
}
function createRequest(purpose, place, budget, message, status) {
  const broker = assignBroker();
  const request = { id: "r" + Date.now(), userId: currentUser().id, brokerId: broker ? broker.id : "", purpose: purpose,
    location: place, budget: budget, message: message, status: broker ? status : "Pending" };
  return add("assistanceRequests", request) ? request : null;
}
function sendHelp(event) {
  event.preventDefault();
  if (!currentUser()) { goToLogin(); return; }
  if (currentUser().role !== "buyer") { el("helpResult").textContent = "Only Buyer/Tenant accounts can send requests."; return; }
  const request = createRequest(el("helpPurpose").value, el("helpLocation").value, el("helpBudget").value, el("helpMessage").value, "Assigned");
  if (!request) return;
  event.target.reset();
  el("helpResult").textContent = request.brokerId ? "Request sent to " + getName("brokers", request.brokerId) + "." : "Request saved. No broker is registered yet.";
}
function setupVisitForm(home) {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  el("visitDate").min = today.toISOString().slice(0, 10);
  el("visitForm").onsubmit = function (event) {
    event.preventDefault();
    if (!isBuyer()) return;
    const r = createRequest(home.purpose, home.city + ", " + home.state, home.price, "Visit for " + home.title, "Visit Requested");
    if (r && add("appointments", { id: "a" + Date.now(), requestId: r.id, userId: r.userId, brokerId: r.brokerId,
      propertyId: home.id, title: home.title, date: el("visitDate").value, status: "Requested" })) {
      el("actionMessage").textContent = "Visit requested. Track it in My dashboard.";
    }
  };
}
function showVisits(visits, area, canEdit) {
  area.innerHTML = visits.length ? "" : "<p>No visits yet.</p>";
  const statusFor = { Requested: "Visit Requested", Scheduled: "Visit Scheduled", Completed: "Completed", Cancelled: "Cancelled" };
  for (const v of visits) {
    const row = box(area, "<strong>" + safe(v.title) + "</strong><div>" + safe(getName("users", v.userId) + ", " + v.date + ", " + v.status) + "</div>" +
      (canEdit ? '<input type="date" class="form-control my-2" aria-label="Visit date" value="' + safe(v.date) + '"><select class="form-select" aria-label="Visit status">' + options(VISIT_STATUSES, v.status) + "</select>" : ""));
    if (!canEdit) continue;
    row.querySelector("input").onchange = function (e) { update("appointments", v.id, { date: e.target.value }); };
    row.querySelector("select").onchange = function (e) {
      update("appointments", v.id, { status: e.target.value });
      update("assistanceRequests", v.requestId, { status: statusFor[e.target.value] });
    };
  }
}

function showBuyerActivity() {
  const id = currentUser().id;
  function mine(x) { return x.userId === id; }
  const area = el("userRequests");
  const requests = load("assistanceRequests", []).filter(mine);
  area.innerHTML = requests.length ? "" : "<p>No requests yet.</p>";
  for (const r of requests) {
    const links = load("recommendations", []).filter(function (x) { return x.requestId === r.id; }).map(function (x) {
      return '<a class="me-3" href="property-details.html?id=' + encodeURIComponent(x.propertyId) + '">' + safe(x.title) + "</a>";
    }).join("");
    box(area, describe(r) + "<div>Broker: " + safe(getName("brokers", r.brokerId)) + ". Status: " + safe(r.status) + "</div>" + links);
  }
  showVisits(load("appointments", []).filter(mine), el("userVisits"), false);
}
function sendFeedback(event) {
  event.preventDefault();
  if (add("feedback", { id: "f" + Date.now(), userId: currentUser().id, rating: el("feedbackRating").value, text: el("feedbackText").value })) {
    event.target.reset();
    el("feedbackResult").textContent = "Thank you. Your feedback was saved.";
  }
}

async function showBrokerPage() {
  const me = load("brokers", []).find(function (b) { return b.userId === currentUser().id; });
  function mine(x) { return me && x.brokerId === me.id; }
  showVisits(load("appointments", []).filter(mine), el("brokerVisits"), true);
  const requests = load("assistanceRequests", []).filter(mine);
  el("brokerRequests").innerHTML = requests.length ? "" : "<p>No requests assigned to you yet.</p>";
  for (const r of requests) {
    const sent = load("recommendations", []).filter(function (x) { return x.requestId === r.id; });
    const card = box(el("brokerRequests"), describe(r) + "<div>Customer: " + safe(getName("users", r.userId)) + "</div><div>Recommended: " +
      safe(sent.map(function (x) { return x.title; }).join(", ") || "none") + '</div><select class="form-select my-2" aria-label="Status">' +
      options(REQUEST_STATUSES, r.status) + '</select><button class="btn btn-teal">Find matching homes</button><select class="form-select mt-2 d-none" aria-label="Recommend a home"></select>');
    const selects = card.querySelectorAll("select");
    const button = card.querySelector("button");
    selects[0].onchange = function () { update("assistanceRequests", r.id, { status: selects[0].value }); };
    button.onclick = async function () {
      button.textContent = "Searching…";
      try {
        const homes = (await searchHomes(r.location, r.purpose)).filter(function (h) { return h.price <= r.budget; });
        selects[1].innerHTML = options([["", homes.length ? "Choose a home" : "No homes within budget"]].concat(homes.map(function (h) { return [h.id, h.title + " (" + formatPrice(h) + ")"]; })), "");
        selects[1].classList.remove("d-none");
        button.textContent = "Find matching homes";
        selects[1].onchange = function () {
          const home = homes.find(function (h) { return h.id === selects[1].value; });
          if (!home || sent.some(function (x) { return x.propertyId === home.id; })) return;
          add("recommendations", { id: "m" + Date.now(), requestId: r.id, propertyId: home.id, title: home.title });
          update("assistanceRequests", r.id, { status: "Properties Recommended" });
          showBrokerPage();
        };
      } catch (e) { button.textContent = "Search failed. Try again"; }
    };
  }
}

function showAdmin() {
  const users = load("users", []);
  const brokers = load("brokers", []);
  const requests = load("assistanceRequests", []);
  const visits = load("appointments", []);
  const feedback = load("feedback", []);
  function list(lines) {
    return '<ul class="list-group">' + (lines.map(function (t) { return '<li class="list-group-item">' + safe(t) + "</li>"; }).join("") || '<li class="list-group-item">Nothing yet.</li>') + "</ul>";
  }
  el("adminStats").innerHTML = [["Users", users], ["Brokers", brokers], ["Requests", requests], ["Visits", visits], ["Feedback", feedback]].map(function (s) {
    return '<div class="col-6 col-md"><div class="step"><div class="price">' + s[1].length + "</div>" + s[0] + "</div></div>";
  }).join("");
  el("adminUsers").innerHTML = list(users.map(function (u) { return u.name + ", " + u.email + ", " + u.role; }));
  el("adminBrokers").innerHTML = list(brokers.map(function (b) { return b.name; }));
  el("adminFeedback").innerHTML = list(feedback.map(function (f) { return getName("users", f.userId) + ", " + f.rating + "/5: " + f.text; }));
  el("adminRequests").innerHTML = "";
  for (const r of requests) {
    const row = box(el("adminRequests"), describe(r) + "<div>Customer: " + safe(getName("users", r.userId) + ". Status: " + r.status) +
      '</div><select class="form-select mt-2" aria-label="Assign broker">' + options([["", "Not assigned"]].concat(brokers.map(function (b) { return [b.id, b.name]; })), r.brokerId) + "</select>");
    row.querySelector("select").onchange = function (e) {
      const brokerId = e.target.value;
      update("assistanceRequests", r.id, { brokerId: brokerId, status: brokerId ? "Assigned" : "Pending" });
      for (const v of visits) { if (v.requestId === r.id) update("appointments", v.id, { brokerId: brokerId }); }
      showAdmin();
    };
  }
  showVisits(visits, el("adminVisits"), true);
}

// Runs only the parts that exist on the current page.
showLayout();
if (el("loginForm")) { el("loginForm").onsubmit = login; el("registerForm").onsubmit = register; }
if (el("locationInput")) el("locationInput").oninput = suggest;
if (el("searchForm")) {
  el("searchForm").onsubmit = function (e) {
    e.preventDefault();
    const purpose = document.querySelector("input[name=purpose]:checked").value;
    location.href = purpose + ".html?location=" + encodeURIComponent(el("locationInput").value.trim());
  };
  showFeatured();
}
if (el("filterForm")) {
  el("locationInput").value = param("location") || DEFAULT_LOCATION;
  el("filterForm").onsubmit = function (e) { e.preventDefault(); runSearch(); };
  el("clearButton").onclick = function () { el("filterForm").reset(); el("locationInput").value = DEFAULT_LOCATION; runSearch(); };
  el("listButton").onclick = function () { setView(false); };
  el("mapButton").onclick = function () { setView(true); };
  runSearch();
}
if (el("details")) showDetails();
if (el("helpForm")) {
  el("helpForm").onsubmit = sendHelp;
  if (param("id")) {
    getHome(param("id")).then(function (h) {
      el("helpPurpose").value = h.purpose;
      el("helpLocation").value = h.city + ", " + h.state;
      el("helpBudget").value = h.price;
    }).catch(console.warn);
  }
}
if (el("compareArea") && requireRole("buyer")) {
  showBuyerActivity();
  showSavedHomes();
  el("feedbackForm").onsubmit = sendFeedback;
}
if (el("brokerRequests") && requireRole("broker")) showBrokerPage();
if (el("adminStats") && requireRole("admin")) showAdmin();
