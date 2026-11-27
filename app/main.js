// A deal finder: every deal and a page for each, on hash routes. The deals live
// in data.js, so the site needs no network to show them; each deal links out to
// its store. Search and the category / store / discount filters and the sort
// order all work live, with the result count kept up to date.
//
//   #/            the board: search, filters, sort, deal cards
//   #/deal/<id>   one deal, with its verdict and where its price was seen
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { CHECKED_AT, deals } from "./data.js";
import { deal, list, missing, percentOff, rows, saved } from "./views.js";

const app = document.getElementById("app");
const footerNote = document.getElementById("checked-note");
if (footerNote) {
  footerNote.textContent = `All ${deals.length} prices checked ${new Date(CHECKED_AT).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC, from the source each deal names.`;
}

const state = { q: "", category: "", store: "", minDisc: 0, sort: "pct" };

function applyFilters() {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter((d) => {
    if (state.category && d.category !== state.category) return false;
    if (state.store && d.store !== state.store) return false;
    if (percentOff(d) < state.minDisc) return false;
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (state.sort === "pct") shown.sort((a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a));
  else if (state.sort === "saved") shown.sort((a, b) => saved(b) - saved(a));
  else if (state.sort === "price") shown.sort((a, b) => a.price - b.price);
  else shown.sort((a, b) => a.title.localeCompare(b.title));
  return shown;
}

function bindControls() {
  const q = app.querySelector("#q");
  const category = app.querySelector("#category");
  const store = app.querySelector("#store");
  const mindisc = app.querySelector("#mindisc");
  const sort = app.querySelector("#sort");
  const count = app.querySelector("#count");
  const listEl = app.querySelector("#deal-list");

  const refresh = () => {
    const shown = applyFilters();
    listEl.innerHTML = rows(shown);
    const sortLabel = { pct: "biggest discount first", saved: "biggest saving first", price: "lowest price first", az: "A to Z" }[state.sort];
    count.textContent =
      shown.length === deals.length
        ? `Showing all ${deals.length} deals, ${sortLabel}.`
        : `Showing ${shown.length} of ${deals.length} deals, ${sortLabel}.`;
    const clear = app.querySelector("#clear-filters");
    if (clear) {
      clear.addEventListener("click", () => {
        state.q = "";
        state.category = "";
        state.store = "";
        state.minDisc = 0;
        state.sort = "pct";
        render();
      });
    }
  };

  q.addEventListener("input", () => {
    state.q = q.value;
    refresh();
  });
  category.addEventListener("change", () => {
    state.category = category.value;
    refresh();
  });
  store.addEventListener("change", () => {
    state.store = store.value;
    refresh();
  });
  mindisc.addEventListener("change", () => {
    state.minDisc = Number(mindisc.value);
    refresh();
  });
  sort.addEventListener("change", () => {
    state.sort = sort.value;
    refresh();
  });
  refresh();
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | FridayFindr`;
    if (found) {
      const related = deals.filter((d) => d.category === found.category);
      app.innerHTML = deal(found, related);
    } else {
      app.innerHTML = missing();
    }
  } else {
    document.title = "FridayFindr — real Black Friday deals, checked today";
    app.innerHTML = list(deals, state);
    bindControls();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
