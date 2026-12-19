import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ─────────────────────────────────────────────── helpers
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

// ─────────────────────────────────────────────── core 16 signals (ARKit 52 recipes)
const SIGNALS = [
  { id: 'browInner', name: '눈썹 안쪽 올림', emo: '슬픔 · 불안',
    hint: '양쪽 눈썹 안쪽 끝만 위로 들린다. 슬픔·걱정·불안을 억누를 때 나온다.',
    recipe: { browInnerUp: 1.0, browOuterUp_L: 0.10, browOuterUp_R: 0.10 } },
  { id: 'browDown', name: '미간 찌푸림', emo: '분노 · 집중',
    hint: '양쪽 눈썹이 안쪽으로 내려가 미간에 힘이 들어간다. 분노·불쾌·강한 집중.',
    recipe: { browDown_L: 0.92, browDown_R: 0.92, noseSneer_L: 0.15, noseSneer_R: 0.15 } },
  { id: 'browOneUp', name: '한쪽 눈썹 올림', emo: '의심 · 회의', side: true,
    hint: '한쪽 눈썹만 위로 올라간다. 의문·회의·반신반의.',
    recipe: (s) => { const r = { browInnerUp: 0.2, ['browDown_' + (s === 'L' ? 'R' : 'L')]: 0.08 }; r['browOuterUp_' + s] = 1.0; return r; } },
  { id: 'eyeWide', name: '눈 크게 뜸', emo: '놀람 · 공포',
    hint: '윗눈꺼풀이 올라가 흰자를 더 드러낸다. 놀람·두려움·갑작스러운 주의.',
    recipe: { eyeWide_L: 0.85, eyeWide_R: 0.85, browInnerUp: 0.2, browOuterUp_L: 0.15, browOuterUp_R: 0.15 } },
  { id: 'eyeSquint', name: '눈 가늘게 찡그림', emo: '의심 · 집중',
    hint: '눈을 가늘게 뜨고 아랫눈꺼풀에 힘이 들어간다. 의심·집중·불신.',
    recipe: { eyeSquint_L: 0.92, eyeSquint_R: 0.92, cheekSquint_L: 0.16, cheekSquint_R: 0.16 } },
  { id: 'eyeTight', name: '눈꺼풀 꾹 감음', emo: '억제 · 고통',
    hint: '눈을 완전히 감지 않고 힘 있게 감는다. 고통·불쾌한 것을 참는 중.',
    recipe: { eyeBlink_L: 0.9, eyeBlink_R: 0.9, browDown_L: 0.25, browDown_R: 0.25 } },
  { id: 'smileOne', name: '한쪽 입꼬리 올림', emo: '경멸 · 우월감', side: true,
    hint: '한쪽 입꼬리만 올라간다. 경멸·비웃음·우월감의 대표 신호.',
    recipe: (s) => { const r = { ['eyeSquint_' + s]: 0.1 }; r['mouthSmile_' + s] = 0.98; r['mouthDimple_' + s] = 0.3; return r; } },
  { id: 'upperLipUp', name: '윗입술 올림', emo: '혐오',
    hint: '윗입술이 들리며 코 옆이 함께 당겨진다. 혐오·역겨움.',
    recipe: { mouthUpperUp_L: 0.88, mouthUpperUp_R: 0.88, noseSneer_L: 0.38, noseSneer_R: 0.38 } },
  { id: 'noseSneer', name: '코 찡그림', emo: '혐오 · 불쾌',
    hint: '코 옆과 콧등이 찡그려진다. 강한 혐오·경멸적 불쾌.',
    recipe: { noseSneer_L: 0.95, noseSneer_R: 0.95, mouthUpperUp_L: 0.2, mouthUpperUp_R: 0.2 } },
  { id: 'lipPress', name: '입술 압착', emo: '억제 · 불쾌',
    hint: '입술을 안으로 꾹 다문다. 말하고 싶은 것을 참거나 불만을 억누르는 중.',
    recipe: { mouthPress_L: 0.95, mouthPress_R: 0.95, mouthShrugLower: 0.2, mouthRollLower: 0.18 } },
  { id: 'jawOpenSmall', name: '입술 살짝 벌림', emo: '당황 · 놀람', gain: 1.35,
    hint: '입이 살짝 벌어져 입술 사이 틈이 보인다. 당황·갑작스러운 놀람·말을 잃음.',
    recipe: { jawOpen: 0.4, mouthShrugUpper: 0.15, browInnerUp: 0.1 } },
  { id: 'frown', name: '입꼬리 내림', emo: '슬픔 · 불쾌',
    hint: '양쪽 입꼬리가 내려간다. 슬픔·불쾌·체념.',
    recipe: { mouthFrown_L: 0.95, mouthFrown_R: 0.95 } },
  { id: 'stretchOne', name: '한쪽 입술 당김', emo: '억제된 웃음 · 불안', side: true,
    hint: '한쪽 입술이 옆으로 당겨진다. 웃음을 참거나 불안·초조할 때.',
    recipe: (s) => { const r = {}; r['mouthStretch_' + s] = 0.92; r['mouthDimple_' + s] = 0.22; return r; } },
  { id: 'jawForward', name: '턱 앞으로 내밂', emo: '결의 · 분노', gain: 1.15,
    hint: '아랫턱이 앞으로 살짝 나오며 입술이 굳는다. 분노·결의·고집.',
    recipe: { jawForward: 0.78, mouthPress_L: 0.3, mouthPress_R: 0.3 } },
  { id: 'cheekPuff', name: '뺨 부풂', emo: '참기 · 불만',
    hint: '양쪽 뺨이 부풀어 오른다. 울음·웃음·불만을 꾹 참는 중.',
    recipe: { cheekPuff: 0.95, mouthPress_L: 0.15, mouthPress_R: 0.15 } },
  { id: 'lowerLipDown', name: '아랫입술 내림', emo: '불쾌 · 혐오',
    hint: '아랫입술이 내려가 아랫니 쪽이 드러난다. 불쾌·혐오·비꼼.',
    recipe: { mouthLowerDown_L: 0.88, mouthLowerDown_R: 0.88, mouthFrown_L: 0.2, mouthFrown_R: 0.2 } },
];
const SIGNAL_BY_ID = Object.fromEntries(SIGNALS.map((s) => [s.id, s]));
const NOISE_KO = { blink: '단순 눈 깜빡임', gaze: '시선 이동', head: '고개 움직임', nothing: '아무 변화 없음' };

const LAB_PRESETS = [
  { name: '억제된 분노', vals: { browDown_L: 0.35, browDown_R: 0.35, eyeSquint_L: 0.25, eyeSquint_R: 0.25, mouthPress_L: 0.4, mouthPress_R: 0.4, jawForward: 0.12 } },
  { name: '미세 혐오', vals: { noseSneer_L: 0.35, noseSneer_R: 0.35, mouthUpperUp_L: 0.3, mouthUpperUp_R: 0.3, cheekSquint_L: 0.15, cheekSquint_R: 0.15 } },
  { name: '편측 경멸', vals: { mouthSmile_L: 0.42, mouthDimple_L: 0.18, eyeSquint_L: 0.1 } },
  { name: '불안', vals: { browInnerUp: 0.4, eyeWide_L: 0.18, eyeWide_R: 0.18, mouthStretch_L: 0.15, mouthStretch_R: 0.15 } },
  { name: '슬픔 억제', vals: { browInnerUp: 0.35, mouthFrown_L: 0.25, mouthFrown_R: 0.25, eyeBlink_L: 0.12, eyeBlink_R: 0.12 } },
  { name: '놀람', vals: { eyeWide_L: 0.45, eyeWide_R: 0.45, browOuterUp_L: 0.25, browOuterUp_R: 0.25, jawOpen: 0.22 } },
];

const LAB_GROUPS = [
  { title: '눈썹', names: ['browInnerUp', 'browDown_L', 'browDown_R', 'browOuterUp_L', 'browOuterUp_R'] },
  { title: '눈', names: ['eyeBlink_L', 'eyeBlink_R', 'eyeWide_L', 'eyeWide_R', 'eyeSquint_L', 'eyeSquint_R'] },
  { title: '볼 · 코', names: ['cheekPuff', 'cheekSquint_L', 'cheekSquint_R', 'noseSneer_L', 'noseSneer_R'] },
  { title: '입', names: ['mouthSmile_L', 'mouthSmile_R', 'mouthFrown_L', 'mouthFrown_R', 'mouthPress_L', 'mouthPress_R', 'mouthUpperUp_L', 'mouthUpperUp_R', 'mouthLowerDown_L', 'mouthLowerDown_R', 'mouthStretch_L', 'mouthStretch_R', 'mouthDimple_L', 'mouthDimple_R'] },
  { title: '턱', names: ['jawOpen', 'jawForward', 'jawLeft', 'jawRight'] },
  { title: '기타 · 눈동자 · 혀', extra: true, names: ['mouthPucker', 'mouthFunnel', 'mouthLeft', 'mouthRight', 'mouthShrugUpper', 'mouthShrugLower', 'mouthRollUpper', 'mouthRollLower', 'mouthClose', 'eyeLookUp_L', 'eyeLookUp_R', 'eyeLookDown_L', 'eyeLookDown_R', 'eyeLookIn_L', 'eyeLookIn_R', 'eyeLookOut_L', 'eyeLookOut_R', 'tongueOut'] },
];

// ─────────────────────────────────────────────── 407 signal catalog (data/signals-407.json)
const STATUS_KO = { direct: '3D 구현', partial: '부분 구현', needs_extra: '추가 요소 필요', needs_body: '전신 필요' };
const STATUS_TAG = { direct: '3D 구현', partial: '부분', needs_extra: '추가 요소', needs_body: '전신' };
const FACE_PARTS = ['머리', '이마', '눈썹', '눈', '귀', '코', '입', '입술', '뺨·턱', '아래턱', '얼굴'];

let FACE_DATA = null;
let ALL = [];            // every 001~407 item adapted for catalog
let ALL_BY_NUM = {};
let ADAPT_POOL = [];     // direct + partial items (playable)

const CORE_ADAPT = SIGNALS.map((sig) => ({
  key: 'core:' + sig.id, core: sig, num: null, part: '핵심', name: sig.name, emo: sig.emo, hint: sig.hint,
  status: 'direct', statusKo: '3D 구현', note: '', gain: sig.gain || 1,
  getRecipe(side) {
    const bs = typeof sig.recipe === 'function' ? sig.recipe(side) : sig.recipe;
    return { bs, head: null, gaze: null, gazeHold: false, gazeOsc: null, jawSway: null, blinks: null, osc: null,
      dur: null, attack: null, decay: null, gain: sig.gain || 1 };
  },
}));

function swapKey(k) {
  if (k.endsWith('_L')) return k.slice(0, -2) + '_R';
  if (k.endsWith('_R')) return k.slice(0, -2) + '_L';
  if (k === 'mouthLeft') return 'mouthRight';
  if (k === 'mouthRight') return 'mouthLeft';
  if (k === 'jawLeft') return 'jawRight';
  if (k === 'jawRight') return 'jawLeft';
  return k;
}

function prepItemRecipe(it, side) {
  const r = it.recipe || {};
  const sw = !!r.side && side === 'R';
  const bs = {};
  for (const k of Object.keys(r.bs || {})) bs[sw ? swapKey(k) : k] = r.bs[k];
  let head = null;
  if (r.head) {
    head = { yaw: r.head.yaw || 0, pitch: r.head.pitch || 0, roll: r.head.roll || 0 };
    if (sw) { head.yaw = -head.yaw; head.roll = -head.roll; }
  }
  let gaze = null;
  if (r.gaze) { gaze = { yaw: r.gaze.yaw || 0, pitch: r.gaze.pitch || 0 }; if (sw) gaze.yaw = -gaze.yaw; }
  let gazeOsc = null;
  if (r.gazeOsc) {
    gazeOsc = { yaw: r.gazeOsc.yaw || 0, pitch: r.gazeOsc.pitch || 0, cycles: r.gazeOsc.cycles || 1 };
    if (sw) gazeOsc.yaw = -gazeOsc.yaw;
  }
  const jawSway = r.jawSway ? { amp: r.jawSway.amp || 0, cycles: r.jawSway.cycles || 1 } : null;
  const blinks = r.blinks ? Object.assign({ count: 3, dur: 0.1, amp: 1, gap: 0.14 }, r.blinks) : null;
  const osc = r.osc ? { cycles: r.osc.cycles || 1, depth: r.osc.depth == null ? 1 : r.osc.depth } : null;
  return { bs, head, gaze, gazeHold: !!r.gazeHold, gazeOsc, jawSway, blinks, osc,
    dur: r.dur || 0.5, attack: r.attack == null ? null : r.attack, decay: r.decay == null ? null : r.decay, gain: 1 };
}

function makeAdapt(it) {
  return {
    key: 'item:' + it.num, item: it, num: it.num, part: it.part, name: it.title, emo: it.part, hint: it.summary,
    status: it.status, statusKo: STATUS_KO[it.status], note: it.note || '', gain: 1,
    getRecipe(side) { return prepItemRecipe(it, side); },
  };
}

async function loadData() {
  const url = './data/signals-407.json?v=6';
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('signals-407.json HTTP ' + res.status);
  const data = await res.json();
  if (!data || !Array.isArray(data.items)) throw new Error('signals-407.json 형식 오류');
  FACE_DATA = data;
  ALL = data.items.map(makeAdapt);
  ALL_BY_NUM = Object.fromEntries(ALL.map((a) => [a.num, a]));
  ADAPT_POOL = ALL.filter((a) => a.status === 'direct' || a.status === 'partial');
}

// ─────────────────────────────────────────────── state
const SKEY = 'mn3d_stats_v1';
const state = {
  mode: 'quiz',
  phase: 'live',            // live | sheet | reveal (quiz)
  round: null,
  t: 0,
  tapT: null,
  last: null,
  replay: { t: 0, t0: 0, t1: 0, rate: 0.25, playing: false },
  opts: { intensity: 0.30, noiseRate: 0.25, scope: 'core', part: '전체' },
  stats: { n: 0, ok: 0, wrong: 0, miss: 0, rtSum: 0, rtN: 0 },
  lab: { intensity: 1.0, values: null, showAll: false },
  idle: null,
  clockTime: 0,
};

const cat = {
  open: null, script: null, t: 0, t0: 0, t1: 0, rate: 1, playing: false,
  filter: { q: '', part: '전체', status: '전체' }, seq: [],
};

function loadStats() { try { const o = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (o && typeof o.n === 'number') Object.assign(state.stats, o); } catch (e) { /* ignore */ } }
function saveStats() { try { localStorage.setItem(SKEY, JSON.stringify(state.stats)); } catch (e) { /* ignore */ } }

// ─────────────────────────────────────────────── model / scene globals
let IDX = {};
let NAME_OF = [];
let N = 0;
let W = null;
let infl = null;
let eyeL = null, eyeR = null, baseEyeL = null, baseEyeR = null;
let rig = null, modelRoot = null, modelReady = false;
let headCenter = new THREE.Vector3(), headSize = new THREE.Vector3();
let renderer = null, scene = null, camera = null, controls = null;
let frameCamera = () => {};

const POSE = { gx: 0, gy: 0, hx: 0, hy: 0, hz: 0 };

// ─────────────────────────────────────────────── script generation
function envU(u, a, r) {
  if (u <= 0 || u >= 1) return 0;
  if (u < a) return smooth(u / a);
  if (u > 1 - r) return smooth((1 - u) / r);
  return 1;
}

function genBlinkList(rng, avoid) {
  const list = [];
  let t = 0.7 + rng() * 1.4;
  while (t < 28.5) {
    const dur = 0.11 + rng() * 0.06;
    const bad = avoid && t + dur > avoid[0] && t < avoid[1];
    if (!bad) {
      list.push({ t, dur });
      if (rng() < 0.22) {
        const t2 = t + dur + 0.09 + rng() * 0.06;
        if (!avoid || !(t2 + 0.12 > avoid[0] && t2 < avoid[1])) list.push({ t: t2, dur: 0.1 + rng() * 0.04 });
      }
    }
    t += 2.1 + rng() * 2.7;
  }
  return list;
}

function genGazeSegs(rng, avoid, span) {
  const segs = [{ t: 0, yaw: (rng() - 0.5) * 6, pitch: (rng() - 0.5) * 4 }];
  let t = 1.2 + rng() * 1.6;
  while (t < span) {
    let st = t;
    if (avoid && st > avoid[0] - 0.3 && st < avoid[1] + 0.3) st = avoid[1] + 0.5 + rng() * 0.5;
    segs.push({ t: st, yaw: (rng() - 0.5) * 2 * (2.5 + rng() * 3.0), pitch: (rng() - 0.5) * 2 * (1.2 + rng() * 1.8) });
    t = st + 1.3 + rng() * 1.8;
  }
  return segs;
}

function makeIdleScript() {
  const rng = mulberry32(20261219);
  const sc = {
    kind: 'noise', noise: 'nothing', signal: null, side: 'L', weights: [],
    tStart: 999, dur: 0.5, deadline: 999, eblinks: [],
    gazeEvt: { yaw: 0, pitch: 0 }, headEvt: { yaw: 0, pitch: 0, roll: 0 }, signalHead: null,
    gazeHold: false, gazeOsc: null, jawSway: null, osc: null, attack: null, decay: null,
    blinks: [], gazeSegs: [], asym: [],
    head: { yaw: (rng() - 0.5) * 2.2, pitch: (rng() - 0.5) * 1.6, roll: (rng() - 0.5) * 1.4 },
    breath: [rng() * TAU, rng() * TAU, rng() * TAU],
  };
  sc.blinks = genBlinkList(rng, null);
  sc.gazeSegs = genGazeSegs(rng, null, 29);
  return sc;
}

function makeScript(seed, opts) {
  const rng = mulberry32(seed);
  const isNoise = rng() < opts.noiseRate;
  const tStart = 2.0 + rng() * 1.8;
  const sc = {
    seed, kind: 'signal', noise: null, signal: null, side: 'L', weights: [],
    tStart, dur: 0.5, deadline: 0, eblinks: [],
    gazeEvt: { yaw: 0, pitch: 0 }, headEvt: { yaw: 0, pitch: 0, roll: 0 }, signalHead: null,
    gazeHold: false, gazeOsc: null, jawSway: null, osc: null, attack: null, decay: null,
    blinks: [], gazeSegs: [], asym: [],
  };

  if (!isNoise) {
    const sig = opts.pool[Math.floor(rng() * opts.pool.length)];
    const side = rng() < 0.5 ? 'L' : 'R';
    const rc = sig.getRecipe(side);
    const gain = sig.gain || 1;
    const jit = 0.86 + rng() * 0.28;
    const amp = clamp(opts.intensity * gain * jit, 0.05, 0.95);
    const hmul = clamp(opts.intensity * gain * jit * 1.5, 0.05, 1.1);
    const weights = [];
    for (const name of Object.keys(rc.bs)) {
      const idx = IDX[name];
      if (idx === undefined) continue;
      const w = clamp(rc.bs[name] * (0.9 + rng() * 0.2), 0, 1) * amp;
      if (w > 0.003) weights.push([idx, w]);
    }
    sc.signal = sig; sc.side = side; sc.weights = weights;
    sc.attack = rc.attack; sc.decay = rc.decay; sc.osc = rc.osc;
    sc.gazeHold = rc.gazeHold; sc.gazeOsc = rc.gazeOsc;
    if (rc.gaze) sc.gazeEvt = { yaw: rc.gaze.yaw * hmul, pitch: rc.gaze.pitch * hmul };
    if (rc.head) sc.signalHead = { yaw: rc.head.yaw * hmul, pitch: rc.head.pitch * hmul, roll: rc.head.roll * hmul };
    if (rc.jawSway) sc.jawSway = { amp: rc.jawSway.amp * hmul, cycles: rc.jawSway.cycles };
    let dur;
    if (rc.dur == null) dur = 0.3 + rng() * 0.5;                    // core 16: as before
    else dur = clamp(clamp(rc.dur, 0.3, 0.8) * (0.9 + rng() * 0.2), 0.3, 0.8);  // 407: 0.3~0.8s micro window
    if (rc.blinks) {
      const b = rc.blinks;
      const span = (b.count - 1) * (b.dur + b.gap) + b.dur;
      sc.eblinks = [];
      for (let i = 0; i < b.count; i++) sc.eblinks.push({ t: tStart + i * (b.dur + b.gap), dur: b.dur, amp: b.amp });
      dur = Math.max(dur, span);
    }
    sc.dur = dur;
    sc.deadline = tStart + dur + 2.1;
  } else {
    const r = rng();
    const noise = r < 0.34 ? 'blink' : r < 0.58 ? 'gaze' : r < 0.78 ? 'head' : 'nothing';
    sc.kind = 'noise'; sc.noise = noise;
    if (noise === 'blink') {
      const d = 0.11 + rng() * 0.03;
      sc.eblinks = [{ t: tStart, dur: d }, { t: tStart + d + 0.11 + rng() * 0.05, dur: d }];
      sc.dur = 0.55;
    } else if (noise === 'gaze') {
      sc.gazeEvt = { yaw: (rng() < 0.5 ? -1 : 1) * (9 + rng() * 5), pitch: (rng() - 0.5) * 10 };
      sc.dur = 0.45 + rng() * 0.4;
    } else if (noise === 'head') {
      const roll = rng() < 0.45 ? (rng() < 0.5 ? -1 : 1) * (5 + rng() * 4) : 0;
      sc.headEvt = { yaw: (rng() < 0.5 ? -1 : 1) * (7 + rng() * 5), pitch: (rng() - 0.5) * 4, roll };
      sc.dur = 0.5 + rng() * 0.45;
    } else {
      sc.dur = 0.5;
    }
    sc.deadline = sc.tStart + sc.dur + 2.1;
  }

  const avoid = [sc.tStart - 0.2, sc.tStart + sc.dur + 0.25];
  const blinkAvoid = (sc.kind === 'signal' || sc.noise === 'gaze' || sc.noise === 'head') ? avoid : [sc.tStart - 0.1, sc.tStart + 0.95];
  sc.blinks = genBlinkList(rng, blinkAvoid);
  sc.gazeSegs = genGazeSegs(rng, avoid, 30);
  sc.head = { yaw: (rng() - 0.5) * 3.0, pitch: (rng() - 0.5) * 2.2, roll: (rng() - 0.5) * 2.2 };
  sc.breath = [rng() * TAU, rng() * TAU, rng() * TAU];
  const asymDefs = [['browOuterUp_L', 0.035], ['browOuterUp_R', 0.035], ['mouthSmile_L', 0.03], ['mouthSmile_R', 0.03], ['eyeSquint_L', 0.025], ['eyeSquint_R', 0.025]];
  for (const [nm, mx] of asymDefs) {
    const idx = IDX[nm];
    if (idx !== undefined) { const v = rng() * mx; if (v > 0.004) sc.asym.push([idx, v]); }
  }
  return sc;
}

function makeCatalogScript(ad) {
  const seed = ((parseInt(ad.num, 10) * 2654435761) >>> 0);
  const rng = mulberry32(seed);
  const rc = ad.getRecipe('L');
  const INT = 0.92;
  const amp = clamp(INT, 0.05, 0.95);
  const hmul = clamp(INT * 1.15, 0.05, 1.0);
  const weights = [];
  for (const name of Object.keys(rc.bs)) {
    const idx = IDX[name];
    if (idx === undefined) continue;
    const w = clamp(rc.bs[name] * amp, 0, 1);
    if (w > 0.002) weights.push([idx, w]);
  }
  const tStart = 0.45;
  const sc = {
    seed, kind: 'signal', noise: null, signal: ad, side: 'L', weights, tStart, dur: rc.dur, deadline: 0,
    eblinks: [], gazeEvt: { yaw: 0, pitch: 0 }, headEvt: { yaw: 0, pitch: 0, roll: 0 }, signalHead: null,
    gazeHold: rc.gazeHold, gazeOsc: rc.gazeOsc, jawSway: rc.jawSway, osc: rc.osc, attack: rc.attack, decay: rc.decay,
    blinks: [], gazeSegs: [], asym: [], head: { yaw: 0, pitch: 0, roll: 0 }, breath: [rng() * TAU, rng() * TAU, rng() * TAU],
  };
  if (rc.gaze) sc.gazeEvt = { yaw: rc.gaze.yaw * hmul, pitch: rc.gaze.pitch * hmul };
  if (rc.head) sc.signalHead = { yaw: rc.head.yaw * hmul, pitch: rc.head.pitch * hmul, roll: rc.head.roll * hmul };
  if (rc.jawSway) sc.jawSway = { amp: rc.jawSway.amp * hmul, cycles: rc.jawSway.cycles };
  if (rc.blinks) {
    const b = rc.blinks;
    for (let i = 0; i < b.count; i++) sc.eblinks.push({ t: tStart + i * (b.dur + b.gap), dur: b.dur, amp: b.amp });
    sc.dur = Math.max(sc.dur, (b.count - 1) * (b.dur + b.gap) + b.dur + 0.25);
  }
  const avoid = [tStart - 0.15, tStart + sc.dur + 0.2];
  sc.blinks = genBlinkList(rng, avoid);
  sc.gazeSegs = genGazeSegs(rng, avoid, tStart + sc.dur + 1.2);
  sc.head = { yaw: (rng() - 0.5) * 2.0, pitch: (rng() - 0.5) * 1.4, roll: (rng() - 0.5) * 1.4 };
  const asymDefs = [['browOuterUp_L', 0.02], ['browOuterUp_R', 0.02], ['mouthSmile_L', 0.02], ['mouthSmile_R', 0.02]];
  for (const [nm, mx] of asymDefs) {
    const idx = IDX[nm];
    if (idx !== undefined) { const v = rng() * mx; if (v > 0.003) sc.asym.push([idx, v]); }
  }
  return sc;
}

// ─────────────────────────────────────────────── deterministic pose evaluation
function evaluateScript(sc, t, out) {
  out.fill(0);
  for (let i = 0; i < sc.asym.length; i++) out[sc.asym[i][0]] += sc.asym[i][1];

  // blinks: baseline + event bursts (noise blink or signal blink recipe)
  let bl = 0;
  for (let i = 0; i < sc.blinks.length; i++) {
    const b = sc.blinks[i];
    if (t >= b.t && t <= b.t + b.dur) {
      const u = (t - b.t) / b.dur;
      const e = u < 0.38 ? smooth(u / 0.38) : smooth((1 - u) / 0.62);
      if (e > bl) bl = e;
    }
  }
  for (let i = 0; i < sc.eblinks.length; i++) {
    const b = sc.eblinks[i];
    if (t >= b.t && t <= b.t + b.dur) {
      const u = (t - b.t) / b.dur;
      let e = u < 0.38 ? smooth(u / 0.38) : smooth((1 - u) / 0.62);
      e *= (b.amp == null ? 1 : b.amp);
      if (e > bl) bl = e;
    }
  }
  bl = clamp(bl, 0, 1);
  if (IDX.eyeBlink_L !== undefined) out[IDX.eyeBlink_L] += bl;
  if (IDX.eyeBlink_R !== undefined) out[IDX.eyeBlink_R] += bl;

  // event envelope
  let ev = 0, u = 0;
  if (t >= sc.tStart && t <= sc.tStart + sc.dur) {
    u = (t - sc.tStart) / sc.dur;
    const a = sc.attack != null ? clamp(sc.attack, 0.04, 0.45) : Math.min(0.28, 0.085 / sc.dur + 0.03);
    const r = sc.decay != null ? clamp(sc.decay, 0.04, 0.45) : Math.min(0.32, 0.11 / sc.dur + 0.03);
    ev = envU(u, a, r);
  }

  if (sc.kind === 'signal') {
    let mult = ev;
    if (sc.osc && ev > 0) {
      const s = Math.abs(Math.sin(Math.PI * sc.osc.cycles * u));
      mult = ev * (1 - sc.osc.depth * (1 - s));
    }
    for (let i = 0; i < sc.weights.length; i++) out[sc.weights[i][0]] += sc.weights[i][1] * mult;
    if (sc.jawSway && ev > 0) {
      const s = Math.sin(TAU * sc.jawSway.cycles * u) * sc.jawSway.amp * ev;
      if (s > 0) { if (IDX.jawLeft !== undefined) out[IDX.jawLeft] += s; }
      else if (IDX.jawRight !== undefined) out[IDX.jawRight] += -s;
    }
  }

  // gaze
  let gy = 0, gp = 0;
  const segs = sc.gazeSegs;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (t < s.t) break;
    if (i === 0) { gy = s.yaw; gp = s.pitch; }
    else {
      const k = smooth((t - s.t) / 0.16);
      gy = lerp(segs[i - 1].yaw, s.yaw, k);
      gp = lerp(segs[i - 1].pitch, s.pitch, k);
    }
  }
  if (sc.kind === 'noise' && sc.noise === 'gaze') { gy += sc.gazeEvt.yaw * ev; gp += sc.gazeEvt.pitch * ev; }
  else if (sc.kind === 'signal' && ev > 0) {
    if (sc.gazeHold) { gy *= (1 - ev); gp *= (1 - ev); }
    gy += sc.gazeEvt.yaw * ev; gp += sc.gazeEvt.pitch * ev;
    if (sc.gazeOsc) {
      const s = Math.sin(TAU * sc.gazeOsc.cycles * u) * ev;
      gy += sc.gazeOsc.yaw * s; gp += sc.gazeOsc.pitch * s;
    }
  }

  // head (degrees)
  const hd = sc.head;
  let hx = hd.pitch + 0.32 * Math.sin(TAU * 0.23 * t + sc.breath[0]);
  let hy = hd.yaw + 0.28 * Math.sin(TAU * 0.071 * t + sc.breath[1]);
  let hz = hd.roll + 0.22 * Math.sin(TAU * 0.113 * t + sc.breath[2]);
  if (sc.kind === 'noise' && sc.noise === 'head') { hy += sc.headEvt.yaw * ev; hx += sc.headEvt.pitch * ev; hz += sc.headEvt.roll * ev; }
  else if (sc.kind === 'signal' && sc.signalHead && ev > 0) { hy += sc.signalHead.yaw * ev; hx += sc.signalHead.pitch * ev; hz += sc.signalHead.roll * ev; }

  for (let i = 0; i < out.length; i++) { if (out[i] < 0) out[i] = 0; else if (out[i] > 1) out[i] = 1; }

  POSE.gx = gy * D2R; POSE.gy = gp * D2R;
  POSE.hx = hx * D2R; POSE.hy = hy * D2R; POSE.hz = hz * D2R;
  return POSE;
}

// ─────────────────────────────────────────────── pose → model
const _euler = new THREE.Euler();
const _qYaw = new THREE.Quaternion();
const _qPitch = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const AXIS_UP = new THREE.Vector3(0, 0, -1);
const AXIS_RIGHT = new THREE.Vector3(1, 0, 0);

function applyPose(w, pose) {
  if (!modelReady) return;
  for (let i = 0; i < N; i++) infl[i] = w[i];
  _euler.set(pose.hx, pose.hy, pose.hz, 'YXZ');
  rig.quaternion.setFromEuler(_euler);
  if (eyeL && eyeR) {
    _qYaw.setFromAxisAngle(AXIS_UP, pose.gx);
    _qPitch.setFromAxisAngle(AXIS_RIGHT, pose.gy);
    _qDelta.copy(_qYaw).multiply(_qPitch);
    eyeL.quaternion.copy(baseEyeL).multiply(_qDelta);
    eyeR.quaternion.copy(baseEyeR).multiply(_qDelta);
  }
}

// ─────────────────────────────────────────────── three.js setup
let sceneReady = false;
function initThree() {
  const canvas = $('gl');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    failLoad('이 환경에서는 WebGL을 사용할 수 없습니다. iPhone은 Safari 또는 Chrome에서 열어 주세요.');
    return false;
  }
  if (!renderer.getContext()) { failLoad('이 환경에서는 WebGL을 사용할 수 없습니다. iPhone은 Safari 또는 Chrome에서 열어 주세요.'); return false; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e100f);

  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);

  rig = new THREE.Group();
  scene.add(rig);

  const hemi = new THREE.HemisphereLight(0x9fb0c0, 0x16130f, 0.28);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1de, 2.25);
  const fill = new THREE.DirectionalLight(0xd9cfc4, 0.5);
  const rim = new THREE.DirectionalLight(0xdde6f5, 2.1);
  const bounce = new THREE.DirectionalLight(0xffe6d0, 0.25);
  for (const l of [key, fill, rim, bounce]) { scene.add(l); scene.add(l.target); }

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.34;
  pmrem.dispose();

  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.rotateSpeed = 0.5;
  controls.zoomSpeed = 0.6;
  controls.minPolarAngle = Math.PI / 2 - 0.28;
  controls.maxPolarAngle = Math.PI / 2 + 0.16;

  const loader = new GLTFLoader();
  const ktx2 = new KTX2Loader().detectSupport(renderer);
  loader.setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);

  loader.load('./assets/facecap.glb', (gltf) => {
    const root = gltf.scene.children[0] || gltf.scene;
    modelRoot = root;
    rig.add(root);

    const headNode = root.getObjectByName('head');
    let headMesh = null;
    headNode.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) headMesh = o; });
    if (!headMesh) { failLoad('3D 모델에서 블렌드셰이프를 찾지 못했습니다.'); return; }

    infl = headMesh.morphTargetInfluences;
    N = infl.length;
    IDX = {};
    NAME_OF = new Array(N).fill('');
    for (const [k, v] of Object.entries(headMesh.morphTargetDictionary)) {
      const nm = k.includes('.') ? k.split('.').pop() : k;
      IDX[nm] = v;
      NAME_OF[v] = nm;
    }
    headMesh.frustumCulled = false;

    eyeL = root.getObjectByName('grp_eyeLeft');
    eyeR = root.getObjectByName('grp_eyeRight');
    if (eyeL) baseEyeL = eyeL.quaternion.clone();
    if (eyeR) baseEyeR = eyeR.quaternion.clone();

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    box.getCenter(headCenter);
    box.getSize(headSize);

    const h = headSize.y;
    const setL = (l, dx, dy, dz) => { l.position.set(headCenter.x + dx * h, headCenter.y + dy * h, headCenter.z + dz * h); l.target.position.copy(headCenter); l.target.updateMatrixWorld(); };
    setL(key, -0.85, 0.65, 1.5);
    setL(fill, 1.1, 0.1, 1.2);
    setL(rim, 0.55, 0.8, -1.4);
    setL(bounce, 0.0, -0.7, 1.2);

    W = new Float32Array(N);
    state.lab.values = new Float32Array(N);
    state.idle = makeIdleScript();
    modelReady = true;

    frameCamera = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const hh = canvas.clientHeight || window.innerHeight;
      if (!w || !hh) return;
      const wide = w >= 900;
      const PW = wide ? 372 : 0;
      const BH = wide ? 0 : Math.round(hh * 0.22);
      const fullW = w + PW, fullH = hh + BH;
      camera.aspect = fullW / fullH;
      camera.setViewOffset(fullW, fullH, PW, BH, w, hh);
      const targetH = (wide ? 0.56 : 0.42) * hh;
      const targetW = (wide ? 0.52 : 0.64) * w;
      const tanHalf = Math.tan(camera.fov * D2R / 2);
      const effH = headSize.y * 0.60, effW = headSize.x * 0.76;
      const dH = effH * fullH / (2 * tanHalf * targetH);
      const dW = effW * fullH / (2 * tanHalf * targetW);
      const dist = Math.max(dH, dW);
      controls.target.set(headCenter.x, headCenter.y - headSize.y * 0.02, headCenter.z);
      camera.position.set(headCenter.x + headSize.x * 0.05, headCenter.y + headSize.y * 0.01, headCenter.z + dist);
      camera.near = Math.max(0.05, dist * 0.05);
      camera.far = dist * 6;
      camera.updateProjectionMatrix();
      controls.minDistance = dist * 0.82;
      controls.maxDistance = dist * 1.28;
      controls.update();
    };

    buildLab();
    onResize();
    newRound();
    updateStatsLine();
    updateQuizUI();
    $('load').classList.add('hide');
    sceneReady = true;
  }, (ev) => {
    if (ev && ev.total) $('load-text').textContent = `3D 얼굴 모델 준비 중… ${Math.min(99, Math.round(ev.loaded / ev.total * 100))}%`;
  }, (err) => {
    failLoad('3D 얼굴 모델을 불러오지 못했습니다. 네트워크 확인 후 새로고침해 주세요.');
    console.error(err && err.message ? err.message : err);
  });

  return true;
}

function failLoad(msg) {
  const lt = $('load-text');
  if (lt) lt.textContent = msg;
  const sp = $('load-spin');
  if (sp) sp.style.display = 'none';
  const ld = $('load');
  if (ld) ld.classList.remove('hide');
}

function onResize() {
  if (!renderer) return;
  const canvas = $('gl');
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  if (modelReady) frameCamera();
}

// ─────────────────────────────────────────────── quiz scope & pool
function currentPool() {
  if (state.opts.scope === 'core') return CORE_ADAPT;
  const st = state.opts.scope === 'direct' ? ['direct'] : ['direct', 'partial'];
  let p = ADAPT_POOL.filter((a) => st.includes(a.status));
  if (state.opts.part !== '전체') p = p.filter((a) => a.part === state.opts.part);
  return p;
}

function updatePoolNote() {
  const pool = currentPool();
  const label = state.opts.scope === 'core' ? '핵심 16종' : (state.opts.scope === 'direct' ? '3D 구현' : '3D+부분 구현');
  const partTxt = state.opts.part === '전체' ? '' : ` · ${state.opts.part}`;
  $('q-pool-note').innerHTML = `풀 <b>${pool.length}</b>종 (${label}${partTxt}) · 얼굴 전용 3D 모델 · 전신·손 동작 없음 · <button class="link info-open">자세히</button>`;
  const btn = $('q-pool-note').querySelector('.info-open');
  if (btn) btn.addEventListener('click', () => { $('info').hidden = false; });
}

function buildScopeOptions() {
  const sel = $('opt-part');
  for (const p of FACE_PARTS) {
    const o = document.createElement('option');
    o.value = p; o.textContent = p;
    sel.appendChild(o);
  }
  $('opt-scope').value = state.opts.scope;
  $('opt-part').value = state.opts.part;
  updatePoolNote();
}

// ─────────────────────────────────────────────── quiz UI
function buildChoiceList(sig, pool, rng) {
  const core = state.opts.scope === 'core';
  const maxN = core ? 4 : 8;
  const same = shuffle(pool.filter((s) => s.key !== sig.key && s.part === sig.part), rng);
  const others = shuffle(pool.filter((s) => s.key !== sig.key && s.part !== sig.part), rng);
  const arr = [sig];
  const target = Math.min(maxN, Math.max(4, Math.min(pool.length, same.length + 1)));
  for (const s of same) { if (arr.length >= target) break; arr.push(s); }
  for (const s of others) { if (arr.length >= target || arr.length >= maxN) break; arr.push(s); }
  if (arr.length < Math.min(4, maxN)) {
    let fill;
    if (core) fill = CORE_ADAPT;
    else {
      const st = state.opts.scope === 'direct' ? ['direct'] : ['direct', 'partial'];
      fill = ADAPT_POOL.filter((a) => st.includes(a.status));
    }
    fill = shuffle(fill.filter((s) => !arr.some((x) => x.key === s.key)), rng);
    for (const s of fill) { if (arr.length >= Math.min(4, maxN)) break; arr.push(s); }
  }
  return shuffle(arr, rng);
}

function updateQuizUI() {
  const ph = state.phase;
  $('q-action').hidden = ph !== 'live';
  $('q-sheet').hidden = ph !== 'sheet';
  $('q-result').hidden = ph !== 'reveal';
  $('q-track').hidden = ph === 'reveal';
  if (!modelReady) return;
  if (ph === 'live') $('q-status').textContent = '관찰 중';
  else if (ph === 'sheet') $('q-status').textContent = '선택 대기';
  else if (ph === 'reveal') $('q-status').textContent = '결과';
}

function updateStatsLine() {
  const S = state.stats;
  if (!S.n) { $('q-stats').textContent = '첫 라운드'; return; }
  const avg = S.rtN ? (S.rtSum / S.rtN).toFixed(2) + '초' : '—';
  $('q-stats').textContent = `${S.ok}/${S.n} 적중 · 평균 반응 ${avg}`;
}

function newRound() {
  const pool = currentPool();
  if (!pool.length) return;
  const seed = (Math.random() * 0x7fffffff) >>> 0;
  const opts = { intensity: state.opts.intensity, noiseRate: state.opts.noiseRate, pool };
  const script = makeScript(seed, opts);
  let choices = [];
  if (script.kind === 'signal') choices = buildChoiceList(script.signal, pool, mulberry32((seed ^ 0x9e3779b9) >>> 0));
  state.round = { seed, script, pool, choices };
  state.t = 0; state.tapT = null; state.last = null;
  state.phase = 'live';
  $('q-track-fill').style.width = '0%';
  $('q-track-mark').hidden = true;
  $('q-search').value = '';
  renderSheetChoices();
  updateQuizUI();
}

function renderSheetChoices() {
  const wrap = $('q-choices');
  const round = state.round;
  wrap.innerHTML = '';
  if (!round) return;
  const q = ($('q-search').value || '').trim().toLowerCase();
  const isSig = round.script.kind === 'signal';
  $('q-search').hidden = !(isSig && round.pool.length > round.choices.length);
  let list;
  if (q) {
    list = round.pool.filter((s) => s.name.toLowerCase().includes(q) || (s.num && s.num.includes(q)) || (s.num && ('#' + s.num).includes(q)));
    if (!list.length) {
      const d = document.createElement('div');
      d.className = 'cl-empty'; d.style.gridColumn = '1 / -1'; d.textContent = '검색 결과 없음';
      wrap.appendChild(d); return;
    }
    list = list.slice(0, 24);
  } else {
    list = round.choices;
  }
  for (const s of list) {
    const b = document.createElement('button');
    b.className = 'choice';
    b.dataset.key = s.key;
    b.textContent = s.num ? `#${s.num} ${s.name}` : s.name;
    b.addEventListener('click', () => resolve(s.key, false));
    wrap.appendChild(b);
  }
}

function setTrackLive(frac) {
  $('q-track-fill').style.width = (clamp(frac, 0, 1) * 100).toFixed(2) + '%';
}

function onCatch() {
  if (state.phase !== 'live') return;
  state.tapT = state.t;
  state.phase = 'sheet';
  renderSheetChoices();
  updateQuizUI();
}

function onBack() {
  if (state.phase !== 'sheet') return;
  state.tapT = null;
  state.phase = 'live';
  updateQuizUI();
}

function onNone() {
  if (state.phase === 'live') { state.tapT = state.t; resolve('none', false); }
  else if (state.phase === 'sheet') resolve('none', false);
}

function labelOfKey(key) {
  const r = state.round;
  if (!r) return key;
  const s = r.choices.find((x) => x.key === key) || r.pool.find((x) => x.key === key) || CORE_ADAPT.find((x) => x.key === key);
  if (!s) return key;
  return s.num ? `#${s.num} ${s.name}` : s.name;
}

function resolve(answerKey, timedOut) {
  if (state.phase !== 'live' && state.phase !== 'sheet') return;
  const sc = state.round.script;
  const rt = state.tapT != null ? state.tapT - sc.tStart : null;
  let verdict;
  if (timedOut) {
    verdict = sc.kind === 'signal' ? 'miss' : 'pass';
    answerKey = null;
  } else {
    const correct = sc.kind === 'signal' ? answerKey === sc.signal.key : answerKey === 'none';
    verdict = correct ? 'hit' : 'wrong';
  }
  const S = state.stats;
  S.n++;
  if (verdict === 'hit' || verdict === 'pass') S.ok++;
  else if (verdict === 'wrong') S.wrong++;
  else S.miss++;
  if (verdict === 'hit' && rt != null && rt >= 0 && rt <= 4) { S.rtSum += rt; S.rtN++; }
  saveStats();
  state.last = { verdict, answerKey, rt, timedOut };
  buildResult();
  updateStatsLine();
  startReplay(0.25);
}

function buildResult() {
  const sc = state.round.script;
  const last = state.last;
  const vEl = $('r-verdict');
  const vText = { hit: '적중', pass: '통과 · 변화 없음', wrong: '오답', miss: '놓침' }[last.verdict];
  vEl.textContent = vText;
  vEl.className = 'verdict ' + ((last.verdict === 'hit' || last.verdict === 'pass') ? 'good' : 'bad');

  let rtText = '';
  if (last.timedOut) rtText = '시간 초과';
  else if (last.rt != null) rtText = last.rt >= 0 ? `반응 ${last.rt.toFixed(2)}초` : '이탈 전에 누름';
  $('r-rt').textContent = rtText;

  const meta = $('r-meta');
  if (sc.kind === 'signal') {
    const sig = sc.signal;
    $('r-name').textContent = sig.num ? `#${sig.num} ${sig.name}` : sig.name;
    $('r-emo').textContent = sig.num ? sig.part : sig.emo;
    meta.innerHTML = '';
    meta.hidden = false;
    if (sig.num) {
      const a = document.createElement('span');
      a.className = 'p';
      a.textContent = `#${sig.num} · ${sig.part} · ${sig.statusKo}`;
      meta.appendChild(a);
      if (sig.note) {
        const b = document.createElement('span');
        b.className = 'miss';
        b.textContent = (sig.status === 'partial' ? ' · 빠진 요소: ' : ' · ');
        meta.appendChild(b);
        const c = document.createElement('span');
        c.className = 'miss';
        c.textContent = sig.note;
        meta.appendChild(c);
      }
    } else {
      meta.textContent = '핵심 16종 · 3D 구현';
    }
    $('r-hint').textContent = sig.hint;
    const parts = sc.weights.map(([i, w]) => `${NAME_OF[i]} ${f2(w)}`);
    if (sc.signalHead) parts.push(`head yaw ${sc.signalHead.yaw.toFixed(1)}° · pitch ${sc.signalHead.pitch.toFixed(1)}° · roll ${sc.signalHead.roll.toFixed(1)}°`);
    if (sc.gazeEvt.yaw || sc.gazeEvt.pitch) parts.push(`gaze yaw ${sc.gazeEvt.yaw.toFixed(0)}° · pitch ${sc.gazeEvt.pitch.toFixed(0)}°`);
    if (sc.eblinks.length) parts.push(`blink ×${sc.eblinks.length}`);
    if (sc.jawSway) parts.push(`jaw sway ×${sc.jawSway.cycles}`);
    if (sc.osc) parts.push(`osc ×${sc.osc.cycles}`);
    $('r-values').textContent = parts.join('  ·  ');
  } else {
    $('r-name').textContent = '변화 없음';
    $('r-emo').textContent = '노이즈 · ' + NOISE_KO[sc.noise || 'nothing'];
    meta.hidden = true;
    $('r-hint').textContent = '베이스라인 범위의 움직임(노이즈)입니다. 미세표정 이탈로 보면 안 됩니다.';
    $('r-values').textContent = sc.noise === 'blink' ? 'eyeBlink_L/R 1.00  ·  노이즈(깜빡임)' : '적용된 표정 블렌드셰이프 없음';
  }

  const mine = $('r-mine');
  if (last.answerKey == null) mine.textContent = last.timedOut ? '응답 없음' : '';
  else if (last.answerKey === 'none') mine.textContent = '내 선택: 변화 없음';
  else mine.textContent = '내 선택: ' + labelOfKey(last.answerKey);
  mine.hidden = !mine.textContent || last.verdict === 'hit' || last.verdict === 'pass';
}

function setReplayTrack() {
  const sc = state.round.script, rp = state.replay;
  const span = Math.max(0.001, rp.t1 - rp.t0);
  $('r-track-fill').style.width = (clamp((rp.t - rp.t0) / span, 0, 1) * 100).toFixed(2) + '%';
  const mark = $('r-track-mark');
  if (sc.kind !== 'nothing' && sc.noise !== 'nothing') {
    mark.hidden = false;
    mark.style.left = (clamp((sc.tStart - rp.t0) / span, 0, 1) * 100).toFixed(2) + '%';
    mark.style.width = (clamp(sc.dur / span, 0.02, 1) * 100).toFixed(2) + '%';
  } else {
    mark.hidden = true;
  }
}

function startReplay(rate) {
  const sc = state.round.script;
  const t0 = Math.max(0, sc.tStart - 0.55);
  const t1 = sc.tStart + sc.dur + 0.55;
  state.replay = { t: t0, t0, t1, rate, playing: true };
  state.phase = 'reveal';
  $('r-replay-label').textContent = rate === 0.25 ? '0.25× 슬로우 리플레이' : (rate === 0.5 ? '0.5× 리플레이' : '1× 리플레이');
  updateQuizUI();
  setReplayTrack();
}

function setReplayPeak() {
  if (state.phase !== 'reveal' || !state.round) return;
  const sc = state.round.script;
  state.replay.t = sc.tStart + sc.dur * 0.5;
  state.replay.playing = false;
  $('r-replay-label').textContent = '피크 순간 고정';
  setReplayTrack();
}

function tickQuiz(dt) {
  const st = state;
  if (!st.round) return;
  const sc = st.round.script;
  if (st.phase === 'live') {
    st.t += dt;
    if (st.t >= sc.deadline) { resolve(null, true); return; }
    const pose = evaluateScript(sc, st.t, W);
    applyPose(W, pose);
    setTrackLive(st.t / sc.deadline);
  } else if (st.phase === 'sheet') {
    const pose = evaluateScript(sc, st.t, W);
    applyPose(W, pose);
  } else if (st.phase === 'reveal') {
    const rp = st.replay;
    if (rp.playing) {
      rp.t += dt * rp.rate;
      if (rp.t >= rp.t1) { rp.t = rp.t1; rp.playing = false; }
      setReplayTrack();
    }
    const pose = evaluateScript(sc, rp.t, W);
    applyPose(W, pose);
  }
}

// ─────────────────────────────────────────────── catalog
function buildCatalogUI() {
  const c = (FACE_DATA && FACE_DATA.counts) || {};
  const cs = $('c-stats');
  cs.innerHTML = `3D 구현 <b>${c.direct || 0}</b> · 부분 <b>${c.partial || 0}</b> · 추가 요소 <b>${c.needs_extra || 0}</b> · 전신 필요 <b>${c.needs_body || 0}</b> · 합계 <b>${ALL.length}</b>`;

  const pw = $('c-parts');
  pw.innerHTML = '';
  const parts = ['전체'].concat(FACE_DATA && FACE_DATA.parts ? FACE_DATA.parts : []);
  for (const p of parts) {
    const b = document.createElement('button');
    b.className = 'chip' + (p === cat.filter.part ? ' on' : '');
    b.textContent = p;
    b.addEventListener('click', () => {
      cat.filter.part = p;
      for (const el of pw.querySelectorAll('.chip')) el.classList.toggle('on', el === b);
      renderCatalogList();
    });
    pw.appendChild(b);
  }

  const sw = $('c-status');
  sw.innerHTML = '';
  const sts = [['전체', '전체'], ['direct', '3D 구현'], ['partial', '부분 구현'], ['needs_extra', '추가 요소 필요'], ['needs_body', '전신 필요']];
  for (const [v, label] of sts) {
    const b = document.createElement('button');
    b.dataset.status = v; b.textContent = label;
    if (cat.filter.status === v) b.classList.add('on');
    b.addEventListener('click', () => {
      cat.filter.status = v;
      for (const el of sw.querySelectorAll('button')) el.classList.toggle('on', el === b);
      renderCatalogList();
    });
    sw.appendChild(b);
  }

  $('c-search').addEventListener('input', (e) => { cat.filter.q = e.target.value; renderCatalogList(); });
  $('d-close').addEventListener('click', closeCatalogDetail);
  $('d-play1').addEventListener('click', () => startCatalogPlay(1));
  $('d-play025').addEventListener('click', () => startCatalogPlay(0.25));
  $('d-peak').addEventListener('click', setCatalogPeak);
  $('d-prev').addEventListener('click', () => catalogStep(-1));
  $('d-next').addEventListener('click', () => catalogStep(1));
  renderCatalogList();
}

function catalogFiltered() {
  const q = (cat.filter.q || '').trim().toLowerCase();
  return ALL.filter((a) => {
    if (cat.filter.part !== '전체' && a.part !== cat.filter.part) return false;
    if (cat.filter.status !== '전체' && a.status !== cat.filter.status) return false;
    if (q && !(a.num.includes(q) || a.name.toLowerCase().includes(q))) return false;
    return true;
  });
}

function renderCatalogList() {
  const list = catalogFiltered();
  cat.seq = list;
  $('c-count').textContent = `${list.length} / ${ALL.length}`;
  const wrap = $('c-list');
  wrap.innerHTML = '';
  if (!list.length) { wrap.innerHTML = '<div class="cl-empty">조건에 맞는 항목이 없습니다</div>'; return; }
  const frag = document.createDocumentFragment();
  for (const a of list) {
    const b = document.createElement('button');
    b.className = 'cl-row'; b.dataset.num = a.num;
    const n = document.createElement('span'); n.className = 'cl-num'; n.textContent = '#' + a.num;
    const t = document.createElement('span'); t.className = 'cl-title'; t.textContent = a.name;
    const g = document.createElement('span'); g.className = 'cl-tag t-' + a.status; g.textContent = STATUS_TAG[a.status];
    b.append(n, t, g);
    b.addEventListener('click', () => openCatalog(a));
    frag.appendChild(b);
  }
  wrap.appendChild(frag);
}

function openCatalog(a) {
  cat.open = a;
  const playable = !!(a.item && a.item.recipe);
  $('c-browse').hidden = true;
  $('c-detail').hidden = false;
  $('d-num').textContent = '#' + a.num;
  $('d-title').textContent = a.name;
  $('d-badge').textContent = STATUS_TAG[a.status];
  $('d-badge').className = 'badge s-' + a.status;
  $('d-meta').textContent = a.part + ' · ' + a.statusKo;
  $('d-sum').textContent = a.item.summary;
  const noteEl = $('d-note');
  if (a.status === 'partial') { noteEl.hidden = false; noteEl.textContent = '빠진 요소 — ' + a.note; }
  else { noteEl.hidden = true; noteEl.textContent = ''; }
  $('d-play').hidden = !playable;
  $('d-msg').hidden = playable;
  if (!playable) {
    $('d-msg').textContent = a.status === 'needs_body'
      ? '전신 3D 모델이 필요한 항목입니다 — 얼굴 전용 모델로는 억지로 재생하지 않습니다.'
      : '얼굴 전용 3D 모델로는 재생할 수 없습니다 — ' + a.note;
    cat.script = null; cat.playing = false;
  } else {
    cat.script = null;
    startCatalogPlay(1);
  }
  $('panel-catalog').scrollTop = 0;
}

function closeCatalogDetail() {
  $('c-detail').hidden = true;
  $('c-browse').hidden = false;
  cat.open = null; cat.script = null; cat.playing = false;
}

function catalogStep(dir) {
  if (!cat.open || !cat.seq.length) return;
  const i = cat.seq.findIndex((x) => x.num === cat.open.num);
  if (i < 0) return;
  const j = (i + dir + cat.seq.length) % cat.seq.length;
  openCatalog(cat.seq[j]);
}

function setCatLabel(text) { $('d-replay-label').textContent = text; }

function startCatalogPlay(rate) {
  const a = cat.open;
  if (!a || !(a.item && a.item.recipe)) return;
  if (!cat.script) cat.script = makeCatalogScript(a);
  const sc = cat.script;
  cat.t0 = 0;
  cat.t1 = sc.tStart + sc.dur + 0.85;
  cat.t = cat.t0; cat.rate = rate; cat.playing = true;
  setCatLabel(rate === 0.25 ? '0.25× 슬로우 재생' : '1× 재생');
  updateCatTrack();
  updateCatBs();
}

function setCatalogPeak() {
  if (!cat.script) return;
  const sc = cat.script;
  cat.t = sc.tStart + sc.dur * 0.5;
  cat.playing = false;
  setCatLabel('피크 순간 고정');
  updateCatTrack();
}

function updateCatTrack() {
  const sc = cat.script; if (!sc) return;
  const span = Math.max(0.001, cat.t1 - cat.t0);
  $('d-track-fill').style.width = (clamp((cat.t - cat.t0) / span, 0, 1) * 100).toFixed(2) + '%';
  const mark = $('d-track-mark');
  mark.hidden = false;
  mark.style.left = (clamp((sc.tStart - cat.t0) / span, 0, 1) * 100).toFixed(2) + '%';
  mark.style.width = (clamp(sc.dur / span, 0.02, 1) * 100).toFixed(2) + '%';
}

function updateCatBs() {
  const sc = cat.script, el = $('d-bs');
  if (!sc) { el.textContent = ''; return; }
  const parts = sc.weights.map(([i, w]) => `${NAME_OF[i]} ${f2(w)}`);
  if (sc.signalHead) parts.push(`head yaw ${sc.signalHead.yaw.toFixed(1)}° · pitch ${sc.signalHead.pitch.toFixed(1)}° · roll ${sc.signalHead.roll.toFixed(1)}°`);
  if (sc.gazeEvt.yaw || sc.gazeEvt.pitch) parts.push(`gaze yaw ${sc.gazeEvt.yaw.toFixed(0)}° · pitch ${sc.gazeEvt.pitch.toFixed(0)}°`);
  if (sc.gazeHold) parts.push('gaze 정면 고정');
  if (sc.gazeOsc) parts.push(`gaze osc ±${Math.abs(sc.gazeOsc.yaw).toFixed(0)}° × ${sc.gazeOsc.cycles}`);
  if (sc.jawSway) parts.push(`jaw sway ±${sc.jawSway.amp.toFixed(2)} × ${sc.jawSway.cycles}`);
  if (sc.eblinks.length) parts.push(`blink ×${sc.eblinks.length}`);
  if (sc.osc) parts.push(`osc ×${sc.osc.cycles}`);
  el.textContent = parts.join('  ·  ');
}

function tickCatalog(dt) {
  if (cat.open && cat.script) {
    const sc = cat.script;
    if (cat.playing) {
      cat.t += dt * cat.rate;
      if (cat.t >= cat.t1) { cat.t = cat.t1; cat.playing = false; setCatLabel('재생 끝'); }
      updateCatTrack();
    }
    const pose = evaluateScript(sc, cat.t, W);
    applyPose(W, pose);
  } else {
    const pose = evaluateScript(state.idle, state.clockTime % 28.9, W);
    applyPose(W, pose);
  }
}

// ─────────────────────────────────────────────── lab UI
const labCells = {};
let extraEls = [];

function buildLab() {
  const pres = $('lab-presets');
  pres.innerHTML = '';
  for (const p of LAB_PRESETS) {
    const b = document.createElement('button');
    b.className = 'preset';
    b.textContent = p.name;
    b.addEventListener('click', () => applyPreset(p));
    pres.appendChild(b);
  }
  const wrap = $('lab-groups');
  wrap.innerHTML = '';
  extraEls = [];
  for (const g of LAB_GROUPS) {
    const h = document.createElement('div');
    h.className = 'grp'; h.textContent = g.title;
    const grid = document.createElement('div');
    grid.className = 'sliders';
    for (const name of g.names) {
      const idx = IDX[name];
      if (idx === undefined) continue;
      const cell = document.createElement('label');
      cell.className = 'sl';
      const top = document.createElement('span');
      top.className = 'head';
      const nm = document.createElement('span'); nm.textContent = name;
      const val = document.createElement('b'); val.textContent = '0.00';
      top.append(nm, val);
      const inp = document.createElement('input');
      inp.type = 'range'; inp.min = '0'; inp.max = '1'; inp.step = '0.01'; inp.value = '0';
      inp.addEventListener('input', () => {
        state.lab.values[idx] = parseFloat(inp.value);
        refreshLabCell(idx);
        updateLabActive();
      });
      cell.append(top, inp);
      grid.appendChild(cell);
      labCells[idx] = { inp, val };
    }
    wrap.append(h, grid);
    if (g.extra) extraEls.push(h, grid);
  }
  setShowAll(false);
}

function refreshLabCell(idx) {
  const c = labCells[idx];
  if (!c) return;
  c.val.textContent = f2(state.lab.values[idx] * state.lab.intensity);
}

function syncLabInputs() {
  for (let i = 0; i < N; i++) {
    const c = labCells[i];
    if (!c) continue;
    c.inp.value = String(state.lab.values[i]);
    c.val.textContent = f2(state.lab.values[i] * state.lab.intensity);
  }
  updateLabActive();
}

function updateLabActive() {
  let cnt = 0;
  for (let i = 0; i < N; i++) if (state.lab.values[i] * state.lab.intensity > 0.005) cnt++;
  $('lab-val').textContent = `활성 ${cnt}개`;
}

function applyPreset(p) {
  state.lab.values.fill(0);
  for (const [nm, v] of Object.entries(p.vals)) {
    const i = IDX[nm];
    if (i !== undefined) state.lab.values[i] = v;
  }
  state.lab.intensity = 1.0;
  $('lab-int').value = '1';
  $('lab-int-out').textContent = '1.00';
  syncLabInputs();
}

function setShowAll(on) {
  state.lab.showAll = on;
  for (const el of extraEls) el.hidden = !on;
  $('btn-lab-all').textContent = on ? '핵심만 보기' : '전체 52개 보기';
}

function tickLab() {
  const pose = evaluateScript(state.idle, state.clockTime % 28.9, W);
  const mul = state.lab.intensity;
  for (let i = 0; i < N; i++) {
    const v = state.lab.values[i] * mul;
    if (v > 0) W[i] = clamp(W[i] + v, 0, 1);
  }
  applyPose(W, pose);
}

// ─────────────────────────────────────────────── mode switching & events
function setMode(m) {
  state.mode = m;
  $('tab-quiz').classList.toggle('on', m === 'quiz');
  $('tab-catalog').classList.toggle('on', m === 'catalog');
  $('tab-lab').classList.toggle('on', m === 'lab');
  $('tab-quiz').setAttribute('aria-selected', m === 'quiz' ? 'true' : 'false');
  $('tab-catalog').setAttribute('aria-selected', m === 'catalog' ? 'true' : 'false');
  $('tab-lab').setAttribute('aria-selected', m === 'lab' ? 'true' : 'false');
  $('panel-quiz').hidden = m !== 'quiz';
  $('panel-catalog').hidden = m !== 'catalog';
  $('panel-lab').hidden = m !== 'lab';
  if (m === 'lab') { state.clockTime = 0; updateLabActive(); }
  else if (m === 'quiz') updateQuizUI();
  else if (m === 'catalog' && cat.script) { setCatLabel(cat.playing ? (cat.rate === 0.25 ? '0.25× 슬로우 재생' : '1× 재생') : '일시정지'); }
}

function wireEvents() {
  $('tab-quiz').addEventListener('click', () => setMode('quiz'));
  $('tab-catalog').addEventListener('click', () => setMode('catalog'));
  $('tab-lab').addEventListener('click', () => setMode('lab'));

  $('btn-catch').addEventListener('click', onCatch);
  $('btn-none').addEventListener('click', onNone);
  $('btn-back').addEventListener('click', onBack);
  $('btn-sheet-none').addEventListener('click', () => resolve('none', false));
  $('btn-next').addEventListener('click', newRound);
  $('btn-slow').addEventListener('click', () => startReplay(0.25));
  $('btn-real').addEventListener('click', () => startReplay(1));
  $('btn-peak').addEventListener('click', setReplayPeak);

  $('q-search').addEventListener('input', renderSheetChoices);

  $('opt-scope').addEventListener('change', (e) => { state.opts.scope = e.target.value; updatePoolNote(); if (modelReady) newRound(); });
  $('opt-part').addEventListener('change', (e) => { state.opts.part = e.target.value; updatePoolNote(); if (modelReady) newRound(); });

  $('opt-int').addEventListener('input', (e) => {
    state.opts.intensity = parseFloat(e.target.value);
    $('opt-int-out').textContent = f2(state.opts.intensity);
  });
  for (const b of $('opt-noise').querySelectorAll('button')) {
    b.addEventListener('click', () => {
      state.opts.noiseRate = parseFloat(b.dataset.noise);
      for (const o of $('opt-noise').querySelectorAll('button')) o.classList.toggle('on', o === b);
    });
  }

  $('lab-int').addEventListener('input', (e) => {
    state.lab.intensity = parseFloat(e.target.value);
    $('lab-int-out').textContent = f2(state.lab.intensity);
    syncLabInputs();
  });
  $('btn-lab-reset').addEventListener('click', () => {
    state.lab.values.fill(0);
    state.lab.intensity = 1.0;
    $('lab-int').value = '1';
    $('lab-int-out').textContent = '1.00';
    syncLabInputs();
  });
  $('btn-lab-all').addEventListener('click', () => setShowAll(!state.lab.showAll));

  for (const b of document.querySelectorAll('.info-open')) b.addEventListener('click', () => { $('info').hidden = false; });
  $('btn-info-close').addEventListener('click', () => { $('info').hidden = true; });
  $('info').addEventListener('click', (e) => { if (e.target === $('info')) $('info').hidden = true; });
  $('btn-reset-stats').addEventListener('click', () => {
    state.stats = { n: 0, ok: 0, wrong: 0, miss: 0, rtSum: 0, rtN: 0 };
    saveStats();
    updateStatsLine();
  });

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 150));

  document.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (state.mode === 'catalog') {
      if (e.code === 'Space' && cat.script) { e.preventDefault(); if (cat.playing) cat.playing = false; else startCatalogPlay(cat.rate || 1); }
      return;
    }
    if (state.mode !== 'quiz') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.phase === 'live') onCatch();
      else if (state.phase === 'reveal' && !state.replay.playing) startReplay(state.replay.rate);
    } else if (e.key === 'n' || e.key === 'N') {
      if (state.phase === 'live') onNone();
    } else if (e.key === 'Enter') {
      if (state.phase === 'reveal') newRound();
      else if (state.phase === 'sheet') onBack();
    }
  });
}

// ─────────────────────────────────────────────── main loop
let lastTs = performance.now();
function loop() {
  const now = performance.now();
  let dt = (now - lastTs) / 1000;
  lastTs = now;
  if (dt > 0.06) dt = 0.06;
  if (dt < 0) dt = 0;
  state.clockTime += dt;

  if (modelReady && sceneReady) {
    if (state.mode === 'quiz') tickQuiz(dt);
    else if (state.mode === 'lab') tickLab();
    else tickCatalog(dt);
    controls.update();
  }
  if (renderer && scene && camera) renderer.render(scene, camera);
}

async function boot() {
  loadStats();
  try {
    await loadData();
  } catch (err) {
    failLoad('신호 데이터를 불러오지 못했습니다: ' + (err && err.message ? err.message : err));
    console.error(err && err.message ? err.message : err);
    return;
  }
  buildScopeOptions();
  buildCatalogUI();
  $('opt-int-out').textContent = f2(state.opts.intensity);
  if (!initThree()) return;
  wireEvents();
  renderer.setAnimationLoop(loop);
  window.__mn3d = {
    state, IDX, SIGNALS, CORE_ADAPT, cat,
    get ALL() { return ALL; },
    get counts() { return FACE_DATA ? FACE_DATA.counts : null; },
    get dataTotal() { return ALL.length; },
    openCatalog(num) { const a = ALL_BY_NUM[String(num).padStart(3, '0')]; if (a) openCatalog(a); return a ? a.num : null; },
    closeCatalogDetail, catalogStep, setMode, newRound, resolve, onCatch, onNone, startReplay, setReplayPeak,
    setScope(s) { state.opts.scope = s; $('opt-scope').value = s; updatePoolNote(); newRound(); },
    setPart(p) { state.opts.part = p; $('opt-part').value = p; updatePoolNote(); newRound(); },
    get poolSize() { return currentPool().length; },
    get N() { return N; },
    get names() { return NAME_OF.slice(); },
    get info() { return { modelReady, errs: window.__errs, renderer: renderer ? renderer.info.render : null, headSize: [headSize.x, headSize.y, headSize.z], headCenter: [headCenter.x, headCenter.y, headCenter.z], camera: camera ? camera.position.toArray() : null, dataTotal: ALL.length, counts: FACE_DATA ? FACE_DATA.counts : null }; },
  };
}

boot();
