// Storage, login and the shared menu.
function el(id) { return document.getElementById(id); }
function param(name) { return new URLSearchParams(location.search).get(name) || ""; }
function safe(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { alert("Your browser could not save data."); return false; }
}
function add(key, item) { const list = load(key, []); list.push(item); return save(key, list); }
function update(key, id, changes) {
  const list = load(key, []);
  for (const item of list) {
    if (item.id === id) { for (const name in changes) item[name] = changes[name]; }
  }
  save(key, list);
}
function getName(key, id) {
  const item = load(key, []).find(function (x) { return x.id === id; });
  return item ? item.name : "Not assigned";
}

function currentUser() { return load("currentUser", null); }
function dashboardPage(role) {
  if (role === "admin") return "admin.html";
  return role === "broker" ? "broker-dashboard.html" : "dashboard.html";
}
function goToLogin() {
  const page = location.pathname.split("/").pop() + location.search;
  location.href = "login.html?next=" + encodeURIComponent(page);
}
function requireRole(role) {
  const user = currentUser();
  if (!user) { goToLogin(); return false; }
  if (user.role === role) return true;
  document.querySelector("main").innerHTML = '<div class="alert alert-danger">Your account type cannot open this page.</div>';
  return false;
}
function signIn(user) {
  save("currentUser", { id: user.id, name: user.name, email: user.email, role: user.role });
  const next = param("next");
  location.href = /^[a-z-]+\.html(\?id=[\w-]+)?$/.test(next) ? next : dashboardPage(user.role);
}
function logout() { localStorage.removeItem("currentUser"); location.href = "index.html"; }
function login(event) {
  event.preventDefault();
  const email = el("loginEmail").value.trim().toLowerCase();
  const user = load("users", []).find(function (u) { return u.email === email && u.password === el("loginPassword").value; });
  if (user) signIn(user);
  else el("loginMessage").textContent = "Email or password is wrong.";
}
function register(event) {
  event.preventDefault();
  const user = { id: "u" + Date.now(), name: el("registerName").value.trim(), email: el("registerEmail").value.trim().toLowerCase(),
    password: el("registerPassword").value, role: el("registerRole").value };
  if (!user.name) { el("registerMessage").textContent = "Enter your name."; return; }
  if (load("users", []).some(function (u) { return u.email === user.email; })) {
    el("registerMessage").textContent = "That email already has an account."; return;
  }
  if (!add("users", user)) return;
  if (user.role === "broker") add("brokers", { id: "b" + Date.now(), userId: user.id, name: user.name, city: "" });
  signIn(user);
}

function showLayout() {
  const user = currentUser();
  const account = user
    ? '<a class="nav-link" href="' + dashboardPage(user.role) + '">My dashboard</a><button class="btn btn-link nav-link" onclick="logout()">Log out (' + safe(user.name) + ')</button>'
    : '<a class="nav-link" href="login.html">Log in</a>';
  el("navbar").innerHTML = '<nav class="navbar navbar-expand-md navbar-dark bg-navy"><div class="container">' +
    '<a class="navbar-brand" href="index.html">US Real Estate Platform</a>' +
    '<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu" aria-label="Menu"><span class="navbar-toggler-icon"></span></button>' +
    '<div class="collapse navbar-collapse" id="menu"><div class="navbar-nav ms-auto"><a class="nav-link" href="buy.html">Buy</a>' +
    '<a class="nav-link" href="rent.html">Rent</a><a class="nav-link" href="broker.html">Broker help</a>' + account + '</div></div></div></nav>';
  el("footer").innerHTML = '<footer class="bg-navy py-4 mt-5"><div class="container small">Demo website. Accounts and requests stay in this browser.</div></footer>';
}
