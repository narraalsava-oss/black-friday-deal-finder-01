// Deal Scout — routing and wiring. Two routes, on the hash so the site works
// from plain static files with no server-side routing:
//
//   #/                 the finder, with filters (state also lives in the hash)
//   #/deal/<id>        one deal, with its verdict and cross-store comparison
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import { applyFilters, emptyState, stateFromHash, stateToHash } from "./filters.js";
import { dealCard, dealPage, listPage, missingPage } from "./views.js";

const app = document.getElementById("app");
let state = emptyState();

function renderList() {
  const shown = applyFilters(deals, state);
  app.innerHTML = listPage(shown, state, deals);
  wireControls();
  document.title = "Deal Scout — Black Friday 2026, checked deals";
}

function renderDeal(id) {
  const found = deals.find((d) => d.id === id);
  document.title = `${found ? found.title : "Not found"} | Deal Scout`;
  app.innerHTML = found ? dealPage(found, deals) : missingPage();
  window.scrollTo(0, 0);
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?#]+)/);
  if (match) {
    renderDeal(decodeURIComponent(match[1]));
  } else {
    state = stateFromHash(location.hash);
    renderList();
    window.scrollTo(0, 0);
  }
  window.__shotReady = true;
}

// Re-render only the deal grid and the count line, so typing in the search
// box never loses focus and the page never jumps.
function refreshGrid() {
  const shown = applyFilters(deals, state);
  const grid = app.querySelector(".grid");
  const count = app.querySelector(".count");
  if (!grid || !count) return;
  grid.innerHTML = shown.length === 0
    ? `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a>.</p>`
    : shown.map(dealCard).join("");
  count.textContent = `${shown.length} of ${deals.length} deals${state.store ? ` at ${state.store}` : ""}${state.cat ? ` in ${state.cat}` : ""}${state.min ? `, ${state.min}% off or more` : ""}${state.q ? `, matching “${state.q}”` : ""}.`;
  history.replaceState(null, "", stateToHash(state));
}

function wireControls() {
  const form = app.querySelector("#controls");
  if (!form) return;
  const search = form.querySelector('input[name="q"]');
  const store = form.querySelector('select[name="store"]');
  const min = form.querySelector('select[name="min"]');
  const sort = form.querySelector('select[name="sort"]');
  search.addEventListener("input", () => {
    state.q = search.value;
    refreshGrid();
  });
  store.addEventListener("change", () => {
    state.store = store.value;
    refreshGrid();
  });
  min.addEventListener("change", () => {
    state.min = Number(min.value);
    refreshGrid();
  });
  sort.addEventListener("change", () => {
    state.sort = sort.value;
    refreshGrid();
  });
  for (const chip of app.querySelectorAll(".chip")) {
    chip.addEventListener("click", () => {
      state.cat = chip.dataset.cat;
      for (const c of app.querySelectorAll(".chip")) c.classList.toggle("on", c === chip);
      refreshGrid();
    });
  }
}

window.addEventListener("hashchange", render);
render();
