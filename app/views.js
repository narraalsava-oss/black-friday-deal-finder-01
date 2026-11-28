// Deal Scout — HTML for every page, built from the deal data. Every value is
// escaped before it goes into the page. The list page is the whole finder:
// stats, search, filters and the deal grid. The deal page adds the verdict
// evidence and the cross-store comparison.

import { CATEGORIES, STORES, VERDICT_LABEL, counts, percentOff, saved, dealScore } from "./filters.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const day = (iso) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function verdictBadge(d) {
  return `<span class="badge badge-${d.verdict}">${escape(VERDICT_LABEL[d.verdict])}</span>`;
}

function priceLine(d) {
  return `<p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
<p class="save">You save ${usd(saved(d))}</p>`;
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top">${verdictBadge(d)}<span class="score" title="Deal score">Score ${dealScore(d)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
  ${priceLine(d)}
  <p class="checked">Checked ${day(d.checked)} &middot; ${escape(d.source)}</p>
  <p class="go"><a class="btn" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} &nearr;</a></p>
</article>`;
}

function optionList(values, current, allLabel) {
  return `<option value="">${escape(allLabel)}</option>` +
    values.map((v) => `<option value="${escape(v)}"${v === current ? " selected" : ""}>${escape(v)}</option>`).join("");
}

export function listPage(shown, state, all) {
  const { byCat, byStore } = counts(all);
  const lows = all.filter((d) => d.verdict === "low").length;
  const best = Math.max(...all.map((d) => percentOff(d)));
  const totalSaved = all.reduce((sum, d) => sum + saved(d), 0);
  const chips = CATEGORIES.map(
    (c) => `<button type="button" class="chip${state.cat === c ? " on" : ""}" data-cat="${escape(c)}">${escape(c)} (${byCat[c] || 0})</button>`,
  ).join("");
  const cards = shown.length === 0
    ? `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a>.</p>`
    : shown.map(dealCard).join("");
  return `<section class="hero">
  <p class="kicker">Black Friday &middot; Cyber Monday &middot; 2026</p>
  <h1>Real deals, checked today.</h1>
  <p class="lede">Every price was read at its store on 28 November 2026. No inflated &ldquo;was&rdquo; prices, no invented listings — and an honest verdict on each deal.</p>
  <dl class="stats">
    <div><dt>Deals checked</dt><dd>${all.length}</dd></div>
    <div><dt>All-time lows</dt><dd>${lows}</dd></div>
    <div><dt>Biggest cut</dt><dd>${best}% off</dd></div>
    <div><dt>Total you could save</dt><dd>${usd(totalSaved)}</dd></div>
  </dl>
</section>
<form class="controls" id="controls" action="#/" onsubmit="return false">
  <label class="search">Search deals <input type="search" name="q" value="${escape(state.q)}" placeholder="Try &quot;airpods&quot;, &quot;OLED&quot;, &quot;dyson&quot;&hellip;" autocomplete="off"></label>
  <label>Store <select name="store">${optionList(STORES, state.store, "All stores")}</select></label>
  <label>Min. discount <select name="min">
    <option value="0"${state.min === 0 ? " selected" : ""}>Any discount</option>
    <option value="20"${state.min === 20 ? " selected" : ""}>20% off or more</option>
    <option value="40"${state.min === 40 ? " selected" : ""}>40% off or more</option>
    <option value="50"${state.min === 50 ? " selected" : ""}>50% off or more</option>
  </select></label>
  <label>Sort <select name="sort">
    <option value="best"${state.sort === "best" ? " selected" : ""}>Best deals first</option>
    <option value="pct"${state.sort === "pct" ? " selected" : ""}>Biggest % off</option>
    <option value="saved"${state.sort === "saved" ? " selected" : ""}>Biggest $ saved</option>
    <option value="price"${state.sort === "price" ? " selected" : ""}>Lowest price</option>
    <option value="az"${state.sort === "az" ? " selected" : ""}>A to Z</option>
  </select></label>
</form>
<div class="chips" role="group" aria-label="Filter by category">
  <button type="button" class="chip${state.cat === "" ? " on" : ""}" data-cat="">All (${all.length})</button>
  ${chips}
</div>
<p class="count" aria-live="polite">${shown.length} of ${all.length} deals${state.store ? ` at ${escape(state.store)}` : ""}${state.cat ? ` in ${escape(state.cat)}` : ""}${state.min ? `, ${state.min}% off or more` : ""}${state.q ? `, matching &ldquo;${escape(state.q)}&rdquo;` : ""}.</p>
<div class="grid">${cards}</div>
<section class="how">
  <h2>How a verdict is earned</h2>
  <ul>
    <li><span class="badge badge-low">All-time low</span> — a source says it is the lowest price ever for that product.</li>
    <li><span class="badge badge-strong">Strong deal</span> — 40% off or more, or a very large dollar saving.</li>
    <li><span class="badge badge-good">Good deal</span> — 20–39% off, a solid cut.</li>
    <li><span class="badge badge-routine">Routine sale</span> — under 20% off. Still a saving, not a bargain — we say so.</li>
  </ul>
  <p>Prices are the retailers' listed prices as reported by the named roundups on 28 November 2026. Sales end at different times (Best Buy's Black Friday sale ends 28 Nov; Amazon runs to Cyber Monday, 30 Nov; Walmart and Target to 29 Nov), and prices can move — confirm at checkout.</p>
</section>`;
}

export function dealPage(d, all) {
  const others = (d.also || []).map((a) => ({ ...a, was: d.was }));
  const cheapest = others.length ? Math.min(d.price, ...others.map((a) => a.price)) : d.price;
  const compare = others.length
    ? `<h2>Same product, other stores</h2>
<table class="compare">
  <thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th><th></th></tr></thead>
  <tbody>
    <tr class="${d.price === cheapest ? "cheapest" : ""}"><td>${escape(d.store)}</td><td><strong>${usd(d.price)}</strong></td><td><s>${usd(d.was)}</s></td><td>${percentOff(d)}%</td><td>${d.price === cheapest ? "Cheapest" : ""}</td></tr>
    ${others.map((a) => `<tr class="${a.price === cheapest ? "cheapest" : ""}"><td>${escape(a.store)}</td><td><strong>${usd(a.price)}</strong></td><td><s>${usd(a.was)}</s></td><td>${percentOff({ price: a.price, was: a.was })}%</td><td>${a.price === cheapest ? "Cheapest" : ""}</td></tr>`).join("")}
  </tbody>
</table>
<p class="note">Prices at the other stores were verified in the same roundups on the same day. The cheapest row is the one to buy — unless a store charges for shipping or is out of stock.</p>`
    : `<p class="note">No other store had a verified price for this product today.</p>`;
  const siblings = all.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 4);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top">${verdictBadge(d)}<span class="score">Score ${dealScore(d)}</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
  ${priceLine(d)}
  <p class="evidence"><strong>Why this verdict:</strong> ${escape(d.evidence)}</p>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off — you save ${usd(saved(d))}</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Price read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p class="go"><a class="btn btn-big" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} &nearr;</a></p>
  ${compare}
  ${siblings.length ? `<h2>More in ${escape(d.category)}</h2><div class="grid grid-small">${siblings.map(dealCard).join("")}</div>` : ""}
</article>`;
}

export function missingPage() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
