/* test3d v3.1 — 얼굴 205 (male anchor, 205 face cues)
   Real-time canvas blend engine: base*(1-w) + peak*w with a cosine-bell envelope.
   Zero external dependencies. State lives in localStorage (this browser only). */

const MANIFEST_URL = 'data/face205.json?v=1';
const BASE_SRC = 'assets/v3/face205/male_base.webp';
const PEAK_SRC = (num) => `assets/v3/face205/male_${num}.webp`;
const SRS_KEY = 't3d_face205_srs_v1';
const BOX_DAYS = [0, 1, 3, 7, 14];
const PRESETS = {
  beginner: { intensity: 0.75, duration: 0.55, fake: false },
  mid: { intensity: 0.45, duration: 0.30, fake: false },
  hard: { intensity: 0.30, duration: 0.18, fake: false },
  hell: { intensity: 0.20, duration: 0.14, fake: true }
};
const FAKE_CHANCE = 0.20;
const STATUS_KO = { needs_extra: '소품·상황 필요', partial: '부분 표현', body_partial: '손·몸짓 포함 · 부분', body_direct: '손·몸짓 포함' };
const W = 540, H = 720;
const PARTS = ['머리', '이마', '눈썹', '눈', '귀', '코', '입', '입술', '뺨·턱', '아래턱', '얼굴'];

const $ = (sel, root = document) => root.querySelector(sel);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ───────── state ───────── */
const S = {
  ready: false,
  items: [],
  byNum: {},
  part: '전체',
  query: '',
  preset: 'hard',
  intensity: 0.30,
  duration: 0.18,
  fake: false,
  cur: null,
  curCue: null,
  phase: 'idle',      // idle | loading | wait | play | answer | result
  round: null,
  roundNo: 0,
  stats: { n: 0, hit: 0 },
  srsMode: false,
  srs: { v: 1, items: {}, total: { n: 0, hit: 0 } },
  raf: 0,
  timer: 0,
  anim: null
};

/* ───────── elements ───────── */
const view = $('#view-face205');
if (view) init();

function init() {
  const canvas = $('#f-canvas');
  const ctx = canvas.getContext('2d');
  const el = {
    canvas, ctx,
    chips: $('#f-parts'), search: $('#f-search'),
    chipPart: $('#f-chip-part'), chipState: $('#f-chip-state'),
    badge: $('#f-badge'), badgeNum: $('#f-badge-num'), badgeTitle: $('#f-badge-title'),
    tools: $('#f-tools'), replay: $('#f-replay'), slow: $('#f-slow'), nextSig: $('#f-next-sig'),
    cmp: $('#f-cmp'), cmpVal: $('#f-cmp-val'),
    info: $('#f-info'),
    quiz: $('#f-quiz'), round: $('#f-round'), stats: $('#f-stats'), prompt: $('#f-prompt'),
    start: $('#f-start'), srsStart: $('#f-srs-start'), srsDue: $('#f-srs-due'),
    result: $('#f-result'), choices: $('#f-choices'),
    preset: $('#f-preset'), rngInt: $('#f-int'), outInt: $('#f-out-int'),
    rngDur: $('#f-dur'), outDur: $('#f-out-dur'), chkFake: $('#f-fake'),
    srsNote: $('#f-srs-note'), reset: $('#f-reset'),
    count: $('#f-count'), grid: $('#f-grid'), catCount: $('#f-cat-count')
  };

  /* ───────── images ───────── */
  const imgCache = new Map();
  function loadImg(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve, reject) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('image load failed: ' + src));
      im.src = src;
    });
    imgCache.set(src, p);
    return p;
  }
  let baseImg = null;
  async function ensureBase() {
    if (!baseImg) baseImg = await loadImg(BASE_SRC);
    return baseImg;
  }
  async function ensureCue(num) {
    const [b, peak] = await Promise.all([ensureBase(), loadImg(PEAK_SRC(num))]);
    return { base: b, peak };
  }

  function draw(w) {
    const v = clamp(w, 0, 1);
    const peak = S.curImg && S.curImg.peak;
    if (baseImg) {
      el.ctx.globalAlpha = 1;
      el.ctx.drawImage(baseImg, 0, 0, W, H);
    } else {
      el.ctx.fillStyle = '#1c2026';
      el.ctx.fillRect(0, 0, W, H);
    }
    if (peak && v > 0.002) {
      el.ctx.globalAlpha = v;
      el.ctx.drawImage(peak, 0, 0, W, H);
      el.ctx.globalAlpha = 1;
    }
  }

  /* ───────── SRS ───────── */
  function loadSRS() {
    try {
      const raw = JSON.parse(localStorage.getItem(SRS_KEY) || 'null');
      if (raw && typeof raw === 'object' && raw.items) {
        raw.total = raw.total || { n: 0, hit: 0 };
        return raw;
      }
    } catch (e) { /* ignore */ }
    return { v: 1, items: {}, total: { n: 0, hit: 0 } };
  }
  function saveSRS() {
    try { localStorage.setItem(SRS_KEY, JSON.stringify(S.srs)); } catch (e) { /* ignore */ }
  }
  function dueNums(pool) {
    const now = Date.now();
    const set = new Set(pool.map((c) => c.num));
    return Object.keys(S.srs.items).filter((num) => set.has(num) && S.srs.items[num].due <= now).sort((a, b) => S.srs.items[a].due - S.srs.items[b].due);
  }
  function srsLabel(num) {
    const r = S.srs.items[num];
    if (!r) return '아직 학습 기록이 없습니다';
    const d = r.due - Date.now();
    return d <= 0
      ? `SRS 박스 ${r.box} · 지금 복습 대기`
      : `SRS 박스 ${r.box} · ${Math.ceil(d / 86400000)}일 후 복습`;
  }
  function updateSrsUI() {
    const pool = filtered();
    const due = dueNums(pool).length;
    el.srsDue.textContent = String(due);
    el.srsNote.textContent = `SRS 복습 대기 ${due}개 · 전체 기록 ${S.stats.n}문제(${S.srs.total.hit}/${S.srs.total.n})`;
    el.stats.textContent = `적중 ${S.stats.hit}/${S.stats.n}`;
  }

  /* ───────── filter & catalog ───────── */
  function filtered() {
    const q = S.query.trim().toLowerCase();
    return S.items.filter((c) => {
      if (S.part !== '전체' && c.part !== S.part) return false;
      if (!q) return true;
      return (c.num + ' ' + c.title + ' ' + c.part + ' ' + c.summary).toLowerCase().includes(q);
    });
  }
  function renderChips() {
    const counts = { '전체': S.items.length };
    for (const p of PARTS) counts[p] = S.items.filter((c) => c.part === p).length;
    el.chips.innerHTML = '';
    for (const p of ['전체', ...PARTS]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fchip' + (S.part === p ? ' on' : '');
      b.dataset.part = p;
      b.setAttribute('aria-pressed', String(S.part === p));
      b.innerHTML = `${p}<small>${counts[p]}</small>`;
      b.addEventListener('click', () => {
        S.part = p; S.query = ''; el.search.value = '';
        renderChips(); renderGrid(); updateSrsUI();
      });
      el.chips.appendChild(b);
    }
  }
  function renderGrid() {
    const list = filtered();
    el.count.textContent = `${list.length}개`;
    el.catCount.textContent = String(list.length);
    el.grid.innerHTML = '';
    if (!list.length) {
      const d = document.createElement('div');
      d.className = 'f205-empty';
      d.textContent = '조건에 맞는 신호가 없습니다. 검색어나 부위 필터를 바꿔 보세요.';
      el.grid.appendChild(d);
      return;
    }
    const frag = document.createDocumentFragment();
    for (const c of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fcard' + (S.cur === c.num ? ' on' : '');
      b.dataset.num = c.num;
      b.innerHTML = `<span class="fnum">${c.num}</span><span class="fbody"><span class="ftitle">${c.title}${c.limited ? '<span class="flim">한계</span>' : ''}</span><span class="fpart">${c.part}</span></span>`;
      b.addEventListener('click', () => selectCue(c.num, { play: true }));
      frag.appendChild(b);
    }
    el.grid.appendChild(frag);
  }
  function markCard() {
    for (const b of el.grid.querySelectorAll('.fcard')) b.classList.toggle('on', b.dataset.num === S.cur);
  }

  /* ───────── info card / badge ───────── */
  function renderInfo(c) {
    if (!c) { el.info.hidden = true; el.badge.hidden = true; return; }
    el.badge.hidden = false;
    el.badgeNum.textContent = '#' + c.num;
    el.badgeTitle.textContent = `${c.title} · ${c.part}`;
    el.info.hidden = false;
    el.info.innerHTML = `
      <div class="fi-top"><span class="fi-num">#${c.num}</span><span class="fi-part">${c.part}</span></div>
      <h4 class="fi-name">${c.title}</h4>
      <p class="fi-desc">${c.summary}</p>
      ${c.tip ? `<p class="fi-tip"><b>관찰 팁</b>${c.tip}</p>` : ''}
      ${c.limited ? `<p class="fi-lim">표현 한계 · ${c.limited}</p>` : ''}
      <p class="fi-srs">${srsLabel(c.num)}</p>`;
  }
  function setStateChip(text, cls) {
    el.chipState.textContent = text;
    el.chipState.className = 'chip' + (cls ? ' ' + cls : '');
  }

  /* ───────── animation engine ───────── */
  function cancelAnim() {
    if (S.raf) cancelAnimationFrame(S.raf);
    if (S.timer) { clearTimeout(S.timer); S.timer = 0; }
    S.raf = 0;
  }
  function playBell(intensity, duration, speed) {
    cancelAnim();
    const sp = speed || 1;
    const T = Math.max(0.05, duration * sp) * 1000;
    const t0 = performance.now();
    return new Promise((resolve) => {
      function step(now) {
        const t = (now - t0) / T;
        if (t >= 1) {
          S.raf = 0;
          draw(0);
          el.cmp.value = '0';
          el.cmpVal.textContent = '피크 0%';
          resolve();
          return;
        }
        const w = intensity * 0.5 * (1 - Math.cos(2 * Math.PI * t));
        draw(w);
        const pct = Math.round(clamp(w, 0, 1) * 100);
        el.cmp.value = String(pct);
        el.cmpVal.textContent = `피크 ${pct}%`;
        S.raf = requestAnimationFrame(step);
      }
      S.raf = requestAnimationFrame(step);
    });
  }
  function stopManual() {
    cancelAnim();
  }

  /* ───────── browse (catalog select) ───────── */
  let selToken = 0;
  async function selectCue(num, opts = {}) {
    const c = S.byNum[num];
    if (!c) return;
    cancelAnim();
    const token = ++selToken;
    S.cur = num; S.curCue = c;
    S.phase = 'loading';
    setStateChip('불러오는 중', '');
    el.chipPart.textContent = c.part;
    renderInfo(c);
    markCard();
    let imgs;
    try {
      imgs = await ensureCue(num);
    } catch (e) {
      if (token === selToken) setStateChip('오류', '');
      return;
    }
    if (token !== selToken) return;  // superseded by a newer selection / round
    S.curImg = imgs;
    draw(0);
    S.phase = 'idle';
    setStateChip('재생 중', 'live');
    if (opts.play !== false) {
      await playBell(1, 0.45, 1);
    }
    if (token === selToken && S.phase === 'idle') setStateChip('도감', 'ready');
  }

  /* ───────── quiz rounds ───────── */
  function setPrompt(text, cls) {
    el.prompt.textContent = text;
    el.prompt.className = 'qprompt' + (cls ? ' ' + cls : '');
  }
  function showChoices() { el.choices.hidden = false; el.result.hidden = true; }

  function pickCue(forceCue, preferSrs) {
    const pool = filtered();
    if (!pool.length) return null;
    if (forceCue) return forceCue;
    if (preferSrs) {
      const due = dueNums(pool);
      if (due.length) return S.byNum[due[0]];
    }
    const last = S.round && S.round.num;
    // bias toward items with SRS due or unseen
    const due = dueNums(pool);
    if (due.length && Math.random() < 0.35) {
      const cand = due.filter((n) => n !== last);
      if (cand.length) return S.byNum[cand[0]];
    }
    const cand = pool.filter((c) => c.num !== last);
    const src = cand.length ? cand : pool;
    return src[Math.floor(Math.random() * src.length)];
  }

  function buildOptions(cue, isFake, pool) {
    if (isFake) {
      const opts = [{ id: 'none', title: '변화 없음 (기준선)', part: '페이크' }];
      const others = shuffle(pool.filter((c) => c.num !== cue.num)).slice(0, 3);
      for (const c of others) opts.push({ id: c.num, title: c.title, part: c.part });
      return shuffle(opts);
    }
    const opts = [{ id: cue.num, title: cue.title, part: cue.part }];
    const same = shuffle(pool.filter((c) => c.num !== cue.num && c.part === cue.part));
    const rest = shuffle(pool.filter((c) => c.num !== cue.num && c.part !== cue.part));
    for (const c of [...same, ...rest]) {
      if (opts.length >= 4) break;
      opts.push({ id: c.num, title: c.title, part: c.part });
    }
    return shuffle(opts);
  }

  function renderChoices(opts) {
    el.choices.innerHTML = '<div class="choice-grid" id="f-choice-grid"></div>';
    const grid = $('#f-choice-grid');
    for (const o of opts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice' + (o.id === 'none' ? ' none' : '');
      b.dataset.id = o.id;
      b.innerHTML = `<span class="ca">${o.id === 'none' ? 'FAKE' : '#' + o.id + ' · ' + o.part}</span><div class="ct">${o.title}</div>`;
      b.addEventListener('click', () => answer(o.id));
      grid.appendChild(b);
    }
    showChoices();
  }

  let pendingCue = null; // forced cue for next round (from info card)

  async function startRound(opts = {}) {
    if (!S.ready) return;
    cancelAnim();
    const pool = filtered();
    if (!pool.length) {
      setPrompt('조건에 맞는 신호가 없습니다. 부위 필터나 검색어를 바꿔 주세요.', 'wait');
      return;
    }
    const cue = opts.cue || pickCue(pendingCue, opts.srs);
    pendingCue = null;
    if (!cue) {
      setPrompt(opts.srs ? '지금 복습할 신호가 없습니다. 먼저 관찰 시작을 눌러 훈련해 보세요.' : '출제할 신호가 없습니다.', 'wait');
      return;
    }
    S.srsMode = !!opts.srs;
    const wantFake = !!opts.fake || ((S.preset === 'hell' || S.fake) && Math.random() < FAKE_CHANCE);
    const isFake = wantFake && !opts.cue && !opts.noFake && pool.length >= 4;

    S.roundNo += 1;
    S.round = { num: cue.num, isFake, answered: false, ok: false, choices: null };
    S.phase = 'loading';
    const token = ++selToken;
    S.cur = cue.num; S.curCue = cue;
    el.result.hidden = true; el.choices.hidden = true; el.choices.innerHTML = '';
    el.badge.hidden = true; el.info.hidden = true;
    el.cmp.value = '0'; el.cmpVal.textContent = '피크 0%';
    el.round.textContent = `라운드 ${S.roundNo}`;
    el.chipPart.textContent = S.part === '전체' ? '전체' : S.part;
    setStateChip('준비', '');
    setPrompt('기준선을 준비하는 중…', 'wait');
    markCard();
    let imgs;
    try {
      imgs = await ensureCue(cue.num);
    } catch (e) {
      if (token === selToken) {
        S.phase = 'idle';
        setPrompt('이미지를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.', 'wait');
      }
      return;
    }
    if (token !== selToken) return;
    S.curImg = imgs;
    draw(0);
    S.phase = 'wait';
    setStateChip('대기', '');
    setPrompt('기준선 — 곧 미세표정이 스칩니다…', 'wait');
    await sleep(600 + Math.random() * 800);
    if (S.phase !== 'wait') return;
    S.phase = 'play';
    setStateChip('관찰', 'live');
    setPrompt('지금! 무엇이 바뀌었나요?', 'wait');
    if (!isFake) await playBell(S.intensity, S.duration, 1);
    else await sleep(S.duration * 1000);
    if (S.phase !== 'play') return;
    S.phase = 'answer';
    setStateChip('응답', 'ready');
    setPrompt('방금 스친 변화를 고르세요.', '');
    const opts2 = buildOptions(cue, isFake, pool);
    S.round.choices = opts2;
    renderChoices(opts2);
  }

  function answer(id) {
    const r = S.round;
    if (!r || r.answered || S.phase !== 'answer') return;
    r.answered = true;
    const ok = r.isFake ? id === 'none' : id === r.num;
    r.ok = ok;
    S.phase = 'result';
    for (const b of el.choices.querySelectorAll('.choice')) {
      b.disabled = true;
      if ((r.isFake && b.dataset.id === 'none') || (!r.isFake && b.dataset.id === r.num)) b.classList.add('correct');
      else if (b.dataset.id === id) b.classList.add('wrong');
    }
    // stats & SRS
    S.stats.n += 1; if (ok) S.stats.hit += 1;
    if (!r.isFake) {
      const now = Date.now();
      const rec = S.srs.items[r.num] || { box: 0, due: 0, n: 0, ok: 0 };
      rec.box = ok ? Math.min(rec.box + 1, 4) : 0;
      rec.due = now + BOX_DAYS[rec.box] * 86400000;
      rec.n += 1; if (ok) rec.ok += 1;
      S.srs.items[r.num] = rec;
      S.srs.total.n += 1; if (ok) S.srs.total.hit += 1;
      saveSRS();
    }
    // reveal answer
    const cue = S.byNum[r.num];
    el.badge.hidden = false;
    el.badgeNum.textContent = '#' + cue.num;
    el.badgeTitle.textContent = `${cue.title} · ${cue.part}`;
    el.chipPart.textContent = cue.part;
    setStateChip(ok ? '정답' : '오답', ok ? 'ready' : 'live');
    renderInfo(cue);
    markCard();
    el.result.hidden = false;
    el.result.innerHTML = `
      <div class="verdict-row">
        <span class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '정답' : '아차'}</span>
        <span class="rt">${r.isFake ? '페이크 라운드' : `SRS 박스 ${S.srs.items[r.num].box}`}</span>
      </div>
      ${r.isFake
        ? `<p class="rdesc">이번 라운드는 <b>변화 없음(기준선)</b>이었습니다. 아무 변화도 없을 때 '없음'을 고르는 것도 훈련입니다.</p>`
        : `<div class="rname">#${cue.num} ${cue.title} <small>${cue.part}${cue.status !== 'direct' && STATUS_KO[cue.status] ? ' · ' + STATUS_KO[cue.status] : ''}</small></div>
           <p class="rdesc">${cue.summary}</p>
           ${cue.tip ? `<p class="rtip"><b>관찰 팁</b>${cue.tip}</p>` : ''}
           ${cue.limited ? `<p class="rmine">표현 한계 · ${cue.limited}</p>` : ''}
           <p class="rsrs">${srsLabel(cue.num)}</p>`}
      <div class="f205-actions">
        <button id="f-next" class="btn primary" type="button">다음 문제</button>
        <button id="f-again" class="btn ghost" type="button">정답 장면 다시 보기</button>
      </div>`;
    $('#f-next').addEventListener('click', () => startRound({ srs: S.srsMode }));
    $('#f-again').addEventListener('click', () => {
      if (r.isFake) return;
      setStateChip('재생', 'live');
      playBell(1, 0.5, 1).then(() => setStateChip(ok ? '정답' : '오답', ok ? 'ready' : 'live'));
    });
    updateSrsUI();
  }

  /* ───────── settings ───────── */
  function syncSetupUI() {
    for (const b of el.preset.querySelectorAll('button')) {
      b.classList.toggle('on', b.dataset.preset === S.preset);
    }
    el.rngInt.value = String(Math.round(S.intensity * 100));
    el.outInt.textContent = `${Math.round(S.intensity * 100)}%`;
    el.rngDur.value = String(Math.round(S.duration * 100));
    el.outDur.textContent = `${S.duration.toFixed(2)}초`;
    el.chkFake.checked = S.fake;
  }
  function applyPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    S.preset = name; S.intensity = p.intensity; S.duration = p.duration; S.fake = p.fake;
    syncSetupUI();
  }
  function markCustom() {
    S.preset = '';
    for (const b of el.preset.querySelectorAll('button')) b.classList.remove('on');
  }
  el.preset.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-preset]');
    if (b) applyPreset(b.dataset.preset);
  });
  el.rngInt.addEventListener('input', () => {
    S.intensity = Number(el.rngInt.value) / 100; el.outInt.textContent = `${el.rngInt.value}%`; markCustom();
  });
  el.rngDur.addEventListener('input', () => {
    S.duration = Number(el.rngDur.value) / 100; el.outDur.textContent = `${S.duration.toFixed(2)}초`; markCustom();
  });
  el.chkFake.addEventListener('change', () => { S.fake = el.chkFake.checked; });
  el.reset.addEventListener('click', () => {
    S.srs = { v: 1, items: {}, total: { n: 0, hit: 0 } };
    S.stats = { n: 0, hit: 0 };
    S.roundNo = 0;
    saveSRS(); updateSrsUI();
    el.round.textContent = '라운드 1';
    if (S.curCue) renderInfo(S.curCue);
  });

  /* ───────── controls ───────── */
  el.start.addEventListener('click', () => startRound({}));
  el.srsStart.addEventListener('click', () => startRound({ srs: true }));
  el.replay.addEventListener('click', () => {
    if (!S.curImg) return;
    S.phase = S.phase === 'wait' || S.phase === 'play' ? S.phase : 'idle';
    setStateChip('재생', 'live');
    playBell(S.intensity, S.duration, 1).then(() => setStateChip('재생 완료', 'ready'));
  });
  el.slow.addEventListener('click', () => {
    if (!S.curImg) return;
    setStateChip('0.25× 슬로우', 'live');
    playBell(S.intensity, S.duration, 4).then(() => setStateChip('재생 완료', 'ready'));
  });
  el.nextSig.addEventListener('click', () => {
    if (S.phase === 'wait' || S.phase === 'play' || S.phase === 'answer') return;
    const pool = filtered();
    if (!pool.length) return;
    const cand = pool.filter((c) => c.num !== S.cur);
    const c = (cand.length ? cand : pool)[Math.floor(Math.random() * (cand.length ? cand.length : pool.length))];
    selectCue(c.num, { play: true });
  });
  el.cmp.addEventListener('input', () => {
    stopManual();
    const v = Number(el.cmp.value);
    el.cmpVal.textContent = `피크 ${v}%`;
    draw(v / 100);
  });
  el.search.addEventListener('input', () => {
    S.query = el.search.value;
    renderGrid(); updateSrsUI();
  });
  el.search.addEventListener('search', () => {
    S.query = el.search.value;
    renderGrid(); updateSrsUI();
  });

  /* ───────── prefetch ───────── */
  let prefetching = false;
  async function prefetch() {
    if (prefetching) return;
    prefetching = true;
    try {
      await ensureBase();
      const pool = shuffle(filtered()).slice(0, 12);
      for (const c of pool) {
        await loadImg(PEAK_SRC(c.num)).catch(() => {});
      }
    } finally { prefetching = false; }
  }

  /* ───────── boot ───────── */
  (async function boot() {
    S.srs = loadSRS();
    S.stats = { n: 0, hit: 0 };
    applyPreset('hard');
    try {
      const res = await fetch(MANIFEST_URL);
      const data = await res.json();
      S.items = data.items || [];
      S.byNum = Object.fromEntries(S.items.map((c) => [c.num, c]));
      S.ready = true;
    } catch (e) {
      setPrompt('신호 목록을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.', 'wait');
    }
    renderChips();
    renderGrid();
    updateSrsUI();
    try { await ensureBase(); } catch (e) { /* ignore */ }
    draw(0);
    setStateChip('대기', '');
    el.chipPart.textContent = '전체';

    window.addEventListener('t3d:tab', (ev) => {
      if (ev.detail === 'face205') {
        if (S.phase === 'idle' && !S.curImg && S.ready) {
          const pool = filtered();
          if (pool.length) selectCue(pool[0].num, { play: false });
        }
        prefetch();
      }
    });
    window.__t3dFace = {
      state: S, items: S.items, byNum: S.byNum,
      start: startRound, answer, selectCue, replay: () => el.replay.click(), slow: () => el.slow.click(),
      setPart: (p) => { S.part = p; renderChips(); renderGrid(); updateSrsUI(); },
      setQuery: (q) => { S.query = q; el.search.value = q; renderGrid(); updateSrsUI(); },
      applyPreset, setTab: (t) => window.__t3d && window.__t3d.setTab(t),
      filtered, errs: () => window.__errs
    };
  })();
}
