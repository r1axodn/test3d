/* test3d v3.0 — Real-Human Face Micro-Expression Trainer
   Canvas engine: baseline*(1-w) + peak*w with a smooth cosine-bell envelope.
   Zero external dependencies. All state lives in localStorage (this browser only). */

const SIGNALS = [
  {
    id: 'au14_contempt', ko: '한쪽 입꼬리 경멸', au: 'AU14', part: '입',
    en: 'Unilateral contempt smirk',
    desc: '한쪽 입꼬리만 살짝 들어 올라가며 비대칭 미소가 스칩니다. 경멸·우월감이 순간적으로 새어 나올 때 나오는 신호입니다.',
    tip: '양 입꼬리를 나란히 보지 말고 한쪽 입꼬리와 그쪽 볼의 주름만 따로 비교하세요. 눈은 웃지 않습니다.',
    near: ['au12_social_smirk', 'au6_12_duchenne', 'au1_4_24_tension']
  },
  {
    id: 'au1_4_24_tension', ko: '안쪽 눈썹·입술 긴장', au: 'AU1+4+24', part: '눈썹·입',
    en: 'Inner brow raise + lip press',
    desc: '안쪽 눈썹이 살짝 모이며 올라가고 입술을 안으로 꽉 다뭅니다. 불안·걱정을 참는 긴장의 신호입니다.',
    tip: '미간 위 안쪽 눈썹만 먼저 보세요. 입술이 얇아지며 꾹 다무는지 함께 확인합니다.',
    near: ['au4_anger', 'au23_24_lip_press', 'au1_2_5_surprise']
  },
  {
    id: 'au4_anger', ko: '눈썹 찌푸림 (미세 분노)', au: 'AU4', part: '눈썹',
    en: 'Brow lowerer',
    desc: '양쪽 눈썹이 아래로 내려가고 미간에 세로 주름이 잡힙니다. 턱에 미세한 힘이 들어갑니다.',
    tip: '눈썹이 올라가는지 내려가는지부터 보세요. 미간 주름이 생기면 분노(AU4), 안쪽이 올라가면 긴장(AU1+4)입니다.',
    near: ['au1_4_24_tension', 'au23_24_lip_press', 'au9_10_disgust']
  },
  {
    id: 'au1_2_5_surprise', ko: '순간 놀람', au: 'AU1+2+5', part: '눈썹·눈',
    en: 'Brow raise + upper eyelid widen',
    desc: '눈썹이 위로 들리고 윗눈꺼풀이 올라가 눈이 커집니다. 아주 짧게 스치는 놀람입니다.',
    tip: '눈동자보다 윗눈꺼풀 아래 흰자가 넓어지는지, 이마에 가로 주름이 생기는지 봅니다.',
    near: ['au4_anger', 'au9_10_disgust', 'au6_12_duchenne']
  },
  {
    id: 'au9_10_disgust', ko: '콧등·윗입술 찡그림', au: 'AU9+10', part: '코·입',
    en: 'Nose wrinkle + upper lip raise',
    desc: '콧등에 주름이 잡히고 윗입술이 올라가 윗니가 살짝 보입니다. 혐오·역겨움의 신호입니다.',
    tip: '콧방울과 윗입술이 함께 들리는지 보세요. 눈이 가늘어지는 것도 단서입니다.',
    near: ['au4_anger', 'au1_2_5_surprise', 'au23_24_lip_press']
  },
  {
    id: 'au23_24_lip_press', ko: '입술 꽉 다물기', au: 'AU23+24', part: '입',
    en: 'Lip tighten + lip press',
    desc: '입술을 안으로 말아 꾹 다물고 입꼬리가 살짝 내려갑니다. 말을 참거나 불쾌감을 누를 때 나옵니다.',
    tip: '입술이 얇아지고 입꼬리가 안쪽으로 당겨지며 턱 끝에 힘이 들어갑니다.',
    near: ['au1_4_24_tension', 'au4_anger', 'au9_10_disgust']
  },
  {
    id: 'au6_12_duchenne', ko: '진심 미소 (듀센)', au: 'AU6+12', part: '입·눈',
    en: 'Duchenne smile',
    desc: '입꼬리가 올라가며 볼이 올라가고 눈가에 잔주름이 생깁니다. 진짜 기쁨의 미소입니다.',
    tip: '입보다 눈부터 — 눈가 잔주름과 볼의 상승, 가늘어진 눈을 확인하세요.',
    near: ['au12_social_smirk', 'au14_contempt', 'au1_2_5_surprise']
  },
  {
    id: 'au12_social_smirk', ko: '가짜/예의 미소', au: 'AU12', part: '입',
    en: 'Non-Duchenne social smile',
    desc: '입꼬리만 올라가는 예의상 미소입니다. 눈은 웃지 않고 눈가 주름도 생기지 않습니다.',
    tip: '입꼬리만 움직이고 볼과 눈가가 가만히 있으면 예의 미소입니다.',
    near: ['au6_12_duchenne', 'au14_contempt', 'au23_24_lip_press']
  },
  {
    id: 'gaze_aversion', ko: '시선 회피', au: '시선', part: '눈',
    en: 'Gaze aversion',
    desc: '고개는 그대로인데 눈동자만 옆으로 살짝 피했다가 돌아옵니다. 불안·회피의 신호입니다.',
    tip: '얼굴 전체가 아니라 눈동자만 추적하세요. 고개가 돌아가지 않는 것이 핵심입니다.',
    near: ['eye_block', 'au1_2_5_surprise', 'au1_4_24_tension']
  },
  {
    id: 'eye_block', ko: '스트레스 눈 차단', au: '눈 차단', part: '눈',
    en: 'Prolonged eye block',
    desc: '눈을 천천히 오래(~0.5초) 감았다가 뜹니다. 뇌가 스트레스·위협을 잠시 차단하려는 반응입니다.',
    tip: '자연스러운 깜빡임보다 느리고 길게 감깁니다. 눈꺼풀 아래로 시선이 내려갑니다.',
    near: ['gaze_aversion', 'au1_4_24_tension', 'au23_24_lip_press']
  }
];

const SIG_BY_ID = Object.fromEntries(SIGNALS.map(s => [s.id, s]));
const SEX_KO = { male: '남성', female: '여성' };
const PRESETS = {
  beginner: { intensity: 0.75, duration: 0.55, fake: false },
  mid: { intensity: 0.45, duration: 0.30, fake: false },
  hard: { intensity: 0.30, duration: 0.18, fake: false },
  hell: { intensity: 0.20, duration: 0.14, fake: true }
};
const BOX_DAYS = [0, 1, 3, 7, 14];
const FAKE_CHANCE = 0.20;
const SRS_KEY = 't3d_v3_srs_v1';
const SET_KEY = 't3d_v3_settings_v1';
const W = 540, H = 720;

/* ───────── helpers ───────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const frameSrc = (sex, id, kind) => `assets/v3/${sex}_${id}_${kind}.webp`;
const clipSrc = (sex, id) => `assets/v3/${sex}_${id}.mp4`;

/* ───────── state ───────── */
const state = {
  tab: 'train',
  person: 'random',
  preset: 'hard',
  intensity: 0.30,
  duration: 0.18,
  fake: false,
  listMode: false,
  srs: null,
  lastId: null,
  roundNo: 0,
  round: null,
  phase: 'idle',
  tAnswer: 0,
  catalogSex: 'male',
  curPair: null
};

function defaultSRS() {
  return { v: 1, signals: {}, fake: { hit: 0, total: 0 }, total: { n: 0, hit: 0 } };
}
function loadSRS() {
  try {
    const raw = JSON.parse(localStorage.getItem(SRS_KEY) || 'null');
    if (raw && typeof raw === 'object' && raw.signals) {
      raw.fake = raw.fake || { hit: 0, total: 0 };
      raw.total = raw.total || { n: 0, hit: 0 };
      return raw;
    }
  } catch (e) { /* ignore */ }
  return defaultSRS();
}
function saveSRS() {
  try { localStorage.setItem(SRS_KEY, JSON.stringify(state.srs)); } catch (e) { /* ignore */ }
}
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SET_KEY) || 'null');
    if (s && typeof s === 'object') {
      if (['male', 'female', 'random'].includes(s.person)) state.person = s.person;
      if (['beginner', 'mid', 'hard', 'hell', 'custom'].includes(s.preset)) state.preset = s.preset;
      if (Number.isFinite(s.intensity)) state.intensity = clamp(s.intensity, 0.10, 1);
      if (Number.isFinite(s.duration)) state.duration = clamp(s.duration, 0.10, 0.80);
      state.fake = !!s.fake;
      state.listMode = !!s.listMode;
    }
  } catch (e) { /* ignore */ }
}
function saveSettings() {
  try {
    localStorage.setItem(SET_KEY, JSON.stringify({
      person: state.person, preset: state.preset, intensity: state.intensity,
      duration: state.duration, fake: state.fake, listMode: state.listMode
    }));
  } catch (e) { /* ignore */ }
}

/* ───────── image cache ───────── */
const imgs = new Map();
function getImg(src) {
  return new Promise((resolve, reject) => {
    let im = imgs.get(src);
    if (im) {
      if (im.complete && im.naturalWidth) resolve(im);
      else {
        im.addEventListener('load', () => resolve(im), { once: true });
        im.addEventListener('error', () => reject(new Error(src)), { once: true });
      }
      return;
    }
    im = new Image();
    im.decoding = 'async';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error(src));
    im.src = src;
    imgs.set(src, im);
  });
}
async function ensurePair(sex, id) {
  const [base, peak] = await Promise.all([
    getImg(frameSrc(sex, id, 'base')),
    getImg(frameSrc(sex, id, 'peak'))
  ]);
  return { base, peak };
}

/* ───────── canvas draw ───────── */
function drawAt(ctx, pair, w) {
  if (!pair) return;
  ctx.globalAlpha = 1;
  ctx.drawImage(pair.base, 0, 0, W, H);
  if (w > 0.002) {
    ctx.globalAlpha = clamp(w, 0, 1);
    ctx.drawImage(pair.peak, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}

/* ───────── DOM refs ───────── */
const stage = $('#stage'), sctx = stage.getContext('2d');
const stageVideo = $('#stage-video');
const chipSex = $('#chip-sex'), chipState = $('#chip-state');
const cover = $('#cover');
const tools = $('#tools'), cmpwrap = $('#cmpwrap');
const cmpSlider = $('#cmp'), cmpVal = $('#cmp-val');
const qRound = $('#q-round'), qStats = $('#q-stats'), qPrompt = $('#q-prompt');
const qChoices = $('#q-choices'), qResult = $('#q-result');
const segPerson = $('#seg-person'), segPreset = $('#seg-preset');
const rngInt = $('#rng-int'), outInt = $('#out-int');
const rngDur = $('#rng-dur'), outDur = $('#out-dur');
const chkFake = $('#chk-fake'), chkList = $('#chk-list');
const srsNote = $('#srs-note');

/* ───────── animation ───────── */
let rafStage = 0, pauseTimer = 0;

function cancelStageAnim() {
  if (rafStage) { cancelAnimationFrame(rafStage); rafStage = 0; }
}

function animateBell(pair, duration, intensity, onDone) {
  cancelStageAnim();
  const t0 = performance.now();
  function step(now) {
    const t = (now - t0) / 1000;
    if (t >= duration) {
      rafStage = 0;
      drawAt(sctx, pair, 0);
      if (onDone) onDone();
      return;
    }
    const w = intensity * 0.5 * (1 - Math.cos((2 * Math.PI * t) / duration));
    drawAt(sctx, pair, w);
    rafStage = requestAnimationFrame(step);
  }
  rafStage = requestAnimationFrame(step);
}

/* ───────── video overlay (원본 영상 보기) ───────── */
function showStageVideo(sex, id) {
  stageVideo.src = clipSrc(sex, id);
  stageVideo.hidden = false;
  const p = stageVideo.play();
  if (p && p.catch) p.catch(() => {});
}
function hideStageVideo() {
  if (!stageVideo.hidden) {
    stageVideo.pause();
    stageVideo.hidden = true;
    stageVideo.removeAttribute('src');
    try { stageVideo.load(); } catch (e) { /* ignore */ }
  }
  const b = $('#btn-video');
  if (b) { b.classList.remove('on'); b.textContent = '원본 영상 보기'; }
}

/* ───────── setup / settings UI ───────── */
function syncSetupUI() {
  $$('button', segPerson).forEach(b => b.classList.toggle('on', b.dataset.person === state.person));
  $$('button', segPreset).forEach(b => b.classList.toggle('on', b.dataset.preset === state.preset));
  rngInt.value = String(Math.round(state.intensity * 100));
  outInt.textContent = `${Math.round(state.intensity * 100)}%`;
  rngDur.value = String(Math.round(state.duration * 100));
  outDur.textContent = `${state.duration.toFixed(2)}초`;
  chkFake.checked = state.fake;
  chkList.checked = state.listMode;
  const tot = state.srs.total || { n: 0, hit: 0 };
  const pct = tot.n ? Math.round((tot.hit / tot.n) * 100) : 0;
  qStats.textContent = `적중 ${tot.hit}/${tot.n} · ${pct}%`;
  const learned = Object.values(state.srs.signals).filter(r => (r.box || 0) >= 2).length;
  srsNote.textContent = `누적 ${tot.n}라운드 · 익힘 ${learned}/10 · 기록은 이 브라우저에만 저장됩니다`;
}

function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  state.preset = name;
  state.intensity = p.intensity;
  state.duration = p.duration;
  state.fake = p.fake;
  saveSettings();
  syncSetupUI();
}

function markCustom() {
  if (state.preset !== 'custom') {
    state.preset = 'custom';
    saveSettings();
  }
  syncSetupUI();
}

/* ───────── game flow ───────── */
function pickSignal() {
  const now = Date.now();
  const due = [];
  for (const s of SIGNALS) {
    const r = state.srs.signals[s.id];
    if (!r || (r.box || 0) < 2 || (r.due || 0) <= now) due.push(s);
  }
  const pool = (Math.random() < 0.65 && due.length) ? due : SIGNALS;
  let cands = pool.filter(s => s.id !== state.lastId);
  if (!cands.length) cands = SIGNALS.filter(s => s.id !== state.lastId);
  if (!cands.length) cands = SIGNALS;
  const sig = cands[Math.floor(Math.random() * cands.length)];
  state.lastId = sig.id;
  return sig;
}

function buildOptions(sig, roundIsFake) {
  let ids;
  if (state.listMode) {
    ids = SIGNALS.map(s => s.id);
  } else if (roundIsFake) {
    ids = shuffle(SIGNALS.map(s => s.id)).slice(0, 4);
  } else {
    const near = (sig.near || []).filter(x => x !== sig.id && SIG_BY_ID[x]).slice(0, 3);
    const pool = near.slice();
    while (pool.length < 3) {
      const c = SIGNALS[Math.floor(Math.random() * SIGNALS.length)].id;
      if (c !== sig.id && !pool.includes(c)) pool.push(c);
    }
    ids = shuffle([sig.id, ...pool.slice(0, 3)]);
  }
  if (state.fake) ids.push('__none__');
  return shuffle(ids);
}

async function startRound() {
  if (state.phase === 'loading' || state.phase === 'pause' || state.phase === 'flash') return;
  clearTimeout(pauseTimer);
  cancelStageAnim();
  hideStageVideo();

  state.phase = 'loading';
  qResult.hidden = true; qResult.innerHTML = '';
  qChoices.hidden = true; qChoices.innerHTML = '';
  tools.hidden = true; cmpwrap.hidden = true;
  cmpSlider.value = '0'; cmpVal.textContent = '피크 0%';
  qPrompt.textContent = '준비 중…';
  qPrompt.classList.remove('wait');
  updateChips();

  const roundIsFake = state.fake && Math.random() < FAKE_CHANCE;
  const sex = state.person === 'random' ? (Math.random() < 0.5 ? 'male' : 'female') : state.person;
  const sig = pickSignal();

  let pair;
  try {
    pair = await ensurePair(sex, sig.id);
  } catch (err) {
    state.phase = 'idle';
    qPrompt.textContent = '이미지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
    updateChips();
    return;
  }
  state.roundNo += 1;
  state.round = {
    no: state.roundNo, sig, sex, fake: roundIsFake, pair,
    options: buildOptions(sig, roundIsFake),
    intensity: state.intensity, duration: state.duration,
    answered: false, ok: false, pick: null, rt: 0
  };
  state.curPair = pair;
  drawAt(sctx, pair, 0);

  state.phase = 'pause';
  qRound.textContent = `라운드 ${state.roundNo}`;
  updateChips();

  const pauseMs = 600 + Math.random() * 800;  // 0.6 – 1.4 s baseline pause
  pauseTimer = setTimeout(() => {
    if (!state.round || state.phase !== 'pause') return;
    state.phase = 'flash';
    updateChips();
    const r = state.round;
    animateBell(r.pair, r.duration, r.fake ? 0 : r.intensity, () => {
      if (state.round === r && !r.answered) showAnswerPrompt();
    });
  }, pauseMs);
}

function showAnswerPrompt() {
  state.phase = 'answer';
  state.tAnswer = performance.now();
  renderChoices();
  updateChips();
}

function renderChoices() {
  const r = state.round;
  if (!r) return;
  qChoices.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'choice-grid' + (state.listMode ? ' list' : '');
  r.options.forEach(id => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice';
    b.dataset.id = id;
    if (id === '__none__') {
      b.classList.add('none');
      b.innerHTML = '<span class="ct">변화 없음</span><span class="ca">기준선</span>';
    } else {
      const s = SIG_BY_ID[id];
      b.innerHTML = `<span class="ct">${s.ko}</span><span class="ca">${s.au}</span>`;
    }
    b.addEventListener('click', () => answer(id));
    grid.appendChild(b);
  });
  qChoices.appendChild(grid);
  qChoices.hidden = false;
  qPrompt.classList.remove('wait');
  qPrompt.textContent = r.fake || !state.fake ? '무엇이 바뀌었나요?' : '무엇이 바뀌었나요? (변화가 없었다면 ‘변화 없음’)';
  updateChips();
}

function answer(id) {
  const r = state.round;
  if (!r || r.answered || state.phase !== 'answer') return;
  r.answered = true;
  r.pick = id;
  r.rt = Math.max(0, performance.now() - state.tAnswer);
  r.ok = r.fake ? id === '__none__' : id === r.sig.id;
  state.phase = 'result';
  qPrompt.textContent = '';
  qPrompt.classList.remove('wait');

  // mark choices
  $$('.choice', qChoices).forEach(b => {
    b.disabled = true;
    const bid = b.dataset.id;
    if (r.fake) {
      if (bid === '__none__') b.classList.add(r.ok ? 'correct' : 'wrong');
      else if (bid === id && !r.ok) b.classList.add('wrong');
    } else {
      if (bid === r.sig.id) b.classList.add('correct');
      else if (bid === id && !r.ok) b.classList.add('wrong');
    }
  });

  // SRS update
  const srs = state.srs;
  srs.total.n += 1;
  if (r.ok) srs.total.hit += 1;
  if (r.fake) {
    srs.fake.total += 1;
    if (r.ok) srs.fake.hit += 1;
  } else {
    const cur = srs.signals[r.sig.id] || { box: 0, due: 0, seen: 0, right: 0, wrong: 0 };
    cur.seen += 1;
    if (r.ok) {
      cur.right += 1;
      cur.box = Math.min(4, (cur.box || 0) + 1);
      cur.due = Date.now() + BOX_DAYS[cur.box] * 86400000;
    } else {
      cur.wrong += 1;
      cur.box = 0;
      cur.due = Date.now();
    }
    srs.signals[r.sig.id] = cur;
  }
  saveSRS();
  renderResult();
  syncSetupUI();
  updateChips();

  // replay tools only for real rounds
  if (!r.fake) {
    tools.hidden = false;
    cmpwrap.hidden = false;
    const slow = $('#btn-slow'), again = $('#btn-replay'), vid = $('#btn-video');
    slow.disabled = false; again.disabled = false; vid.disabled = false;
  } else {
    tools.hidden = true;
    cmpwrap.hidden = true;
  }
}

function renderResult() {
  const r = state.round;
  const ok = r.ok;
  let html = '';
  html += `<div class="verdict-row"><span class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '적중' : '오답'}</span>` +
          `<span class="rt">${(r.rt / 1000).toFixed(2)}초</span></div>`;

  if (r.fake) {
    html += `<div class="rname"><span>변화 없음 <small>(기준선)</small></span><span class="au">페이크</span></div>`;
    if (!ok) {
      const picked = r.pick === '__none__' ? null : SIG_BY_ID[r.pick];
      html += `<p class="rmine">내 선택 · ${picked ? picked.ko : '—'}</p>`;
      html += `<p class="rdesc">표정은 나타나지 않았는데 변화로 읽었습니다. 기준선의 미세한 흔들림을 표정으로 착각한 <b>오경보</b>입니다.</p>`;
    } else {
      html += `<p class="rdesc">표정이 없는 라운드였습니다. 아무 변화도 확신할 수 없을 때 “변화 없음”을 고르는 것도 실전의 절반입니다.</p>`;
    }
    html += `<p class="rtip"><b>실전 팁</b> 확신이 없을수록 억지로 신호를 만들지 말고 기준선을 먼저 떠올리세요.</p>`;
    html += `<div class="rsrs">페이크 적중 ${state.srs.fake.hit}/${state.srs.fake.total}</div>`;
  } else {
    const s = r.sig;
    const rec = state.srs.signals[s.id];
    html += `<div class="rname"><span>${s.ko}</span><span class="au">${s.au}</span></div>`;
    if (!ok) {
      const picked = r.pick === '__none__' ? null : SIG_BY_ID[r.pick];
      html += `<p class="rmine">내 선택 · ${picked ? picked.ko : '변화 없음'}</p>`;
    }
    html += `<p class="rdesc">${s.desc}</p>`;
    html += `<p class="rtip"><b>관찰 팁</b> ${s.tip}</p>`;
    const when = rec.box === 0 ? '오늘 복습 대기' : `${BOX_DAYS[rec.box]}일 후 복습`;
    html += `<div class="rsrs">SRS 박스 ${rec.box} · ${when}</div>`;
  }
  html += `<button id="btn-next" class="btn primary wide" type="button">다음 라운드 →</button>`;
  qResult.innerHTML = html;
  qResult.hidden = false;
  $('#btn-next').addEventListener('click', startRound);
}

/* ───────── UI state sync ───────── */
function updateChips() {
  const ph = state.phase;
  cover.hidden = ph !== 'idle';
  chipState.hidden = ph === 'idle';
  if (state.phase === 'idle') {
    chipSex.hidden = true;
  } else if (state.round) {
    chipSex.hidden = false;
    chipSex.textContent = SEX_KO[state.round.sex];
  }
  chipState.classList.remove('live', 'ready');
  if (ph === 'idle') { chipState.textContent = '대기'; }
  else if (ph === 'loading') { chipState.textContent = '준비 중'; }
  else if (ph === 'pause' || ph === 'flash') { chipState.textContent = '관찰 중'; chipState.classList.add('live'); }
  else if (ph === 'answer') { chipState.textContent = '답변 대기'; chipState.classList.add('live'); }
  else if (ph === 'result') { chipState.textContent = '결과'; chipState.classList.add('ready'); }

  if (ph === 'loading') { qPrompt.textContent = '준비 중…'; qPrompt.classList.remove('wait'); }
  else if (ph === 'pause' || ph === 'flash') {
    qPrompt.textContent = '기준선 … 곧 표정이 스칩니다.';
    qPrompt.classList.add('wait');
  } else if (ph === 'idle') {
    qPrompt.textContent = '관찰 시작을 누르면 기준선 뒤에 미세표정이 한 번 스칩니다.';
    qPrompt.classList.remove('wait');
    qRound.textContent = state.roundNo ? `라운드 ${state.roundNo}` : '라운드 1';
  }
}

/* ───────── replay tools ───────── */
function replay(speed) {
  const r = state.round;
  if (!r || state.phase !== 'result' || r.fake) return;
  if (r.answered && performance.now() < state.tAnswer) return;
  hideStageVideo();
  cancelStageAnim();
  cmpSlider.value = '0'; cmpVal.textContent = '피크 0%';
  const dur = r.duration / speed;
  animateBell(r.pair, dur, r.intensity, () => { /* keep baseline */ });
}

cmpSlider.addEventListener('input', () => {
  const r = state.round;
  if (!r || state.phase !== 'result' || r.fake) return;
  hideStageVideo();
  cancelStageAnim();
  const v = Number(cmpSlider.value);
  cmpVal.textContent = `피크 ${v}%`;
  drawAt(sctx, r.pair, v / 100);
});

$('#btn-slow').addEventListener('click', () => replay(0.25));
$('#btn-replay').addEventListener('click', () => replay(1));
$('#btn-video').addEventListener('click', () => {
  const r = state.round;
  if (!r || r.fake) return;
  if (stageVideo.hidden) {
    cancelStageAnim();
    showStageVideo(r.sex, r.sig.id);
    $('#btn-video').classList.add('on');
    $('#btn-video').textContent = '캔버스로 보기';
  } else {
    hideStageVideo();
    cmpSlider.value = '0';
    cmpVal.textContent = '피크 0%';
    drawAt(sctx, r.pair, 0);
  }
});

/* ───────── setup events ───────── */
$('#btn-cover-start').addEventListener('click', startRound);

segPerson.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-person]');
  if (!b) return;
  state.person = b.dataset.person;
  saveSettings();
  syncSetupUI();
});

segPreset.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-preset]');
  if (!b) return;
  applyPreset(b.dataset.preset);
});

rngInt.addEventListener('input', () => {
  state.intensity = clamp(Number(rngInt.value) / 100, 0.10, 1);
  markCustom();
});
rngDur.addEventListener('input', () => {
  state.duration = clamp(Number(rngDur.value) / 100, 0.10, 0.80);
  markCustom();
});
chkFake.addEventListener('change', () => {
  state.fake = chkFake.checked;
  saveSettings();
  syncSetupUI();
});
chkList.addEventListener('change', () => {
  state.listMode = chkList.checked;
  saveSettings();
  syncSetupUI();
});
$('#btn-reset').addEventListener('click', () => {
  if (!window.confirm('훈련 기록과 SRS 복습 기록을 초기화할까요?')) return;
  state.srs = defaultSRS();
  saveSRS();
  syncSetupUI();
  renderCatalog();
});

/* ───────── catalog ───────── */
const catGrid = $('#cat-grid');
const segCatSex = $('#seg-cat-sex');

function renderCatalog() {
  if (!catGrid) return;
  catGrid.innerHTML = '';
  const sex = state.catalogSex;
  $$('button', segCatSex).forEach(b => b.classList.toggle('on', b.dataset.sex === sex));
  SIGNALS.forEach(s => {
    const rec = state.srs.signals[s.id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat-card';
    b.dataset.id = s.id;
    b.setAttribute('aria-label', `${s.ko} 재생`);
    b.innerHTML =
      `<div class="cat-thumb"><img loading="lazy" src="${frameSrc(sex, s.id, 'base')}" alt="${s.ko} — ${SEX_KO[sex]} 기준선">` +
      `<span class="cat-play" aria-hidden="true"></span></div>` +
      `<div class="cat-meta"><span class="cat-name">${s.ko}</span><span class="cat-au">${s.au}</span></div>` +
      (rec && rec.box >= 2 ? '<span class="cat-master">익힘</span>' : '');
    b.addEventListener('click', () => openDetail(sex, s));
    catGrid.appendChild(b);
  });
}

segCatSex.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-sex]');
  if (!b) return;
  state.catalogSex = b.dataset.sex;
  renderCatalog();
});

/* ───────── catalog detail sheet ───────── */
const detail = $('#detail');
const dCanvas = $('#d-canvas'), dctx = dCanvas.getContext('2d');
const dVideo = $('#d-video');
const dCmp = $('#d-cmp'), dCmpVal = $('#d-cmpval');
const dState = { sex: 'male', sig: null, pair: null };
let dRaf = 0, dTimer = 0;

function cancelDetailAnim() {
  if (dRaf) { cancelAnimationFrame(dRaf); dRaf = 0; }
  clearTimeout(dTimer);
}

function detailDraw(w) {
  drawAt(dctx, dState.pair, w);
}

function detailBell(speed) {
  if (!dState.pair) return;
  cancelDetailAnim();
  hideDetailVideo();
  const duration = 0.9 / speed;
  const t0 = performance.now();
  function step(now) {
    const t = (now - t0) / 1000;
    if (t >= duration) { dRaf = 0; detailDraw(0); return; }
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * t) / duration));
    detailDraw(w);
    dRaf = requestAnimationFrame(step);
  }
  dRaf = requestAnimationFrame(step);
}

function hideDetailVideo() {
  if (!dVideo.hidden) {
    dVideo.pause();
    dVideo.hidden = true;
    dVideo.removeAttribute('src');
    try { dVideo.load(); } catch (e) { /* ignore */ }
  }
  const b = $('#d-vidbtn');
  if (b) { b.classList.remove('on'); b.textContent = '원본 영상 보기'; }
}

async function openDetail(sex, sig) {
  dState.sex = sex; dState.sig = sig;
  $('#d-aucode').textContent = sig.au;
  $('#d-name').textContent = sig.ko;
  $('#d-desc').textContent = sig.desc;
  $('#d-tip').textContent = sig.tip;
  $('#d-sex').textContent = SEX_KO[sex];
  const rec = state.srs.signals[sig.id];
  $('#d-srs').textContent = rec
    ? `SRS 박스 ${rec.box} · ${rec.box === 0 ? '오늘 복습 대기' : BOX_DAYS[rec.box] + '일 후 복습'}`
    : '아직 학습 기록이 없습니다';
  dCmp.value = '0'; dCmpVal.textContent = '피크 0%';
  detail.hidden = false;
  document.body.classList.add('lock');
  cancelDetailAnim();
  hideDetailVideo();
  try {
    dState.pair = await ensurePair(sex, sig.id);
  } catch (err) {
    dState.pair = null;
    return;
  }
  if (detail.hidden) return;
  detailDraw(0);
  dTimer = setTimeout(() => { if (!detail.hidden && dState.pair) detailBell(1); }, 220);
}

function closeDetail() {
  cancelDetailAnim();
  hideDetailVideo();
  detail.hidden = true;
  document.body.classList.remove('lock');
  dState.pair = null;
}

$('#d-close').addEventListener('click', closeDetail);
$('.detail-scrim').addEventListener('click', closeDetail);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !detail.hidden) closeDetail();
});
$('#d-replay').addEventListener('click', () => detailBell(1));
$('#d-slow').addEventListener('click', () => detailBell(0.25));
$('#d-vidbtn').addEventListener('click', () => {
  const s = dState.sig; if (!s) return;
  if (dVideo.hidden) {
    cancelDetailAnim();
    dVideo.src = clipSrc(dState.sex, s.id);
    dVideo.hidden = false;
    const p = dVideo.play(); if (p && p.catch) p.catch(() => {});
    $('#d-vidbtn').classList.add('on');
    $('#d-vidbtn').textContent = '캔버스로 보기';
  } else {
    hideDetailVideo();
    detailDraw(0);
  }
});
dCmp.addEventListener('input', () => {
  if (!dState.pair) return;
  cancelDetailAnim();
  hideDetailVideo();
  const v = Number(dCmp.value);
  dCmpVal.textContent = `피크 ${v}%`;
  detailDraw(v / 100);
});

/* ───────── tabs ───────── */
const viewTrain = $('#view-train'), viewCatalog = $('#view-catalog'), viewFace205 = $('#view-face205'), viewReal407 = $('#view-real407');
const tabTrain = $('#tab-train'), tabCatalog = $('#tab-catalog'), tabFace205 = $('#tab-face205'), tabReal407 = $('#tab-real407');

function setTab(tab) {
  state.tab = tab;
  const isTrain = tab === 'train';
  const isCatalog = tab === 'catalog';
  const isFace = tab === 'face205';
  const isReal = tab === 'real407';
  viewTrain.hidden = !isTrain;
  viewCatalog.hidden = !isCatalog;
  if (viewFace205) viewFace205.hidden = !isFace;
  if (viewReal407) viewReal407.hidden = !isReal;
  tabTrain.classList.toggle('on', isTrain);
  tabCatalog.classList.toggle('on', isCatalog);
  tabTrain.setAttribute('aria-selected', String(isTrain));
  tabCatalog.setAttribute('aria-selected', String(isCatalog));
  if (tabFace205) {
    tabFace205.classList.toggle('on', isFace);
    tabFace205.setAttribute('aria-selected', String(isFace));
  }
  if (tabReal407) {
    tabReal407.classList.toggle('on', isReal);
    tabReal407.setAttribute('aria-selected', String(isReal));
  }
  if (isCatalog) renderCatalog();
  if (isFace) window.dispatchEvent(new CustomEvent('t3d:tab', { detail: 'face205' }));
  if (isReal) window.dispatchEvent(new CustomEvent('t3d:tab', { detail: 'real407' }));
  window.scrollTo({ top: 0 });
}
tabTrain.addEventListener('click', () => setTab('train'));
tabCatalog.addEventListener('click', () => setTab('catalog'));
if (tabFace205) tabFace205.addEventListener('click', () => setTab('face205'));
if (tabReal407) tabReal407.addEventListener('click', () => setTab('real407'));

/* ───────── preload ───────── */
function idlePreload() {
  const jobs = [];
  for (const sex of ['male', 'female']) {
    for (const s of SIGNALS) {
      jobs.push(frameSrc(sex, s.id, 'base'), frameSrc(sex, s.id, 'peak'));
    }
  }
  let i = 0;
  const next = () => {
    if (i >= jobs.length) return;
    getImg(jobs[i++]).catch(() => {}).finally(() => setTimeout(next, 40));
  };
  setTimeout(next, 900);
}

/* ───────── boot ───────── */
async function boot() {
  state.srs = loadSRS();
  loadSettings();
  syncSetupUI();
  updateChips();

  // cover backdrop: neutral male anchor baseline
  try {
    const p = await getImg(frameSrc('male', 'au14_contempt', 'base'));
    drawAt(sctx, { base: p, peak: p }, 0);
  } catch (e) { /* ignore */ }
  if (state.phase === 'idle') cover.hidden = false;

  renderCatalog();
  idlePreload();
}

boot();

/* QA / debug hook (used by automated verification only) */
window.__t3d = {
  state,
  signals: SIGNALS,
  start: startRound,
  answer: (id) => answer(id),
  replay,
  setTab,
  openDetail: (sex, id) => openDetail(sex, SIG_BY_ID[id]),
  closeDetail,
  errs: () => window.__errs
};
