(() => {
  'use strict';
  const root = document.getElementById('loading');
  if (!root?.classList.contains('corner-loading')) return;
  const status = root.querySelector('[data-loading-status]');
  const percent = root.querySelector('[data-loading-percent]');
  const art = root.querySelector('[data-loading-art]');
  const labels = {ja:'ロード中…',en:'Loading…',ko:'로딩 중…','zh-Hans':'加载中…','zh-Hant':'載入中…',de:'Laden…',fr:'Chargement…',es:'Cargando…','pt-BR':'Carregando…'};
  // Inline vectors start without downloading images or waiting for the engine.
  // Each silhouette describes the action in its own game.
  const scenes = {
    'fiftieth-floor': `<path d="M38 10h72v78H38z"/><path fill="#142219" d="M44 16h60v67H44z"/><g class="load-lift-left"><path d="M45 17h27v65H45z"/><path fill="#142219" d="M54 31h9v22h-9z"/></g><g class="load-lift-right"><path d="M76 17h27v65H76z"/><path fill="#142219" d="M85 31h9v22h-9z"/></g><path d="M64 3h20v4H64z"/>`,
    'catnap-box': `<path d="M27 65h94l-8 19H36z"/><path class="load-cat-rest" d="M40 63q-1-16 12-20l1-15 13 10 10-1 8-11 5 15q19 1 21 22z"/><path class="load-cat-tuck" d="M40 63q1-13 13-17l-2-10 14 5 12-1 7-7 5 11q19 0 21 19z"/>`,
    'slime-skyward': `<g class="load-slime"><path d="M40 74C37 29 68 15 91 31q20 13 20 43 0 12-36 12T40 74Z"/></g>`,
    'sunset-channels': `<path d="M28 22q0-5 6-5h82q7 0 7 6v53q0 7-7 7H34q-6 0-6-7zM36 84h10v6H36zM104 84h10v6h-10z"/><path class="load-tv-picture" fill="#ede2c5" d="M36 29q0-5 6-5h57q6 0 6 5v39q0 7-6 7H42q-6 0-6-7z"/><path fill="#ede2c5" d="M111 48h6v3h-6zM111 55h6v3h-6zM111 62h6v3h-6z"/>`,
    'summer-path': `<path d="m22 81 5-43 5 43zM20 42l7-25 8 25zM111 86l6-51 6 51zM108 40l9-27 11 27z"/><g class="load-forest-walker"><circle cx="72" cy="27" r="7"/><path d="M67 38q6-4 12 0l4 19 12 3-2 5-16-5-3-12-2 16 12 19-6 4-12-18-8 18-6-3 10-25z"/></g>`,
    'panda-reversi': `<g class="load-panda"><circle cx="48" cy="32" r="12"/><circle cx="100" cy="32" r="12"/><path d="M36 55q0-30 38-30t38 30v10q0 19-38 19T36 65z"/></g>`,
    'slow-seat': `<path d="M87 42h7v28h30v7H87zM92 77h5v13h-5zM117 77h5v13h-5z"/><g class="load-seat-walker"><circle cx="51" cy="22" r="8"/><path d="M44 34q7-4 14 0l4 20 15 5-2 6-20-5-3-12-3 17 13 19-6 5-14-19-7 19-7-3 10-27z"/></g>`,
    'typo-swipe': `<g class="load-paper"><path d="M43 20h47l12 12v51H43z"/><path d="M37 27v61h57" fill="none" stroke="currentColor" stroke-width="3"/><path d="M52 40h34M52 49h28M52 58h19" class="load-cut"/></g><g class="load-pencil"><path d="m83 62 25-34 7 6-26 34-11 6z"/><path d="m108 28 3-4q3-3 6 0l3 3q2 2 0 5l-3 4z"/></g>`,
    'tissue-rush': `<g class="load-giver"><circle cx="42" cy="23" r="8"/><path d="M34 34q8-5 16 0l5 16 15-8 3 6-20 14-6-12-1 16 11 19-7 4-13-18-6 18-7-3 8-25z"/></g><g class="load-packet"><path d="m72 42 16-3 2 10-16 3z"/></g><g class="load-walker"><circle cx="109" cy="24" r="8"/><path d="M102 36q7-4 13 0l5 22-7 4 7 24-7 3-10-23-7 21-7-3 9-29-8-7 4-5 6 5z"/></g>`,
    'grandpa-gp': `<g class="load-chair"><path d="M72 42h10l3 16h20v7H79zM73 39h6v29H65v-5h8z"/><circle cx="77" cy="76" r="14" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="111" cy="84" r="5"/><path d="M91 65h14l8 14-5 3-8-11H88z"/><g class="load-grandpa"><circle cx="87" cy="25" r="8"/><path d="M79 36q9-5 16 2l3 14 14 3-2 6-19-2-5-12-2 13h-8z"/></g></g><g class="load-pusher"><circle cx="46" cy="24" r="8"/><path d="M39 36q7-5 13 0l9 15 15 3-1 6-21-2-8-10-2 15 13 19-6 5-15-20-8 20-7-3 11-25z"/></g>`,
    'ojigi-hanko': `<path d="M79 70h49v5H79zM86 76h4v14h-4zM117 76h4v14h-4z"/><path d="M91 65h28v3H91z"/><g class="load-bow"><circle cx="63" cy="25" r="8"/><path d="M47 34q9-3 15 3l12 10 16 1v6H70L57 46l-4 18 7 23h-8l-9-20-5 20h-8l6-29z"/></g><g class="load-stamp"><path d="M99 44q-4-9 2-12h5q6 3 2 12l-1 10h-7zM95 55h18v8H95z"/></g>`,
    'detective-seat': `<path d="M38 49h6v28h36v6H38zM42 83h5v8h-5zM73 83h5v8h-5z"/><g class="load-sleeper"><path d="M47 27q9-4 17 0l5 25-9 12h22l15 18-6 5-16-14H49l-6-10z"/><g class="load-nod"><circle cx="64" cy="20" r="9"/><path d="M52 15q0-8 10-9 10-1 13 8l6 3H48z"/></g><path d="m61 37 15 12 8-10 5 4-11 17-20-13z"/></g>`,
    'sky-pose': `<g class="load-wind" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M28 60v-16M117 47V31M104 85V70"/></g><g class="load-diver"><circle cx="73" cy="29" r="8"/><path d="M64 40q9-4 18 0l13-10 14 5-2 6-12-3-15 15-1 11 15 18-6 5-16-17-14 17-6-5 13-20-3-12-14-12-14 2-1-6 17-6z"/></g>`,
    'kanpai-rush': `<g class="load-glass-left"><path d="M30 27h30l-4 39q-1 7-11 7t-11-7z"/><path d="M59 34h7q9 1 7 12t-16 12" fill="none" stroke="currentColor" stroke-width="5"/><path d="M29 25q1-8 9-6 5-9 11-3 10-2 12 9z"/></g><g class="load-glass-right"><path d="M88 27h30l-4 39q-1 7-11 7t-11-7z"/><path d="M89 34h-7q-9 1-7 12t16 12" fill="none" stroke="currentColor" stroke-width="5"/><path d="M87 25q1-8 9-6 5-9 11-3 10-2 12 9z"/></g><path class="load-clink" d="m74 11-1 8m-9-7 5 7m14-6-5 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
    'morning-flow': `<g class="load-traffic"><path d="M24 24q0-4 4-4h16q4 0 4 4v46q0 4-4 4H28q-4 0-4-4zM101 35q0-4 4-4h16q4 0 4 4v46q0 4-4 4h-16q-4 0-4-4z"/><path d="M28 30h16v12H28zM105 41h16v12h-16z" class="load-cut-fill"/></g><g class="load-car"><path d="M62 31q0-5 5-5h15q5 0 5 5v44q0 5-5 5H67q-5 0-5-5z"/><path d="M66 39h17v13H66z" class="load-cut-fill"/><path d="M59 39h3v12h-3zM87 39h3v12h-3z"/></g>`,
    'cling-bowl': `<path d="M20 57q3 30 54 31 50-1 54-31l-8 3q-8 18-46 19-38-1-46-19z"/><ellipse cx="74" cy="56" rx="53" ry="9" fill="none" stroke="currentColor" stroke-width="3"/><path d="M45 55q-1-9 6-12l-4-9q-2-7 4-9t9 5l2 10 11 6 13-4 3 7-16 6-14-5-5 11zM85 57l-2-11 9-7 5 6-7 6 2 8z"/><g class="load-clinger"><circle cx="87" cy="17" r="6"/><path d="m78 25 11-3 8 9 12 4-2 5-15-3-7-7-2 9-15 5-2-5 12-6z"/></g>`
  };
  art.innerHTML = `<svg viewBox="0 0 148 96" aria-hidden="true" focusable="false">${scenes[root.dataset.loadingGame] || scenes['typo-swipe']}</svg>`;
  let last = 0;
  function language() {
    const tag = (document.documentElement.lang || 'ja').toLowerCase();
    if (tag.startsWith('pt')) return 'pt-BR';
    for (const code of ['de','fr','es']) if(tag===code||tag.startsWith(code+'-'))return code;
    if (tag.startsWith('zh')) return /hant|tw|hk|mo/.test(tag) && !tag.includes('hans') ? 'zh-Hant' : 'zh-Hans';
    return tag.startsWith('ko') ? 'ko' : tag.startsWith('ja') ? 'ja' : 'en';
  }
  function label() { return labels[language()]; }
  function refresh() {
    if (root.dataset.loadState !== 'error') status.textContent = label();
    percent.setAttribute('aria-label', label());
  }
  window.tesaguriLoading = {
    label, refresh,
    progress(value) {
      if (root.dataset.loadState === 'error' || !Number.isFinite(value)) return;
      root.dataset.loadState = 'loading';
      last = Math.max(last, Math.round(Math.max(0, Math.min(1, value)) * 100));
      percent.textContent = last + '%';
      percent.setAttribute('aria-valuenow', String(last));
      refresh();
    },
    fail() { root.dataset.loadState = 'error'; },
    // A later language-pack load has no byte progress callback. Never reuse 100%.
    indeterminate() { last = 0; root.dataset.loadState = 'waiting'; refresh(); }
  };
  new MutationObserver(refresh).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
  refresh();
})();
