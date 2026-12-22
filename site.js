/* IIPL website scripts. Content lives in publications.json, news.json, people.json, projects.json and gallery.json. */
(function () {
  'use strict';

  var PI_NAME = /(YoungBin Kim|Youngbin Kim|Young Bin Kim|Young-Bin Kim)/;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined || value === false) return;
        if (key === 'text') node.textContent = value;
        else if (key === 'className') node.className = value;
        else node.setAttribute(key, value === true ? '' : value);
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function byId(id) { return document.getElementById(id); }

  function setText(id, value) {
    var node = byId(id);
    if (node) node.textContent = String(value);
  }

  function load(file) {
    return fetch(file, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error(file + ' (' + res.status + ')');
      return res.json();
    }).catch(function (err) {
      console.error('Could not load ' + file, err);
      return { error: file };
    });
  }

  function loadError(container, file) {
    if (!container) return;
    container.textContent = '';
    container.appendChild(el('p', { text: 'Could not load ' + file + '. Please check the file for a formatting error.' }));
  }

  function norm(name) {
    return String(name || '').toLowerCase().replace(/[^a-z]/g, '');
  }

  function authorList(authors) {
    return String(authors || '').split(/,\s*|\s+and\s+/).map(function (a) { return a.trim(); }).filter(Boolean);
  }

  function maxYear(pubs) {
    return pubs.reduce(function (m, p) { return Math.max(m, Number(p.year) || 0); }, 0);
  }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  function koLang(text) {
    return /[가-힣]/.test(String(text || '')) ? 'ko' : null;
  }

  /* "Name: rest of the title" is set in two colours, as on the lab's posters. */
  function splitTitle(title) {
    var t = String(title || '');
    var i = t.indexOf(':');
    return i > 0 && i <= 60 ? [t.slice(0, i + 1), t.slice(i + 1)] : [t, ''];
  }

  function shortTitle(title) {
    var parts = splitTitle(title);
    if (parts[1]) return parts[0].slice(0, -1);
    return parts[0].length > 64 ? parts[0].slice(0, 61).replace(/\s+\S*$/, '') + '...' : parts[0];
  }

  function venueLabel(p) {
    return [p.badge || ''].concat((p.tags || []).filter(function (t) { return t !== 'Short'; })).join(' ');
  }

  function isHot(p) {
    var tags = p.tags || [];
    return tags.indexOf('Oral') !== -1 || tags.indexOf('Spotlight') !== -1;
  }

  function pubHref(query) { return 'publications.html?q=' + encodeURIComponent(query); }

  /* Very short names such as "DIAL" also match other words, so those use the full title. */
  function paperHref(p) {
    var name = shortTitle(p.title).replace(/\.\.\.$/, '');
    return pubHref(name.length < 5 ? p.title : name);
  }

  /* ---------- Home ---------- */
  function initHome() {
    Promise.all([
      load('publications.json'), load('news.json'), load('people.json'), load('projects.json'), load('gallery.json')
    ]).then(function (res) {
      var pubs = res[0], news = res[1], people = res[2], projects = res[3], events = res[4];
      if (Array.isArray(projects)) {
        var active = projects.filter(function (p) { return p.status === 'ongoing'; }).length;
        if (active) setText('stat-projects', active);
      }
      if (Array.isArray(pubs)) renderVenues(pubs);
      if (Array.isArray(news)) renderNews(news, Array.isArray(pubs) ? pubs : []);
      else loadError(byId('news-list'), 'news.json');
      if (Array.isArray(events)) renderLife(events);
      if (Array.isArray(people)) renderCredits(people);
    });
  }

  /* The lab's one-sentence summary, cut to three photos. Plays once, then holds on the group photo. */
  /* Conference papers from the two most recent years, busiest venue first. */
  function recentVenues(pubs) {
    var since = maxYear(pubs) - 1, counts = [], index = {};
    pubs.forEach(function (p) {
      if (p.type !== 'conference' || Number(p.year) < since || !p.badge) return;
      if (!(p.badge in index)) { index[p.badge] = counts.length; counts.push({ badge: p.badge, n: 0, order: counts.length }); }
      counts[index[p.badge]].n += 1;
    });
    return counts.sort(function (a, b) { return b.n - a.n || a.order - b.order; });
  }

  function renderVenues(pubs) {
    var box = byId('venues');
    if (!box) return;
    box.textContent = '';
    recentVenues(pubs).forEach(function (c) {
      box.appendChild(el('li', null, [
        el('a', { href: pubHref(c.badge) + '&type=conference', text: c.badge }),
        c.n > 1 ? ' ' : null, c.n > 1 ? el('span', { text: c.n + ' papers' }) : null
      ]));
    });
  }

  /* Conference names in paper news link to those papers. */
  function newsText(n, badges) {
    var text = n.text || '', p = el('p');
    if (n.kind !== 'Paper' || !badges.length) { p.textContent = text; return p; }
    var filter = /workshop/i.test(text) ? '' : '&type=conference';
    text.split(new RegExp('\\b(' + badges.join('|') + ')\\b')).forEach(function (part, i) {
      if (!part) return;
      p.appendChild(i % 2 === 1 ? el('a', { href: pubHref(part) + filter, text: part }) : document.createTextNode(part));
    });
    return p;
  }

  function renderNews(news, pubs) {
    var list = byId('news-list'), toggle = byId('news-toggle');
    if (!list) return;
    var LIMIT = 8, open = false, badges = [];
    pubs.forEach(function (p) {
      if (p.type === 'conference' && /^[\w -]+$/.test(p.badge || '') && badges.indexOf(p.badge) === -1) badges.push(p.badge);
    });

    function draw() {
      list.textContent = '';
      var year = null;
      (open ? news : news.slice(0, LIMIT)).forEach(function (n) {
        var isNew = n.year !== year;
        year = n.year;
        list.appendChild(el('div', { className: isNew ? 'news-item news-first' : 'news-item' }, [
          el('span', { className: 'year', text: isNew ? year || '' : '' }),
          el('span', { className: 'kind', text: n.kind || 'News' }),
          newsText(n, badges)
        ]));
      });
      if (toggle) {
        toggle.hidden = news.length <= LIMIT;
        toggle.textContent = open ? 'Show fewer' : 'Show all ' + news.length + ' updates';
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
    }

    if (toggle) toggle.addEventListener('click', function () { open = !open; draw(); });
    draw();
  }

  function shot(photo, caption, alt, onClick) {
    var img = el('img', { src: photo.src, alt: alt, loading: 'lazy', decoding: 'async', width: photo.w, height: photo.h });
    var inner = onClick ? el('button', { type: 'button', className: 'shot-btn' }, [img]) : img;
    if (onClick) inner.addEventListener('click', onClick);
    var node = el('figure', { className: 'shot' }, [inner, caption ? el('figcaption', { lang: koLang(caption.join('')) }, caption.map(function (c, i) {
      return el('span', { text: c + (i < caption.length - 1 ? ', ' : '') });
    })) : null]);
    node.ratio = (Number(photo.w) || 4) / (Number(photo.h) || 3);
    return node;
  }

  /* Contact sheet: uncropped photos in rows of equal height that fill the width.
     With maxRows, only full rows are shown. */
  function contactSheet(box, shots, height, maxRows) {
    var GAP = 4, last = 0;
    function layout() {
      var width = box.clientWidth;
      if (!width || width === last) return;
      last = width;
      var target = width < 560 && !maxRows ? height * 0.7 : height;
      var rows = [], row = [], sum = 0;
      shots.forEach(function (s) {
        row.push(s);
        sum += s.ratio;
        if (sum * target + GAP * (row.length - 1) >= width) { rows.push({ shots: row, sum: sum, full: true }); row = []; sum = 0; }
      });
      if (row.length && !maxRows) rows.push({ shots: row, sum: sum, full: false });
      if (maxRows) rows = rows.slice(0, width < 560 ? maxRows * 2 : maxRows);
      box.textContent = '';
      rows.forEach(function (r) {
        var gaps = GAP * (r.shots.length - 1);
        var h = (width - gaps) / r.sum;
        if (!r.full && h > target * 1.25) h = target;
        var line = el('div', { className: 'sheet-row', style: 'height:' + h.toFixed(2) + 'px;width:' + Math.min(width, r.sum * h + gaps).toFixed(2) + 'px' }, r.shots);
        r.shots.forEach(function (s) { s.style.flex = s.ratio.toFixed(4) + ' 1 0'; });
        box.appendChild(line);
      });
    }
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(box);
    else window.addEventListener('resize', layout);
  }

  function cityOf(place) { return String(place || '').split(',')[0]; }

  function renderLife(events) {
    var box = byId('life');
    if (!box) return;
    var shots = events.filter(function (e) { return (e.photos || []).length; }).slice(0, 24).map(function (e) {
      var caption = [e.title].concat(e.place ? cityOf(e.place) : []);
      return shot(e.photos[0], caption, 'Lab members at ' + caption.join(', '));
    });
    contactSheet(box, shots, 226, 2);
  }

  function renderCredits(people) {
    var box = byId('credits');
    if (!box) return;
    people.forEach(function (g) {
      if (!(g.members || []).length) return;
      box.appendChild(el('div', { className: 'credit' }, [
        el('p', { className: 'role', text: g.group || '' }),
        el('ul', null, g.members.map(function (m) {
          return el('li', null, [el('span', { lang: 'ko', text: m.ko || '' }), ' ', m.en ? el('span', { text: m.en }) : null]);
        }))
      ]));
    });
  }

  /* ---------- People ---------- */
  function initPeople() {
    Promise.all([load('people.json'), load('publications.json')]).then(function (res) {
      var people = res[0], pubs = Array.isArray(res[1]) ? res[1] : [];
      var box = byId('people-groups');
      if (!Array.isArray(people)) { loadError(box, 'people.json'); return; }

      var summary = byId('people-summary');
      if (summary) {
        var parts = people.filter(function (g) { return (g.members || []).length; }).map(function (g) {
          var label = String(g.group || '').split(' ').map(function (w) { return w.indexOf('.') !== -1 ? w : w.toLowerCase(); }).join(' ');
          return g.members.length + ' ' + label;
        });
        var text = parts.length > 1 ? parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1] : parts.join('');
        summary.textContent = text + ', advised by Prof. YoungBin Kim.';
      }

      var recentFrom = maxYear(pubs) - 3;
      var recentPubs = pubs.filter(function (p) { return Number(p.year) >= recentFrom; });
      function recentFor(name) {
        var key = norm(name);
        if (!key) return null;
        var first = null, any = null;
        recentPubs.forEach(function (p) {
          var names = authorList(p.authors).map(norm);
          if (names.indexOf(key) === -1) return;
          if (!any) any = p;
          if (!first && names[0] === key) first = p;
        });
        return first || any;
      }

      box.textContent = '';
      people.forEach(function (g, gi) {
        var headId = 'group-' + gi;
        var grid = el('div', { className: 'people' });
        (g.members || []).forEach(function (m) {
          /* Without a portrait, the Korean name itself fills the tile. */
          var face = m.photo
            ? el('img', { className: 'face', src: m.photo, alt: '', width: 400, height: 400, loading: 'lazy', decoding: 'async' })
            : el('h3', { className: 'face face-name', lang: 'ko', text: m.ko || m.en || '' });
          var en = m.en ? (m.homepage ? el('a', { href: m.homepage, text: m.en }) : el('span', { className: 'en', text: m.en })) : null;
          var info = el('div', { className: 'person-text' }, [
            m.photo ? el('h3', null, [el('span', { lang: 'ko', text: m.ko || '' }), en]) : (en ? el('p', null, [en]) : null)
          ]);
          var paper = recentFor(m.en);
          if (paper) {
            info.appendChild(el('p', { className: 'recent' }, [
              el('a', { href: paperHref(paper), text: shortTitle(paper.title) }),
              ', ' + venueLabel(paper)
            ]));
          }
          grid.appendChild(el('article', { className: 'person' }, [face, info]));
        });
        box.appendChild(el('section', { className: 'group', 'aria-labelledby': headId }, [
          el('h2', { id: headId, text: g.group || '' }), grid
        ]));
      });
    });
  }

  /* ---------- Photo viewer, shared by Publications and Gallery ---------- */
  function makeViewer() {
    var img = el('img', { alt: '' });
    var cap = el('p', { className: 'lb-cap' });
    var prev = el('button', { type: 'button', className: 'lb-btn', text: 'Previous' });
    var next = el('button', { type: 'button', className: 'lb-btn', text: 'Next' });
    var close = el('button', { type: 'button', className: 'lb-btn', text: 'Close' });
    var stage = el('div', { className: 'lb-stage' }, [img]);
    var dialog = el('dialog', { className: 'lightbox', 'aria-label': 'Photo viewer' }, [
      stage, el('div', { className: 'lb-bar' }, [cap, el('div', { className: 'lb-actions' }, [prev, next, close])])
    ]);
    document.body.appendChild(dialog);
    var items = [], current = 0, opener = null, startX = null;

    function show(i) {
      if (!items.length) return;
      current = (i + items.length) % items.length;
      var v = items[current];
      img.src = v.src;
      img.alt = v.alt;
      cap.textContent = '';
      cap.setAttribute('lang', koLang(v.caption) || 'en');
      if (v.title) {
        var parts = splitTitle(v.title);
        cap.appendChild(el('b', { text: parts[0] }));
        if (parts[1]) cap.appendChild(document.createTextNode(parts[1]));
        cap.appendChild(el('small', { text: v.caption }));
      } else cap.textContent = v.caption;
      var ahead = items[(current + 1) % items.length];
      if (ahead) { var pre = new Image(); pre.src = ahead.src; }
    }

    prev.addEventListener('click', function () { show(current - 1); });
    next.addEventListener('click', function () { show(current + 1); });
    close.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () {
      img.removeAttribute('src');
      if (opener && opener.isConnected) opener.focus();
    });
    dialog.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); show(current - 1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); show(current + 1); }
    });
    dialog.addEventListener('click', function (ev) {
      if (ev.target === dialog || ev.target === stage) dialog.close();
    });
    dialog.addEventListener('touchstart', function (ev) { startX = ev.touches[0].clientX; }, { passive: true });
    dialog.addEventListener('touchend', function (ev) {
      if (startX === null) return;
      var dx = ev.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    });

    return function open(list, i, from) {
      items = list;
      if (typeof dialog.showModal !== 'function') { window.open(list[i].src, '_blank'); return; }
      opener = from;
      show(i);
      dialog.showModal();
    };
  }

  /* ---------- Publications ---------- */
  function initPublications() {
    load('publications.json').then(function (pubs) {
      var groupsBox = byId('pub-groups');
      if (!Array.isArray(pubs)) { loadError(groupsBox, 'publications.json'); return; }

      var openViewer = makeViewer();
      var top = maxYear(pubs), cutoff = top - 4;
      pubs.forEach(function (p) {
        p._search = [p.title, p.authors, p.venue, p.badge, (p.tags || []).join(' ')].join(' ').toLowerCase();
      });

      var params = new URLSearchParams(location.search);
      var state = { q: params.get('q') || '', type: params.get('type') || 'all', year: params.get('year') || 'all', showOld: false };

      var search = byId('pub-search'), typeBox = byId('type-chips'), yearBox = byId('year-chips');
      var resultLine = byId('result-line'), emptyBox = byId('pub-empty'), moreBox = byId('pub-more');
      search.value = state.q;

      var typeDefs = [['all', 'All types'], ['conference', 'Conference'], ['journal', 'Journal'], ['workshop', 'Workshop']];
      var yearDefs = [['all', 'All years']];
      for (var y = top; y >= cutoff; y--) {
        if (pubs.some(function (p) { return Number(p.year) === y; })) yearDefs.push([String(y), String(y)]);
      }
      if (pubs.some(function (p) { return Number(p.year) < cutoff; })) yearDefs.push(['earlier', 'Before ' + cutoff]);

      var toggles = [];
      function makeToggles(box, defs, field) {
        box.textContent = '';
        defs.forEach(function (d) {
          var btn = el('button', { type: 'button', className: 'toggle', 'aria-pressed': 'false', text: d[1] });
          btn.addEventListener('click', function () { state[field] = d[0]; state.showOld = false; update(); });
          toggles.push({ btn: btn, field: field, key: d[0] });
          box.appendChild(btn);
        });
      }
      makeToggles(typeBox, typeDefs, 'type');
      makeToggles(yearBox, yearDefs, 'year');

      /* Match at the start of a word first, so "ACL 2026" does not also bring up EACL 2026. */
      function matcher(q) {
        var safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var atWord = new RegExp('(^|[^a-z0-9])' + safe);
        if (pubs.some(function (p) { return atWord.test(p._search); })) return function (p) { return atWord.test(p._search); };
        return function (p) { return p._search.indexOf(q) !== -1; };
      }

      function authorsNode(authors) {
        var p = el('p', { className: 'authors' });
        String(authors || '').split(PI_NAME).forEach(function (part, i) {
          if (part) p.appendChild(i % 2 === 1 ? el('strong', { text: part }) : document.createTextNode(part));
        });
        return p;
      }

      var photos = [];
      function pubNode(p) {
        var parts = splitTitle(p.title);
        var body = el('div', { className: 'pub-body' }, [
          el('h3', null, [el('b', { text: parts[0] }), parts[1] || null]),
          authorsNode(p.authors),
          el('p', { className: 'venue', text: p.venue || '' })
        ]);
        var links = (p.links || []).filter(function (l) { return l && l.url; });
        if (links.length) {
          body.appendChild(el('p', { className: 'links' }, links.map(function (l) { return el('a', { href: l.url, text: l.label || 'Link' }); })));
        }
        var photo = null;
        if (p.photo) {
          var at = photos.length;
          photos.push({ src: p.photo, alt: 'Presentation of "' + shortTitle(p.title) + '"', title: p.title, caption: venueLabel(p) });
          photo = el('button', { type: 'button', className: 'pub-photo', 'aria-label': 'Open the photo of this paper being presented' }, [
            el('img', { src: p.photo, alt: '', loading: 'lazy', decoding: 'async' })
          ]);
          photo.addEventListener('click', function () { openViewer(photos, at, photo); });
        }
        return el('li', { className: 'pub' }, [
          el('p', { className: isHot(p) ? 'badge hot' : 'badge' }, [
            el('span', { text: p.badge || '' }),
            (p.tags || []).length ? el('span', { className: 'tag', text: p.tags.join(', ') }) : null
          ]),
          body, photo
        ]);
      }

      function syncUrl() {
        var next = new URLSearchParams();
        if (state.q) next.set('q', state.q);
        if (state.type !== 'all') next.set('type', state.type);
        if (state.year !== 'all') next.set('year', state.year);
        var qs = next.toString();
        history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
      }

      function update() {
        var q = state.q.trim().toLowerCase();
        var matches = q ? matcher(q) : null;
        var list = pubs.filter(function (p) {
          if (state.type !== 'all' && p.type !== state.type) return false;
          if (state.year === 'earlier' && !(Number(p.year) < cutoff)) return false;
          if (state.year !== 'all' && state.year !== 'earlier' && String(p.year) !== state.year) return false;
          return !matches || matches(p);
        });
        var collapse = state.year === 'all' && !q && !state.showOld;
        var shown = collapse ? list.filter(function (p) { return Number(p.year) >= cutoff; }) : list;
        var hidden = list.length - shown.length;

        toggles.forEach(function (t) { t.btn.setAttribute('aria-pressed', state[t.field] === t.key ? 'true' : 'false'); });

        groupsBox.textContent = '';
        photos = [];
        var current = null, ol = null;
        shown.forEach(function (p) {
          if (current !== p.year) {
            current = p.year;
            var same = shown.filter(function (x) { return x.year === current; });
            ol = el('ol', { className: 'plist' });
            groupsBox.appendChild(el('section', { className: 'block' }, [
              el('div', { className: 'block-head' }, [
                el('h2', { text: String(current) }),
                el('p', { text: plural(same.length, 'paper') })
              ]),
              ol
            ]));
          }
          ol.appendChild(pubNode(p));
        });

        resultLine.textContent = plural(shown.length, 'paper') + (hidden ? ' since ' + cutoff : '');
        emptyBox.hidden = list.length !== 0;
        moreBox.hidden = hidden === 0;
        if (hidden) setText('pub-more-btn', 'Show ' + plural(hidden, 'earlier paper'));
        syncUrl();
      }

      search.addEventListener('input', function () { state.q = search.value; update(); });
      byId('pub-reset').addEventListener('click', function () {
        state = { q: '', type: 'all', year: 'all', showOld: false };
        search.value = '';
        update();
      });
      byId('pub-more-btn').addEventListener('click', function () { state.showOld = true; update(); });
      update();
    });
  }

  /* ---------- Projects ---------- */
  function initProjects() {
    load('projects.json').then(function (list) {
      var box = byId('proj-groups');
      if (!Array.isArray(list)) { loadError(box, 'projects.json'); return; }

      var ongoing = list.filter(function (p) { return p.status === 'ongoing'; });
      var done = list.filter(function (p) { return p.status !== 'ongoing'; });
      var led = list.filter(function (p) { return p.role === '연구책임자'; }).length;
      var first = list.reduce(function (m, p) {
        var y = parseInt(p.period, 10);
        return y && y < m ? y : m;
      }, 9999);
      if (list.length) {
        setText('proj-summary', list.length + ' projects since ' + first + ': ' + ongoing.length + ' ongoing and ' +
          done.length + ' completed. Prof. Kim is principal investigator on ' + led + ' of them.');
      }

      box.textContent = '';
      [['Ongoing', ongoing], ['Completed', done]].forEach(function (g) {
        if (!g[1].length) return;
        box.appendChild(el('section', { className: 'block' }, [
          el('div', { className: 'block-head' }, [el('h2', { text: g[0] }), el('p', { text: plural(g[1].length, 'project') })]),
          el('ol', { className: 'plist' }, g[1].map(function (p) {
            return el('li', { className: 'pub proj' }, [
              el('p', { className: 'badge', text: p.period || '' }),
              el('div', { className: 'pub-body' }, [
                el('h3', { lang: 'ko', text: p.title || '' }),
                el('p', { className: 'venue', lang: 'ko' }, [
                  p.role ? el('strong', { text: p.role }) : null, p.role ? ', ' : null, p.funder || ''
                ])
              ])
            ]);
          }))
        ]));
      });
    });
  }

  /* ---------- Gallery ---------- */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function monthLabel(date) {
    var m = /^(\d{4})\.(\d{1,2})$/.exec(String(date || ''));
    return m ? MONTHS[Number(m[2]) - 1] + ' ' + m[1] : String(date || '');
  }

  function initGallery() {
    Promise.all([load('gallery.json'), load('publications.json')]).then(function (res) {
      var events = res[0], pubs = Array.isArray(res[1]) ? res[1] : [];
      var box = byId('gal-events');
      if (!Array.isArray(events)) { loadError(box, 'gallery.json'); return; }

      var openViewer = makeViewer();
      var paperOf = {};
      pubs.forEach(function (p) { if (p.photo) paperOf[p.photo] = p.title; });

      var yearOf = function (e) { return String(e.date || '').slice(0, 4); };
      var years = [];
      events.forEach(function (e) {
        var y = yearOf(e);
        if (y && years.indexOf(y) === -1) years.push(y);
      });
      years.sort(function (a, b) { return Number(b) - Number(a); });
      if (years.length) {
        setText('gal-summary', events.reduce(function (n, e) { return n + (e.photos || []).length; }, 0) + ' photos from ' +
          events.length + ' conferences, talks, and lab events since ' + years[years.length - 1] + '.');
      }

      var params = new URLSearchParams(location.search);
      var state = { year: years.indexOf(params.get('year')) !== -1 ? params.get('year') : 'all' };
      var yearBox = byId('gal-years'), toggles = [];
      [['all', 'All years']].concat(years.map(function (y) { return [y, y]; })).forEach(function (d) {
        var btn = el('button', { type: 'button', className: 'toggle', 'aria-pressed': 'false', text: d[1] });
        btn.addEventListener('click', function () { state.year = d[0]; draw(); });
        toggles.push({ btn: btn, key: d[0] });
        yearBox.appendChild(btn);
      });

      function draw() {
        toggles.forEach(function (t) { t.btn.setAttribute('aria-pressed', state.year === t.key ? 'true' : 'false'); });
        box.textContent = '';
        var visible = [];
        events.forEach(function (e, ei) {
          if (state.year !== 'all' && yearOf(e) !== state.year) return;
          var photos = e.photos || [];
          var caption = (e.title || '') + (e.place ? ', ' + e.place : '');
          var sheet = el('div', { className: 'sheet' }), shots = [];
          photos.forEach(function (ph, pi) {
            var idx = visible.length;
            var alt = (paperOf[ph.src] ? 'Presentation of "' + shortTitle(paperOf[ph.src]) + '", ' : '') + caption + ', photo ' + (pi + 1) + ' of ' + photos.length;
            var fig = shot(ph, null, alt, function () { openViewer(visible, idx, fig.querySelector('button')); });
            visible.push({ src: ph.src, alt: alt, title: paperOf[ph.src] || '', caption: caption + ' (' + (pi + 1) + '/' + photos.length + ')' });
            shots.push(fig);
          });
          var headId = 'event-' + ei;
          box.appendChild(el('section', { className: 'block', 'aria-labelledby': headId }, [
            el('div', { className: 'block-head' }, [
              el('h2', { id: headId, lang: koLang(e.title), text: e.title || '' }),
              el('p', { lang: koLang(e.place) }, [e.place || '', el('br'), monthLabel(e.date)])
            ]),
            sheet
          ]));
          contactSheet(sheet, shots, 200);
        });
        history.replaceState(null, '', location.pathname + (state.year === 'all' ? '' : '?year=' + state.year));
      }

      draw();
    });
  }

  var page = document.body.getAttribute('data-page');
  if (page === 'home') initHome();
  else if (page === 'people') initPeople();
  else if (page === 'publications') initPublications();
  else if (page === 'projects') initProjects();
  else if (page === 'gallery') initGallery();
})();
