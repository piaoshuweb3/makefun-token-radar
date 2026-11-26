(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;

  var app = document.getElementById('board');
  var state = {
    q: '',
    category: 'all',
    tab: 'pre-token',
    sort: 'implied',
    dir: -1,
    selected: null
  };

  var usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usdFmt.format(n);
  }

  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }

  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (!child) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function farmSteps(p) {
    var chain = p.chains && p.chains.length ? p.chains[0] : 'mainnet';
    var capital = p.tvl_usd > 1e9 ? 250 : p.tvl_usd > 1e8 ? 100 : 50;
    
    return [
      { t: 'Prepare Environment', d: 'Set up a dedicated wallet with gas on ' + chain + '.', c: '< $5', m: '5m' },
      { t: 'Execute Core Interaction', d: 'Interact with ' + p.name + ' by depositing $' + capital + '.', c: '$' + capital, m: '15m' },
      { t: 'Maintain Presence', d: 'Perform one minor transaction weekly to stay active.', c: '< $2/wk', m: '10m/wk' },
      { t: 'Hold Position', d: 'Keep funds locked for at least 60 days.', c: 'Capital locked', m: '60d' },
      { t: 'Monitor Rewards', d: 'Track point accrual on official dashboards.', c: 'None', m: '5m' },
      { t: 'Plan Exit', d: 'Check withdrawal fees and gas before moving funds.', c: 'Variable', m: '10m' }
    ];
  }

  function getFilteredRows() {
    var query = state.q.toLowerCase().trim();
    var list = state.tab === 'pre-token' ? DATA.rows : DATA.live;
    
    return list.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (!query) return true;
      var haystack = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return haystack.indexOf(query) >= 0;
    });
  }

  function sortRows(list) {
    return list.slice().sort(function (a, b) {
      var av, bv;
      switch (state.sort) {
        case 'name': av = a.name.toLowerCase(); bv = b.name.toLowerCase(); break;
        case 'tvl': av = a.tvl_usd || 0; bv = b.tvl_usd || 0; break;
        case 'growth': av = a.change_7d || -1000; bv = b.change_7d || -1000; break;
        case 'age': av = a.age_days || 0; bv = b.age_days || 0; break;
        default: av = a.implied_value_usd || 0; bv = b.implied_value_usd || 0; break;
      }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : 1;
    });
  }

  function renderTable() {
    var filtered = getFilteredRows();
    var sorted = sortRows(filtered);
    
    var tbody = el('tbody');
    sorted.forEach(function (r) {
      var tr = el('tr', {
        'data-selected': state.selected === r.slug,
        onclick: function () { selectProtocol(r.slug); }
      },
        el('td', { class: 'num', text: r.rank || 'live' }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: r.category }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: state.tab === 'pre-token' ? fmtUsd(r.implied_value_usd) : fmtUsd(r.mcap_usd) })
      );
      tbody.appendChild(tr);
    });

    var sortBtn = function(key, label) {
      var active = state.sort === key;
      return el('th', null, el('button', {
        onclick: function(e) {
          e.stopPropagation();
          if (state.sort === key) state.dir *= -1;
          else { state.sort = key; state.dir = -1; }
          render();
        }
      }, label + (active ? (state.dir === 1 ? ' \u2191' : ' \u2193') : '')));
    };

    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('thead', null, el('tr', null,
            sortBtn('rank', 'Rank'),
            sortBtn('name', 'Protocol'),
            sortBtn('tvl', 'TVL'),
            sortBtn('growth', '7d %'),
            sortBtn(state.tab === 'pre-token' ? 'implied' : 'mcap', state.tab === 'pre-token' ? 'Implied Val' : 'Mkt Cap')
          )),
          tbody
        )
      )
    );
  }

  function selectProtocol(slug) {
    state.selected = slug;
    render();
  }

  function renderDetail() {
    if (!state.selected) return el('div', { hidden: true });
    var r = (state.tab === 'pre-token' ? DATA.rows : DATA.live).find(function(i) { return i.slug === state.selected; });
    if (!r) return el('div', { hidden: true });

    var steps = farmSteps(r);

    return el('div', { class: 'detail' },
      el('div', { class: 'detail-head' },
        el('div', null, el('h2', { text: r.name }), el('p', { class: 'sub', text: r.slug })),
        el('button', { class: 'close-btn', text: 'ESC \u2715', onclick: function() { state.selected = null; render(); } })
      ),
      el('div', { class: 'detail-section' },
        el('h3', { text: 'Valuation Metrics' }),
        el('div', { class: 'equation' },
          el('div', { class: 'eq-row' }, el('span', { text: 'Total Value Locked' }), el('b', { text: fmtUsd(r.tvl_usd) })),
          el('div', { class: 'eq-row' }, el('span', { text: 'Weekly Growth' }), el('b', { class: 'num ' + (r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) })),
          r.implied_value_usd ? el('div', { class: 'eq-row' }, el('span', { text: 'Model Valuation' }), el('b', { text: fmtUsd(r.implied_value_usd) })) : null
        )
      ),
      el('div', { class: 'detail-section' },
        el('h3', { text: 'Alpha Farm Plan' }),
        el('ol', { class: 'steps' }, steps.map(function(s) {
          return el('li', null, 
            el('b', { text: s.t }), 
            el('p', { text: s.d }),
            el('div', { class: 'step-meta' }, 'Cost: ' + s.c + ' | Time: ' + s.m)
          );
        }))
      )
    );
  }

  function render() {
    app.innerHTML = '';
    var shell = el('div', { class: 'shell' });

    var cats = Array.from(new Set(DATA.rows.map(function(r){ return r.category; }).filter(Boolean))).sort();
    
    var controls = el('div', { class: 'controls' },
      el('div', { class: 'field' },
        el('label', { text: 'Filter' }),
        el('input', { 
          placeholder: 'Search alpha...', 
          value: state.q,
          oninput: function(e) { state.q = e.target.value; render(); }
        })
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Category' }),
        el('select', { onchange: function(e) { state.category = e.target.value; render(); } },
          el('option', { value: 'all', text: 'All Sectors' }),
          cats.map(function(c) { return el('option', { value: c, text: c, selected: state.category === c }); })
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Status' }),
        el('div', { class: 'tabs' },
          el('button', { 'aria-pressed': state.tab === 'pre-token', text: 'Pre-Token', onclick: function(){ state.tab = 'pre-token'; render(); } }),
          el('button', { 'aria-pressed': state.tab === 'live', text: 'Live', onclick: function(){ state.tab = 'live'; render(); } })
        )
      )
    );

    shell.appendChild(controls);
    shell.appendChild(renderTable());
    shell.appendChild(renderDetail());
    app.appendChild(shell);
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') { state.selected = null; render(); }
  });

  render();
})();
