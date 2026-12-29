#!/usr/bin/env node
/**
 * Builds /field-guide (index) and /field-guide/<slug> from field-guide.json.
 * Products referenced by name are pulled from gear.json so links, photos and Associates tracking stay in one place.
 * Run: node web/build-field-guide.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const WEB = path.dirname(fileURLToPath(import.meta.url));
const SITE = 'https://parkatlas.io';
const FG = JSON.parse(await readFile(path.join(WEB, 'field-guide.json'), 'utf8'));
const G = JSON.parse(await readFile(path.join(WEB, 'gear.json'), 'utf8'));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function amazonUrl(item) {
  if (item.url) {
    const u = new URL(item.url);
    if (u.hostname !== 'amzn.to' && !u.searchParams.has('tag')) u.searchParams.set('tag', G.tag);
    return u.toString();
  }
  if (item.asin) return `https://www.amazon.com/dp/${item.asin}?tag=${encodeURIComponent(G.tag)}`;
  return `https://www.amazon.com/s?k=${encodeURIComponent(item.search || item.name)}&tag=${encodeURIComponent(G.tag)}`;
}

const gearItems = G.sections.filter((s) => s.enabled !== false).flatMap((s) => s.items.filter((i) => i.enabled !== false));
const findGear = (name) => {
  const item = gearItems.find((i) => i.name === name);
  if (!item) throw new Error(`Unknown gear item in field-guide.json: "${name}"`);
  return item;
};

const card = (item) => `
          <article class="gear-card${item.pick ? ' is-pick' : ''}">
            ${item.image ? `<a class="gear-img-wrap" href="${esc(amazonUrl(item))}" target="_blank" rel="sponsored noopener" data-aff="field-guide" tabindex="-1" aria-hidden="true"><img class="gear-img" src="${esc(item.image)}" alt="" loading="lazy" width="400" height="300" /></a>` : ''}
            <div class="gear-body">
              ${item.pick ? `<span class="pick-badge">★ ${esc(G.pickLabel)}</span>` : ''}
              <h3>${esc(item.name)}</h3>
              <p>${esc(item.why)}</p>
              <a class="gear-btn" href="${esc(amazonUrl(item))}" target="_blank" rel="sponsored noopener" data-aff="field-guide">Shop on Amazon →</a>
            </div>
          </article>`;

const nav = () => `
  <header class="nav">
    <a class="brand" href="/"><img src="/logo.png" alt="" width="36" height="36" /><span>ParkAtlas</span></a>
    <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-menu"><span></span><span></span><span></span></button>
    <nav id="site-menu">
      <a href="/parks">National parks</a>
      <a href="/field-guide" aria-current="page">Field guide</a>
      <a href="/gifts">Gift guide</a>
      <a href="/#checklist">Free checklist</a>
      <a class="nav-cta" href="/get">Get the app</a>
    </nav>
  </header>`;

const footer = (credit) => `
  <footer>
    <div class="foot-brand"><img src="/logo.png" alt="" width="28" height="28" /><span>ParkAtlas</span></div>
    <nav>
      <a href="/parks">National parks</a>
      <a href="/gear">Gear</a>
      <a href="/field-guide">Field guide</a>
      <a href="/gifts">Gift guide</a>
      <a href="/privacy">Privacy</a>
      <a href="mailto:hello@parkatlas.io">Support</a>
      <a href="https://www.instagram.com/parkatlas.io/" target="_blank" rel="noopener">Instagram</a>
    </nav>
    <p class="fine disclosure">${esc(FG.disclosure)} Prices and availability are set by Amazon and may change.${credit ? ` Photo: ${esc(credit)}.` : ''}</p>
    <p class="fine">© 2026 Stellaroos. Not affiliated with the National Park Service.</p>
  </footer>`;

const head = ({ title, description, canonical, image, type = 'website', extra = '' }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${SITE}${canonical}" />
  <link rel="icon" href="/favicon.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="stylesheet" href="/styles.css" />
  <link rel="stylesheet" href="/parks.css" />
  <link rel="stylesheet" href="/gear.css" />
  <link rel="stylesheet" href="/field-guide.css" />
  <script src="/analytics.js"></script>
  <script src="/site.js" defer></script>
  <meta name="apple-itunes-app" content="app-id=6760982981" />
  <meta property="og:type" content="${type}" />
  <meta property="og:site_name" content="ParkAtlas" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${SITE}${canonical}" />
  <meta property="og:image" content="${SITE}${image}" />
  <meta name="twitter:card" content="summary_large_image" />${extra}
</head>`;

const checklist = (items) => `
        <ul class="fg-checklist">${items
          .map((i) => `
          <li><span class="fg-box" aria-hidden="true"></span><span><strong>${esc(i.title)}</strong>${i.note ? `<span class="fg-note"> — ${esc(i.note)}</span>` : ''}</span></li>`)
          .join('')}
        </ul>`;

const section = (s) => `
      <section class="gear-section fg-section" id="${esc(s.id)}">
        <div class="gear-section-head">
          <span class="gear-icon">${s.icon || ''}</span>
          <div>
            <h2>${esc(s.title)}</h2>
            ${s.blurb ? `<p class="muted">${esc(s.blurb)}</p>` : ''}
          </div>
        </div>${s.checklist ? checklist(s.checklist) : ''}${s.gear?.length ? `
        <p class="fg-gear-label">What we'd pack</p>
        <div class="gear-grid">${s.gear.map((n) => card(findGear(n))).join('')}
        </div>` : ''}${s.after ? `
        <p class="fg-after">${s.after}</p>` : ''}
      </section>`;

await mkdir(path.join(WEB, 'field-guide'), { recursive: true });

for (const a of FG.articles) {
  const canonical = `/field-guide/${a.slug}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    image: `${SITE}${a.hero.image}`,
    datePublished: a.datePublished,
    dateModified: a.dateModified || a.datePublished,
    author: { '@type': 'Organization', name: 'ParkAtlas' },
    publisher: { '@type': 'Organization', name: 'ParkAtlas', logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` } },
    mainEntityOfPage: `${SITE}${canonical}`,
  };
  const html = `${head({ title: `${a.title} | ParkAtlas`, description: a.description, canonical, image: a.hero.image, type: 'article', extra: `\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` })}
<body>${nav()}

  <main class="gear fg-article">
    <section class="park-hero gear-hero" style="background-image:url('${esc(a.hero.image)}')" role="img" aria-label="${esc(a.hero.alt)}">
      <div class="park-hero-inner">
        <p class="eyebrow light">ParkAtlas Field Guide</p>
        <h1>${esc(a.title)}</h1>
        <p class="lede light">${esc(a.lede)}</p>
        <p class="gear-disclosure light">${esc(FG.disclosure)}</p>
      </div>
    </section>

    <div class="gear-body-wrap">
      <div class="fg-prose">
        ${a.intro.map((p) => `<p>${esc(p)}</p>`).join('\n        ')}
      </div>
      <nav class="gear-toc" aria-label="Sections">
        ${a.sections.map((s) => `<a href="#${esc(s.id)}">${s.icon || ''} ${esc(s.title)}</a>`).join('\n        ')}
      </nav>
      ${a.sections.map(section).join('\n')}

      <aside class="app-cta">
        <img src="/logo.png" alt="" width="56" height="56" />
        <div>
          <h3>${esc(a.closing.title)}</h3>
          <p>${esc(a.closing.body)}</p>
          <p class="fg-cta-links"><a href="/parks">Browse the parks</a> · <a href="/?utm_source=field-guide&amp;utm_medium=article#checklist">Free 63-park checklist</a></p>
        </div>
        <a class="appstore" href="/get" aria-label="Download on the App Store"><img src="/app-store-badge.svg" alt="Download on the App Store" width="160" height="53" /></a>
      </aside>
    </div>
  </main>
${footer(a.hero.credit)}
</body>
</html>
`;
  await mkdir(path.join(WEB, 'field-guide', a.slug), { recursive: true });
  await writeFile(path.join(WEB, 'field-guide', a.slug, 'index.html'), html);
}

const first = FG.articles[0];
const indexTitle = 'ParkAtlas Field Guide — Practical national park planning';
const indexDesc = 'Packing lists, gear picks and planning guides for national park trips, with the gear we actually use.';
const indexHtml = `${head({ title: indexTitle, description: indexDesc, canonical: '/field-guide', image: first.hero.image })}
<body>${nav()}

  <main class="gear fg-index">
    <section class="park-hero gear-hero" style="background-image:url('${esc(first.hero.image)}')">
      <div class="park-hero-inner">
        <p class="eyebrow light">ParkAtlas</p>
        <h1>Field Guide</h1>
        <p class="lede light">Guides and gear for planning national park trips.</p>
      </div>
    </section>
    <div class="gear-body-wrap">
      <h2 class="fg-index-h">Guides</h2>
      <div class="fg-list">${FG.articles
        .map((a) => `
        <a class="fg-list-card" href="/field-guide/${esc(a.slug)}">
          <img src="${esc(a.hero.image)}" alt="${esc(a.hero.alt)}" loading="lazy" width="320" height="240" />
          <div><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><span class="gear-btn">Read the guide →</span></div>
        </a>`)
        .join('')}
      </div>

      <h2 class="fg-index-h">Gear and gifts</h2>
      <div class="fg-more">
        <a class="fg-more-card" href="/gear">
          <span class="fg-more-icon" aria-hidden="true">🎒</span>
          <div><h3>Gear we use</h3><p>Day hiking, road trip, camping and cold-weather picks we use or would genuinely pack for a park trip.</p><span class="gear-btn">See the gear →</span></div>
        </a>
        <a class="fg-more-card" href="/gifts">
          <span class="fg-more-icon" aria-hidden="true">🎁</span>
          <div><h3>Christmas gift guide</h3><p>Outdoor favorites for hikers, campers and anyone who'd rather be outside.</p><span class="gear-btn">See the gifts →</span></div>
        </a>
      </div>
    </div>
  </main>
${footer(first.hero.credit)}
</body>
</html>
`;
await writeFile(path.join(WEB, 'field-guide', 'index.html'), indexHtml);
console.log(`wrote field guide index + ${FG.articles.length} article(s)`);
