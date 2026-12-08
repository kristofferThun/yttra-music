/* Yttra Music – läser innehåll från /content/*.json (redigeras via /admin) */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    if (!u) return '';
    try {
      const url = new URL(String(u).trim(), location.origin);
      return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  };
  const paragraphs = (text) => String(text || '')
    .split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

  // Stora mobilbilder krymps automatiskt via Netlifys bild-CDN (inte lokalt).
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const img = (src, width) => {
    if (!src) return '';
    if (isLocal || !/\.(jpe?g|png|webp|avif)$/i.test(src) || /^https?:/i.test(src)) return src;
    return `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}`;
  };

  /* ---------- Navigation ---------- */
  const nav = $('.nav');
  const toggle = $('.nav__toggle');
  const links = $('#meny');
  const closeMenu = () => { toggle.setAttribute('aria-expanded', 'false'); links.classList.remove('is-open'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    links.classList.toggle('is-open', !open);
  });
  links.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Läs innehåll ---------- */
  const load = async (name) => {
    try {
      const r = await fetch(`/content/${name}.json`, { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (err) {
      console.warn(`Kunde inte läsa content/${name}.json`, err);
      return null;
    }
  };

  /* ---------- Band & kontakt ---------- */
  const SOCIAL_LABELS = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', spotify: 'Spotify', bandcamp: 'Bandcamp' };

  function renderBand(b) {
    if (!b) return;
    const name = b.bandName || 'Yttra Music';
    $$('[data-bind="bandName"]').forEach((el) => { el.textContent = name; });
    document.title = `${name} – officiell hemsida`;
    $('[data-bind="kicker"]').textContent = b.kicker || '';
    $('[data-bind="tagline"]').textContent = b.tagline || '';
    if (b.heroImage) {
      const h = $('#heroImage');
      h.src = img(b.heroImage, 2000);
      h.alt = b.heroAlt || `${name} live`;
      h.classList.toggle('is-color', !!b.heroColor);
    }
    $('#bookingText').innerHTML = paragraphs(b.bookingText);
    const mail = (b.bookingEmail || '').trim();
    [$('#bookingEmail'), $('#footerEmail')].forEach((a) => {
      if (mail) { a.href = `mailto:${mail}`; a.textContent = mail; } else { a.remove(); }
    });
    if (!mail) $('.booking__mail')?.remove();
    const s = b.socials || {};
    $('#socials').innerHTML = Object.keys(SOCIAL_LABELS)
      .filter((k) => safeUrl(s[k]))
      .map((k) => `<li><a href="${esc(safeUrl(s[k]))}" target="_blank" rel="noopener">${SOCIAL_LABELS[k]}</a></li>`)
      .join('');
  }

  /* ---------- Om oss ---------- */
  function renderAbout(o) {
    if (!o) return;
    $('#aboutText').innerHTML = paragraphs(o.about);
    $('#members').innerHTML = (o.members || []).map((m) => `
      <figure class="polaroid reveal">
        ${m.image ? `<img src="${esc(img(m.image, 700))}" alt="${esc(m.name)}" loading="lazy"${m.color ? ' class="is-color"' : ''}>` : ''}
        <figcaption>
          <span class="member__name">${esc(m.name)}</span>
          <span class="member__role">${esc(m.role)}</span>
        </figcaption>
      </figure>`).join('');
  }

  /* ---------- Musik ---------- */
  function spotifyEmbed(u) {
    try {
      const url = new URL(u);
      if (!/spotify\.com$/.test(url.hostname)) return '';
      const path = url.pathname.replace(/^\/intl-[a-z]+/, '').replace(/^\/embed/, '');
      return `https://open.spotify.com/embed${path}?theme=0`;
    } catch { return ''; }
  }
  function youtubeId(u) {
    try {
      const url = new URL(String(u).trim());
      if (!/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(url.hostname)) return "";
      let id = "";
      if (url.hostname.includes("youtu.be")) id = url.pathname.slice(1);
      else if (url.searchParams.get("v")) id = url.searchParams.get("v");
      else { const m = url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]+)/); if (m) id = m[1]; }
      return /^[\w-]{6,20}$/.test(id) ? id : "";
    } catch { return ""; }
  }
  function youtubeEmbed(u) {
    try {
      const url = new URL(u);
      const list = url.searchParams.get('list');
      let id = '';
      if (url.hostname.includes('youtu.be')) id = url.pathname.slice(1);
      else if (url.searchParams.get('v')) id = url.searchParams.get('v');
      else { const m = url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]+)/); if (m) id = m[1]; }
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
      if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`;
      return '';
    } catch { return ''; }
  }

  function renderMusic(m) {
    const sp = m?.spotifyUrl ? spotifyEmbed(m.spotifyUrl) : '';
    const yt = m?.youtubeUrl ? youtubeEmbed(m.youtubeUrl) : '';
    const linkItems = (m?.links || []).filter((l) => l.label && safeUrl(l.url));
    if (!sp && !yt && !linkItems.length) {
      $('#musik').remove();
      $('[data-nav="musik"]')?.remove();
      return;
    }
    let html = '';
    if (sp) html += `<div class="music__frame reveal"><iframe src="${esc(sp)}" height="352" loading="lazy" title="Spotify" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe></div>`;
    if (yt) html += `<div class="music__frame music__frame--video reveal"><iframe src="${esc(yt)}" loading="lazy" title="YouTube" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
    $('#musicEmbeds').innerHTML = html;
    $('#musicLinks').innerHTML = linkItems
      .map((l) => `<li><a class="btn btn--small" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('');
  }

  /* ---------- Video (YouTube) ----------
     Visar en bild per film. Själva YouTube-spelaren laddas först när man klickar,
     så att sidan går snabbt och YouTube inte sätter kakor innan dess. */
  function renderVideos(v) {
    const list = (v?.videos || [])
      .map((x) => ({ ...x, id: youtubeId(x.url) }))
      .filter((x) => x.id)
      .slice(0, 6);
    const channel = safeUrl(v?.channelUrl);
    if (!list.length) {
      $("#video").remove();
      $("[data-nav=\"video\"]")?.remove();
      return;
    }
    $("#videoGrid").innerHTML = list.map((x) => `
      <figure class="video reveal">
        <button class="video__play" type="button" data-id="${esc(x.id)}" data-title="${esc(x.title || "YouTube-video")}" aria-label="Spela ${esc(x.title || "videon")}">
          <img src="https://i.ytimg.com/vi/${esc(x.id)}/hqdefault.jpg" alt="" loading="lazy">
          <span class="video__icon" aria-hidden="true"></span>
        </button>
        ${x.title ? `<figcaption>${esc(x.title)}</figcaption>` : ""}
      </figure>`).join("");
    $("#videoGrid").addEventListener("click", (e) => {
      const btn = e.target.closest(".video__play");
      if (!btn) return;
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.id)}?autoplay=1`;
      f.title = btn.dataset.title;
      f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
      f.allowFullscreen = true;
      btn.replaceWith(f);
    });
    if (channel) {
      const p = $("#videoChannel");
      p.innerHTML = `<a class="btn" href="${esc(channel)}" target="_blank" rel="noopener">Fler videor på YouTube</a>`;
      p.hidden = false;
    }
  }

  /* ---------- Spelningar ---------- */
  const parseDate = (s) => {
    if (!s) return null;
    const str = /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00` : String(s);
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const fmt = (d, opts) => d.toLocaleDateString('sv-SE', opts).replace('.', '');
  const clock = (d) => (d.getHours() || d.getMinutes()) ? d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }) : '';

  function renderGigs(data, bandName) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const all = (data?.gigs || [])
      .map((g) => ({ ...g, d: parseDate(g.date) }))
      .filter((g) => g.d && g.venue)
      .sort((a, b) => a.d - b.d);
    const upcoming = all.filter((g) => g.d >= today);
    const past = all.filter((g) => g.d < today).reverse();

    $('#gigList').innerHTML = upcoming.map((g) => {
      const ticket = safeUrl(g.ticketUrl);
      const time = clock(g.d);
      const action = g.soldOut
        ? '<span class="soldout">Slutsålt</span>'
        : ticket
          ? `<a class="btn btn--small" href="${esc(ticket)}" target="_blank" rel="noopener">Biljetter</a>`
          : '';
      return `
        <li class="gig reveal${g.soldOut ? ' is-soldout' : ''}">
          <time class="gig__date" datetime="${esc(g.date)}">
            <span class="gig__day">${g.d.getDate()}</span>
            <span class="gig__month">${fmt(g.d, { month: 'short' })}</span>
            <span class="gig__year">${fmt(g.d, { weekday: 'short' })} ${g.d.getFullYear()}</span>
          </time>
          <div class="gig__info">
            <h3 class="gig__venue">${esc(g.venue)}</h3>
            <p class="gig__meta">${esc(g.city || '')}${time ? ` · kl ${time}` : ''}</p>
            ${g.info ? `<p class="gig__note">${esc(g.info)}</p>` : ''}
          </div>
          <div class="gig__action">${action}</div>
        </li>`;
    }).join('');
    $('#noGigs').hidden = upcoming.length > 0;

    if (past.length) {
      $('#pastGigs').hidden = false;
      $('#pastGigs summary').textContent = `Tidigare spelningar (${past.length})`;
      $('#pastList').innerHTML = past.slice(0, 40)
        .map((g) => `<li>${g.d.toLocaleDateString('sv-SE')} – ${esc(g.venue)}${g.city ? `, ${esc(g.city)}` : ''}</li>`).join('');
    }


    return upcoming;
  }

  /* ---------- Bilder + bildvisare ---------- */
  let photos = [];
  let current = 0;
  const box = $('#lightbox');

  function renderGallery(data) {
    photos = (data?.images || []).filter((p) => p.image);
    if (!photos.length) { $('#bilder').remove(); $('[data-nav="bilder"]')?.remove(); return; }
    $('#gallery').innerHTML = photos.map((p, i) => `
      <button class="gallery__item reveal" type="button" data-index="${i}" aria-label="Visa bild${p.caption ? `: ${esc(p.caption)}` : ''}">
        <figure class="polaroid">
          <img src="${esc(img(p.image, 800))}" alt="${esc(p.caption || '')}" loading="lazy"${p.color ? ' class="is-color"' : ''}>
          <figcaption>${esc(p.caption || '')}</figcaption>
        </figure>
      </button>`).join('');
    $('#gallery').addEventListener('click', (e) => {
      const btn = e.target.closest('.gallery__item');
      if (btn) openBox(Number(btn.dataset.index));
    });
  }
  function showPhoto(i) {
    current = (i + photos.length) % photos.length;
    const p = photos[current];
    $('#lightboxImg').src = img(p.image, 1800);
    $('#lightboxImg').alt = p.caption || '';
    $('#lightboxCaption').textContent = p.caption || '';
  }
  function openBox(i) {
    showPhoto(i);
    if (typeof box.showModal === 'function') box.showModal();
  }
  $('.lightbox__close').addEventListener('click', () => box.close());
  $('.lightbox__prev').addEventListener('click', () => showPhoto(current - 1));
  $('.lightbox__next').addEventListener('click', () => showPhoto(current + 1));
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showPhoto(current - 1);
    if (e.key === 'ArrowRight') showPhoto(current + 1);
  });

  /* ---------- Strukturerad data för Google ---------- */
  function addStructuredData(band, upcoming) {
    const name = band?.bandName || 'Yttra Music';
    const sameAs = Object.values(band?.socials || {}).map(safeUrl).filter(Boolean);
    const data = {
      '@context': 'https://schema.org',
      '@type': 'MusicGroup',
      name,
      url: location.origin + '/',
      ...(band?.heroImage ? { image: new URL(band.heroImage, location.origin).href } : {}),
      ...(band?.bookingEmail ? { email: band.bookingEmail } : {}),
      ...(sameAs.length ? { sameAs } : {}),
      event: upcoming.map((g) => ({
        '@type': 'MusicEvent',
        name: `${name} – ${g.venue}`,
        startDate: g.date,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: { '@type': 'Place', name: g.venue, address: g.city || g.venue },
        performer: { '@type': 'MusicGroup', name },
        ...(safeUrl(g.ticketUrl) ? { offers: { '@type': 'Offer', url: safeUrl(g.ticketUrl), availability: g.soldOut ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock' } } : {}),
      })),
    };
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  /* ---------- Scroll-animation ---------- */
  function observeReveals() {
    const els = $$('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Kör ---------- */
  Promise.all(['band', 'om', 'musik', 'spelningar', 'bilder', 'video'].map(load))
    .then(([band, om, musik, spelningar, bilder, video]) => {
      renderBand(band);
      renderAbout(om);
      renderMusic(musik);
      const upcoming = renderGigs(spelningar, band?.bandName);
      renderGallery(bilder);
      renderVideos(video);
      addStructuredData(band, upcoming);
    })
    .finally(observeReveals);
})();
