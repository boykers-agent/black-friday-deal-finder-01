// HTML for every page, built from the deal data. Every value is escaped before
// it goes into the page, so a deal's text can never break the markup.
//
// The "is it really a deal?" signal is the verdict: it reads only the discount
// the deal's own numbers give, and says so in plain words on the card and on
// the deal's page. A note is shown only where the source that reported the
// price said it (for example a lowest price ever).

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) =>
  `$${Number(n).toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => d.was - d.price;

export function verdict(d) {
  const pct = percentOff(d);
  if (pct >= 50) return { label: "Standout deal", cls: "v-standout", why: `${pct}% off — half price or better, the deepest cut on this board.` };
  if (pct >= 40) return { label: "Great deal", cls: "v-great", why: `${pct}% off — a steep cut, well past a routine sale.` };
  if (pct >= 25) return { label: "Good deal", cls: "v-good", why: `${pct}% off — a solid saving on the usual price.` };
  return { label: "Modest saving", cls: "v-modest", why: `Only ${pct}% off — worth it if you already wanted it, not a doorbuster.` };
}

const day = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }) + " UTC";

const storeClass = (store) =>
  "store-" + store.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function categories(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function stores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function stats(deals) {
  const totalSaved = deals.reduce((sum, d) => sum + saved(d), 0);
  const best = deals.reduce((a, b) => (percentOff(b) > percentOff(a) ? b : a), deals[0]);
  return {
    count: deals.length,
    storeCount: stores(deals).length,
    categoryCount: categories(deals).length,
    totalSaved,
    best,
  };
}

function card(d) {
  const v = verdict(d);
  return `<article class="card">
  <div class="card-top"><span class="pill ${v.cls}">${escape(v.label)}</span><span class="off">${percentOff(d)}% off</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="meta"><span class="store ${storeClass(d.store)}">${escape(d.store)}</span> · ${escape(d.category)}</p>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s></p>
  <p class="save">You save ${usd(saved(d))}</p>
  ${d.note ? `<p class="note">${escape(d.note)}</p>` : ""}
  <p class="card-links"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} ↗</a>
  <a class="details" href="#/deal/${encodeURIComponent(d.id)}">Details →</a></p>
  <p class="checked">Checked ${day(d.checked)}</p>
</article>`;
}

export function rows(deals) {
  if (deals.length === 0)
    return `<li class="empty">No deal matches those filters. <button type="button" id="clear-filters">Clear the filters</button></li>`;
  return deals.map((d) => `<li>${card(d)}</li>`).join("");
}

export function list(deals, state) {
  const s = stats(deals);
  const cats = categories(deals);
  const sts = stores(deals);
  const catOptions = cats
    .map((c) => `<option value="${escape(c)}"${state.category === c ? " selected" : ""}>${escape(c)}</option>`)
    .join("");
  const storeOptions = sts
    .map((st) => `<option value="${escape(st)}"${state.store === st ? " selected" : ""}>${escape(st)}</option>`)
    .join("");
  return `<section class="hero">
  <p class="kicker">Black Friday 2026 · live today, 27 November</p>
  <h1>Real deals, checked today.</h1>
  <p class="lede">Every price below was checked against the store or the deals source that
  reported it on Black Friday itself — sale price, usual price and the time it was
  checked, so you can tell at a glance whether a deal is really a deal.</p>
  <ul class="statbar">
    <li><strong>${s.count}</strong> deals checked</li>
    <li><strong>${s.storeCount}</strong> stores</li>
    <li><strong>${s.categoryCount}</strong> categories</li>
    <li><strong>${usd(s.totalSaved)}</strong> total savings</li>
    <li><strong>${percentOff(s.best)}% off</strong> deepest cut</li>
  </ul>
</section>
<section class="controls" aria-label="Find a deal">
  <label>Search <input type="search" id="q" value="${escape(state.q)}" placeholder="Try “headphones”, “LEGO”, “TV”…" autocomplete="off"></label>
  <label>Category
    <select id="category"><option value="">All categories</option>${catOptions}</select></label>
  <label>Store
    <select id="store"><option value="">All stores</option>${storeOptions}</select></label>
  <label>Discount
    <select id="mindisc">
      <option value="0"${state.minDisc === 0 ? " selected" : ""}>Any discount</option>
      <option value="25"${state.minDisc === 25 ? " selected" : ""}>25% off or more</option>
      <option value="40"${state.minDisc === 40 ? " selected" : ""}>40% off or more</option>
      <option value="50"${state.minDisc === 50 ? " selected" : ""}>50% off or more</option>
    </select></label>
  <label>Sort by
    <select id="sort">
      <option value="pct"${state.sort === "pct" ? " selected" : ""}>Biggest % off</option>
      <option value="saved"${state.sort === "saved" ? " selected" : ""}>Biggest $ saving</option>
      <option value="price"${state.sort === "price" ? " selected" : ""}>Lowest price</option>
      <option value="az"${state.sort === "az" ? " selected" : ""}>A to Z</option>
    </select></label>
</section>
<p class="count" id="count"></p>
<ul class="deals" id="deal-list">${rows(deals)}</ul>
<section class="how">
  <h2>How to read this board</h2>
  <p><span class="pill v-standout">Standout deal</span> means 50% off or more.
  <span class="pill v-great">Great deal</span> means 40–49% off.
  <span class="pill v-good">Good deal</span> means 25–39% off.
  <span class="pill v-modest">Modest saving</span> means under 25% off — fine if you
  already wanted it, not a reason to rush. Every card names the source that showed
  the price, and every deal page shows the exact time it was checked. Prices move
  fast on Black Friday: tap through to the store to confirm before you buy.</p>
</section>`;
}

export function deal(d, related) {
  const v = verdict(d);
  const rel = related
    .filter((x) => x.id !== d.id)
    .slice(0, 3)
    .map(
      (x) =>
        `<li><a href="#/deal/${encodeURIComponent(x.id)}">${escape(x.title)}</a> — ${usd(x.price)} <s>${usd(x.was)}</s> (${percentOff(x)}% off, ${escape(x.store)})</li>`,
    )
    .join("");
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="card-top"><span class="pill ${v.cls}">${escape(v.label)}</span><span class="off">${percentOff(d)}% off</span></p>
  <h1>${escape(d.title)}</h1>
  <p class="meta"><span class="store ${storeClass(d.store)}">${escape(d.store)}</span> · ${escape(d.category)}</p>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s></p>
  <p class="save">You save ${usd(saved(d))} — ${percentOff(d)}% off the usual price.</p>
  <p class="verdict"><strong>Is it really a deal?</strong> ${escape(v.why)}</p>
  ${d.note ? `<p class="note big-note">${escape(d.note)}</p>` : ""}
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Checked</dt><dd>${day(d.checked)}</dd>
    <dt>Price seen in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="btn big-btn" href="${escape(d.url)}" rel="noopener" target="_blank">Find it at ${escape(d.store)} ↗</a></p>
  <p class="fineprint">The link opens the store's own search for this exact product, so you
  can confirm the price there before buying. Prices change during Black Friday week;
  the checked time above is when this price was verified.</p>
</article>
${rel ? `<section class="related"><h2>More ${escape(d.category)} deals</h2><ul>${rel}</ul></section>` : ""}`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
