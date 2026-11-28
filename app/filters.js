// Deal Scout — filtering, sorting and the deal score. One job: turn the raw deal
// list plus a filter state into the ordered list the page shows. No DOM here,
// so the logic can be read and tested on its own.

export const CATEGORIES = ["Audio", "TVs", "Laptops", "Phones", "Gaming", "Kitchen & Home", "Smart Home"];
export const STORES = ["Amazon", "Best Buy", "Walmart", "Target"];

export const VERDICT_LABEL = {
  low: "All-time low",
  strong: "Strong deal",
  good: "Good deal",
  routine: "Routine sale",
};

// How much cheaper, in percent, rounded to a whole number.
export function percentOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

// Dollars saved, to the cent.
export function saved(d) {
  return Math.round((d.was - d.price) * 100) / 100;
}

// The deal score decides the default order ("Best deals first"). It rewards a
// big percentage cut, a record low, and a large dollar saving — so a 68%-off TV
// and a $100-off all-time-low earbud both rise, while a 9%-off bundle stays low.
export function dealScore(d) {
  let score = percentOff(d);
  if (d.verdict === "low") score += 15;
  if (saved(d) >= 500) score += 5;
  else if (saved(d) >= 100) score += 2;
  return score;
}

// The filter state the page carries. Empty strings mean "any".
export function emptyState() {
  return { q: "", cat: "", store: "", min: 0, sort: "best" };
}

// Read the initial state from the hash, so a filtered view is a shareable link:
// #/?q=airpods&cat=Audio&store=Amazon&min=40&sort=best
export function stateFromHash(hash) {
  const state = emptyState();
  const query = (hash || "").replace(/^#\/?/, "");
  if (!query.startsWith("?")) return state;
  const params = new URLSearchParams(query.slice(1));
  state.q = (params.get("q") || "").slice(0, 80);
  if (CATEGORIES.includes(params.get("cat") || "")) state.cat = params.get("cat");
  if (STORES.includes(params.get("store") || "")) state.store = params.get("store");
  const min = Number(params.get("min"));
  if ([0, 20, 40, 50].includes(min)) state.min = min;
  if (["best", "pct", "saved", "price", "az"].includes(params.get("sort") || "")) state.sort = params.get("sort");
  return state;
}

// Write the state back to the hash (without the deal route).
export function stateToHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.cat) params.set("cat", state.cat);
  if (state.store) params.set("store", state.store);
  if (state.min) params.set("min", String(state.min));
  if (state.sort && state.sort !== "best") params.set("sort", state.sort);
  const text = params.toString();
  return text ? `#/?${text}` : "#/";
}

// Apply search + filters, then sort. Returns a new array; the input is untouched.
export function applyFilters(all, state) {
  const q = state.q.trim().toLowerCase();
  const shown = all.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.min && percentOff(d) < state.min) return false;
    return true;
  });
  return sortDeals(shown, state.sort);
}

export function sortDeals(list, sort) {
  const copy = [...list];
  switch (sort) {
    case "pct":
      copy.sort((a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a));
      break;
    case "saved":
      copy.sort((a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a));
      break;
    case "price":
      copy.sort((a, b) => a.price - b.price || percentOff(b) - percentOff(a));
      break;
    case "az":
      copy.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case "best":
    default:
      copy.sort((a, b) => dealScore(b) - dealScore(a) || saved(b) - saved(a));
      break;
  }
  return copy;
}

// Counts for the filter chips: how many deals each category and store holds.
export function counts(all) {
  const byCat = {};
  const byStore = {};
  for (const d of all) {
    byCat[d.category] = (byCat[d.category] || 0) + 1;
    byStore[d.store] = (byStore[d.store] || 0) + 1;
  }
  return { byCat, byStore };
}
