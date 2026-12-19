import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js?v=10';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ─────────────────────────────────────────────── helpers
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
const sgn1 = (v) => (v > 0 ? '+' : '');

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
const NOISE_KO = { blink: '단순 눈 깜빡임', gaze: '시선 이동', head: '고개 움직임', nothing: '아무 변화 없음',
  sway: '무게중심 이동', breath: '호흡 변화', shift: '몸 자세 변화' };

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
const STATUS_KO = { direct: '얼굴 3D 구현', partial: '얼굴 3D 부분 구현', body_direct: '전신 3D 구현', body_partial: '전신 3D 부분 구현', needs_extra: '추가 요소 필요' };
const STATUS_TAG = { direct: '얼굴 3D', partial: '얼굴 부분', body_direct: '전신 3D', body_partial: '전신 부분', needs_extra: '추가 요소' };
const FACE_PARTS = ['머리', '이마', '눈썹', '눈', '귀', '코', '입', '입술', '뺨·턱', '아래턱', '얼굴'];
const BODY_PARTS = ['목', '어깨', '팔', '손', '가슴·몸통', '골반·엉덩이', '다리', '발'];
const BODY_CAM_KO = { full: '전신', upper: '상반신', neck: '목 클로즈업', hands_close: '손 클로즈업', hands: '손·몸통', head_touch: '얼굴 접촉', lower: '하체', feet: '발' };
const CAM_PRESETS = ['neck', 'hands_close', 'upper', 'hands', 'head_touch', 'full', 'lower', 'feet'];

let FACE_DATA = null;
let ALL = [];            // every 001~407 item adapted for catalog
let ALL_BY_NUM = {};
let ADAPT_POOL = [];     // face direct + partial (kept for compatibility)

const CORE_ADAPT = SIGNALS.map((sig) => ({
  key: 'core:' + sig.id, core: sig, num: null, part: '핵심', name: sig.name, emo: sig.emo, hint: sig.hint,
  status: 'direct', statusKo: '3D 구현', note: '', gain: sig.gain || 1, model: 'face',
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
  const isBody = it.status === 'body_direct' || it.status === 'body_partial';
  return {
    key: 'item:' + it.num, item: it, num: it.num, part: it.part, name: it.title, emo: it.part, hint: it.summary,
    status: it.status, statusKo: STATUS_KO[it.status], note: it.note || '', tip: it.tip || '', gain: 1,
    clip: it.clip || null, similar: it.similar || [],
    model: isBody ? 'body' : (it.status === 'direct' || it.status === 'partial' ? 'face' : null),
    bodyRecipe: isBody ? it.recipe : null,
    playable: isBody || (it.status === 'direct' || it.status === 'partial'),
    getRecipe(side) { return prepItemRecipe(it, side); },
  };
}

async function loadData() {
  const url = './data/signals-407.json?v=9';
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
  guide: { on: true },          // 접촉점·궤적 가이드 (도감·결과 기본 ON, 관찰 중 항상 OFF)
  clipOn: false, clipRate: 1,   // 실사 클립 토글
  srs: { items: {} },           // 경량 SRS (box 0~4)
  idle: null,
  bodyIdle: null,
  clockTime: 0,
};

// ── 경량 SRS(라이트너 박스) — localStorage
const SRSKEY = 'mn3d_srs_v1';
const SRS_DAYS = [0, 1, 3, 7, 14];   // box n → 다음 복습까지 일수
const DAY = 86400000;
function loadSrs() { try { const o = JSON.parse(localStorage.getItem(SRSKEY) || 'null'); if (o && o.items && typeof o.items === 'object') state.srs = o; } catch (e) { /* ignore */ } }
function saveSrs() { try { localStorage.setItem(SRSKEY, JSON.stringify(state.srs)); } catch (e) { /* ignore */ } }
function srsMark(key, ok) {
  if (!key) return;
  const now = Date.now();
  let it = state.srs.items[key];
  if (!it) it = state.srs.items[key] = { box: 0, due: 0, right: 0, wrong: 0 };
  if (ok) {
    it.right++;
    it.box = Math.min(4, (it.box || 0) + 1);
    it.due = now + SRS_DAYS[it.box] * DAY;
  } else {
    it.wrong++;
    it.box = 0;
    it.due = now;
  }
  saveSrs();
}
function srsDue(key) {
  const it = state.srs.items[key];
  return !!it && it.box < 4 && it.due <= Date.now();
}
function reviewAdapters() {
  const list = [];
  for (const a of ALL) {
    if (!a.playable) continue;
    if (srsDue(a.num)) list.push(a);
  }
  for (const c of CORE_ADAPT) if (srsDue(c.key)) list.push(c);
  return list;
}
function reviewKeyOf(ad) { return ad.num ? ad.num : ad.key; }

const cat = {
  open: null, script: null, bodyScript: null, t: 0, t0: 0, t1: 0, rate: 1, playing: false,
  filter: { q: '', part: '전체', status: '전체' }, seq: [],
  shown: null,                                  // 지금 화면에 재생 중인 신호 (비교 모드에서 A/B)
  cmp: { on: false, a: null, b: null, active: 'A', auto: false },
};
const quizCmp = { on: false, side: 'truth', t: 0, t0: 0, t1: 0, rate: 0.25, playing: true, mine: null };

function loadStats() { try { const o = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (o && typeof o.n === 'number') Object.assign(state.stats, o); } catch (e) { /* ignore */ } }
function saveStats() { try { localStorage.setItem(SKEY, JSON.stringify(state.stats)); } catch (e) { /* ignore */ } }

// ─────────────────────────────────────────────── face model / scene globals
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
const view = { mode: 'face', cam: 'full' };

// ─────────────────────────────────────────────── face script generation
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

function makeFaceScript(seed, opts) {
  const rng = mulberry32(seed);
  const isNoise = rng() < opts.noiseRate;
  const tStart = 2.0 + rng() * 1.8;
  const sc = {
    seed, model: 'face', kind: 'signal', noise: null, signal: null, side: 'L', weights: [],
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
    seed, model: 'face', kind: 'signal', noise: null, signal: ad, side: 'L', weights, tStart, dur: rc.dur, deadline: 0,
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

// ─────────────────────────────────────────────── deterministic face pose evaluation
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

// ─────────────────────────────────────────────── face pose → model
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

// ═══════════════════════════════════════════════ FULL-BODY RIG (Xbot · Mixamo skeleton) ═══════════════════════════════════════════════
// Rest pose is a T-pose with identity bone rotations: local axes = rest-world axes (+X = character's left, +Y up, +Z forward).
const BONE_LIST = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand',
  'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'];
const BODY_STANCE = {
  Spine: [2, 0, 0], Spine1: [1, 0, 0], Neck: [2, 0, 0], Head: [-2, 0, 0],
  LeftArm: [0, 4, -70], RightArm: [0, -4, 70],
  LeftForeArm: [0, -14, 0], RightForeArm: [0, 14, 0],
  LeftUpLeg: [0, 0, 3], RightUpLeg: [0, 0, -3],
};
const STANCE_CURL = 0.24;

// Anchors: [bone, rest-world x, y, z] in metres (rest T-pose, facing +Z)
const BODY_ANCHORS_RAW = {
  forehead: ['Head', 0, 1.715, 0.085],
  templeL: ['Head', 0.068, 1.69, 0.045], templeR: ['Head', -0.068, 1.69, 0.045],
  browL: ['Head', 0.036, 1.684, 0.094], browR: ['Head', -0.036, 1.684, 0.094],
  eyeL: ['Head', 0.031, 1.661, 0.102], eyeR: ['Head', -0.031, 1.661, 0.102],
  cheekL: ['Head', 0.056, 1.626, 0.086], cheekR: ['Head', -0.056, 1.626, 0.086],
  nose: ['Head', 0, 1.644, 0.125],
  philtrum: ['Head', 0, 1.62, 0.112],
  mouth: ['Head', 0, 1.598, 0.102],
  lipL: ['Head', 0.02, 1.598, 0.102], lipR: ['Head', -0.02, 1.598, 0.102],
  chin: ['Head', 0, 1.552, 0.086],
  jawL: ['Head', 0.05, 1.572, 0.058], jawR: ['Head', -0.05, 1.572, 0.058],
  underChin: ['Head', 0, 1.536, 0.06],
  earL: ['Head', 0.097, 1.64, 0.002], earR: ['Head', -0.097, 1.64, 0.002],
  backHead: ['Head', 0, 1.665, -0.085],
  headTop: ['Head', 0, 1.782, 0.012],
  crown: ['Head', 0, 1.75, -0.05],
  behindHeadL: ['Head', 0.06, 1.685, -0.10], behindHeadR: ['Head', -0.06, 1.685, -0.10],
  nape: ['Neck', 0, 1.52, -0.065],
  neckFront: ['Neck', 0, 1.50, 0.048],
  neckSideL: ['Neck', 0.054, 1.505, 0.004], neckSideR: ['Neck', -0.054, 1.505, 0.004],
  neckBack: ['Neck', 0, 1.51, -0.065],
  throat: ['Neck', 0, 1.475, 0.05],
  sternum: ['Spine2', 0, 1.405, 0.086],
  collarL: ['Spine2', 0.055, 1.43, 0.04], collarR: ['Spine2', -0.055, 1.43, 0.04],
  chest: ['Spine2', 0, 1.31, 0.112],
  chestL: ['Spine2', 0.075, 1.30, 0.098], chestR: ['Spine2', -0.075, 1.30, 0.098],
  crossR: ['Spine2', -0.19, 1.30, 0.12], crossL: ['Spine2', 0.19, 1.285, 0.14],
  oppShoulderR: ['Spine2', -0.17, 1.43, 0.02], oppShoulderL: ['Spine2', 0.17, 1.43, 0.02],
  oppArmR: ['Spine2', -0.21, 1.36, 0.03], oppArmL: ['Spine2', 0.21, 1.36, 0.03],
  belly: ['Spine', 0, 1.12, 0.115],
  waistL: ['Spine', 0.115, 1.10, 0.07], waistR: ['Spine', -0.115, 1.10, 0.07],
  hipL: ['Hips', 0.168, 1.02, 0.025], hipR: ['Hips', -0.168, 1.02, 0.025],
  pocketL: ['Hips', 0.135, 0.965, 0.085], pocketR: ['Hips', -0.135, 0.965, 0.085],
  groin: ['Hips', 0, 0.99, 0.07],
  backL: ['Hips', 0.085, 1.01, -0.10], backR: ['Hips', -0.085, 1.01, -0.10],
  thighL: ['LeftUpLeg', 0.10, 0.80, 0.065], thighR: ['RightUpLeg', -0.10, 0.80, 0.065],
  thighSideL: ['LeftUpLeg', 0.135, 0.80, 0.02], thighSideR: ['RightUpLeg', -0.135, 0.80, 0.02],
  kneeL: ['LeftLeg', 0.088, 0.53, 0.07], kneeR: ['RightLeg', -0.088, 0.53, 0.07],
  shinL: ['LeftLeg', 0.086, 0.30, 0.05], shinR: ['RightLeg', -0.086, 0.30, 0.05],
  ankleL: ['LeftFoot', 0.084, 0.10, 0.012], ankleR: ['RightFoot', -0.084, 0.10, 0.012],
  toeL: ['LeftToeBase', 0.082, 0.03, 0.10], toeR: ['RightToeBase', -0.082, 0.03, 0.10],
};
const BODY_ANCHORS = {};   // filled after the model loads: { boneName, local: Vector3 }

// body model globals
let bodyRoot = null, bodyReady = false, BONES = {}, bodyRestQ = {}, bodyRestPos = {};
const bodyMeshes = [];
let bodyRestHipsPos = new THREE.Vector3();
let bodyHipsUnit = 1;   // world units per Hips-local unit (Xbot root scale 0.01)
let dbgPose = null;
const FINGER_NAMES = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const FINGER_PREFIX = { L: 'LeftHand', R: 'RightHand' };
const FINGER_JOINTS = [];
for (const side of ['L', 'R']) for (const fn of FINGER_NAMES) for (let j = 1; j <= 3; j++) FINGER_JOINTS.push({ side, fn, bone: FINGER_PREFIX[side] + fn + j, j });
const ZERO3 = [0, 0, 0];

function initBodyAnchors() {
  for (const [name, raw] of Object.entries(BODY_ANCHORS_RAW)) {
    const [boneName, x, y, z] = raw;
    const b = BONES[boneName];
    if (!b) continue;
    const bp = new THREE.Vector3(); b.getWorldPosition(bp);
    const bq = new THREE.Quaternion(); b.getWorldQuaternion(bq);
    const local = new THREE.Vector3(x, y, z).sub(bp).applyQuaternion(bq.clone().invert());
    BODY_ANCHORS[name] = { bone: boneName, local };
  }
}

// body pose out buffer
const BODY_OUT = {
  bones: {}, hips: [0, 0, 0],
  handL: null, handR: null, curlL: STANCE_CURL, curlR: STANCE_CURL,
};
for (const b of BONE_LIST) BODY_OUT.bones[b] = [0, 0, 0];

function makeBodyBase(rng) {
  return {
    breathRate: 0.21 + rng() * 0.08,
    breathAmp: 1.0 + rng() * 0.8,
    breathPhase: rng() * TAU,
    swayRate: 0.06 + rng() * 0.035,
    swayAmp: 0.004 + rng() * 0.004,
    swayDeg: 0.5 + rng() * 0.5,
    swayPhase: rng() * TAU,
    headRate: 0.05 + rng() * 0.03,
    headDrift: 0.6 + rng() * 0.5,
    hp1: rng() * TAU, hp2: rng() * TAU, hp3: rng() * TAU,
  };
}

function makeBodyIdle() {
  const rng = mulberry32(20261220);
  return { kind: 'idle', noise: null, signal: null, recipe: null, o: null, base: makeBodyBase(rng), k: 1, tStart: 999, dur: 0.1, atk: 0.3, dec: 0.3, cam: 'full' };
}

function makeBodyCatalogScript(ad) {
  const seed = ((parseInt(ad.num, 10) * 2246822519) >>> 0);
  const rng = mulberry32(seed);
  const rc = ad.bodyRecipe || ad.item.recipe;
  const tStart = 0.4;
  return {
    seed, model: 'body', kind: 'signal', noise: null, signal: ad, recipe: rc, o: rc.o || null, k: 1,
    tStart, dur: rc.dur, atk: rc.atk, dec: rc.dec, cam: rc.cam || 'upper', base: makeBodyBase(rng), deadline: 0,
  };
}

function makeBodyScript(seed, opts) {
  const rng = mulberry32(seed);
  const isNoise = rng() < opts.noiseRate;
  const tStart = 2.0 + rng() * 1.8;
  const base = makeBodyBase(rng);
  const sc = {
    seed, model: 'body', kind: 'signal', noise: null, signal: null, recipe: null, o: null, k: 1,
    tStart, dur: 1.4, atk: 0.3, dec: 0.32, cam: 'upper', base, deadline: 0,
  };
  if (!isNoise) {
    const sig = opts.pool[Math.floor(rng() * opts.pool.length)];
    const rc = sig.bodyRecipe;
    const jit = 0.9 + rng() * 0.2;
    sc.signal = sig;
    sc.recipe = rc;
    sc.k = clamp(0.55 + opts.intensity * 1.4, 0.6, 1.2) * jit;   // 0.30 → ~0.97 (near full strength)
    sc.dur = clamp(rc.dur * (0.92 + rng() * 0.16), 0.5, 3.2);
    sc.atk = rc.atk; sc.dec = rc.dec;
    sc.cam = rc.cam || 'upper';
    sc.o = rc.o || null;
    sc.deadline = tStart + sc.dur + 2.1;
  } else {
    const r = rng();
    const noise = r < 0.28 ? 'sway' : r < 0.54 ? 'breath' : r < 0.78 ? 'head' : 'nothing';
    sc.kind = 'noise'; sc.noise = noise;
    if (noise === 'sway') { sc.dur = 0.8 + rng() * 0.5; sc.ampN = 0.03 + rng() * 0.025; sc.cam = 'full'; }
    else if (noise === 'breath') { sc.dur = 1.0 + rng() * 0.5; sc.ampN = 2.2 + rng() * 1.4; sc.cam = 'upper'; }
    else if (noise === 'head') { sc.dur = 0.6 + rng() * 0.4; sc.ampN = 8 + rng() * 8; sc.cam = 'upper'; }
    else { sc.dur = 0.5; sc.cam = 'upper'; }
    sc.deadline = tStart + sc.dur + 2.1;
  }
  return sc;
}

function makeScript(seed, opts) {
  const pool = opts.pool;
  const facePool = pool.filter((s) => s.model === 'face');
  const bodyPool = pool.filter((s) => s.model === 'body');
  if (facePool.length && !bodyPool.length) return makeFaceScript(seed, { ...opts, pool: facePool });
  if (bodyPool.length && !facePool.length) return makeBodyScript(seed, { ...opts, pool: bodyPool });
  // mixed: pick the model by pool proportion, then build that model's script
  const pick = mulberry32((seed ^ 0x5bd1e995) >>> 0)();
  if (pick < bodyPool.length / pool.length) return makeBodyScript(seed, { ...opts, pool: bodyPool });
  return makeFaceScript(seed, { ...opts, pool: facePool });
}

// body pose evaluation (deterministic in t)
function evaluateBody(sc, t) {
  const out = BODY_OUT;
  for (let i = 0; i < BONE_LIST.length; i++) { const b = out.bones[BONE_LIST[i]]; b[0] = 0; b[1] = 0; b[2] = 0; }
  out.hips[0] = 0; out.hips[1] = 0; out.hips[2] = 0;
  out.handL = null; out.handR = null; out.curlL = STANCE_CURL; out.curlR = STANCE_CURL;

  const bs = sc.base;
  // baseline: breathing, weight sway, slow head drift
  const br = Math.sin(TAU * bs.breathRate * t + bs.breathPhase);
  out.bones.Spine2[0] += bs.breathAmp * br;
  out.bones.LeftShoulder[2] += bs.breathAmp * 0.7 * br;
  out.bones.RightShoulder[2] -= bs.breathAmp * 0.7 * br;
  out.bones.Neck[0] -= bs.breathAmp * 0.35 * br;
  const sw = Math.sin(TAU * bs.swayRate * t + bs.swayPhase);
  out.hips[0] += bs.swayAmp * sw;
  out.bones.Hips[2] += bs.swayDeg * sw;
  out.bones.Spine[2] -= bs.swayDeg * 0.5 * sw;
  out.bones.Head[2] += bs.swayDeg * 0.4 * sw;
  out.bones.Head[0] += bs.headDrift * Math.sin(TAU * bs.headRate * t + bs.hp1);
  out.bones.Head[1] += bs.headDrift * 0.8 * Math.sin(TAU * bs.headRate * 0.7 * t + bs.hp2);
  out.bones.Head[2] += bs.headDrift * 0.5 * Math.sin(TAU * bs.headRate * 1.3 * t + bs.hp3);

  let ev = 0, u = 0;
  if (t >= sc.tStart && t <= sc.tStart + sc.dur) {
    u = (t - sc.tStart) / sc.dur;
    ev = envU(u, clamp(sc.atk, 0.04, 0.48), clamp(sc.dec, 0.04, 0.48));
  }
  if (ev <= 0) return out;

  if (sc.kind === 'signal' && sc.recipe) {
    const rc = sc.recipe;
    const k = sc.k;
    const kh = clamp(k * 1.12, 0, 1);
    const ke = k * ev;
    const b = rc.b || {};
    for (const name in b) {
      const dst = out.bones[name]; const d = b[name];
      if (!dst) continue;
      dst[0] += d[0] * ke; dst[1] += d[1] * ke; dst[2] += d[2] * ke;
    }
    if (rc.hips) { out.hips[0] += rc.hips[0] * ke; out.hips[1] += rc.hips[1] * ke; out.hips[2] += rc.hips[2] * ke; }
    for (const side of ['L', 'R']) {
      const hs = rc['h' + side];
      if (!hs) continue;
      const blend = clamp(ev * kh, 0, 1);
      const off = [0, 0, 0];
      if (hs.off) { off[0] = hs.off[0]; off[1] = hs.off[1]; off[2] = hs.off[2]; }
      const entry = { spec: hs, off, blend };
      if (side === 'L') { out.handL = entry; out.curlL = lerp(STANCE_CURL, hs.curl, blend); }
      else { out.handR = entry; out.curlR = lerp(STANCE_CURL, hs.curl, blend); }
    }
    for (const o of (sc.o || [])) {
      const s = o.w === 'abs' ? Math.abs(Math.sin(Math.PI * o.n * u)) : (o.w === 'cos' ? Math.cos(TAU * o.n * u) : Math.sin(TAU * o.n * u));
      const isHand = (o.k === 'hL' || o.k === 'hR');
      const isHips = o.k === 'hips';
      const val = o.amp * s * ev * (isHand || isHips ? kh : k);
      if (isHips) { out.hips[0] += o.ax[0] * val; out.hips[1] += o.ax[1] * val; out.hips[2] += o.ax[2] * val; }
      else if (isHand) {
        const h = o.k === 'hL' ? out.handL : out.handR;
        if (h) { h.off[0] += o.ax[0] * val; h.off[1] += o.ax[1] * val; h.off[2] += o.ax[2] * val; }
      } else {
        const dst = out.bones[o.k];
        if (dst) { dst[0] += o.ax[0] * val; dst[1] += o.ax[1] * val; dst[2] += o.ax[2] * val; }
      }
    }
  } else if (sc.kind === 'noise') {
    if (sc.noise === 'sway') {
      const e = ev * Math.sin(Math.PI * u);
      out.hips[0] += sc.ampN * e; out.bones.Hips[2] += sc.ampN * 90 * e; out.bones.Spine[2] -= sc.ampN * 45 * e;
      out.bones.Head[2] -= sc.ampN * 30 * e;
    } else if (sc.noise === 'breath') {
      const e = ev * Math.sin(TAU * 1.5 * u);
      out.bones.Spine2[0] += sc.ampN * e; out.bones.LeftShoulder[2] += sc.ampN * 0.7 * e; out.bones.RightShoulder[2] -= sc.ampN * 0.7 * e;
    } else if (sc.noise === 'head') {
      const e = ev;
      out.bones.Head[1] += sc.ampN * e; out.bones.Head[0] += sc.ampN * 0.35 * e; out.bones.Neck[1] += sc.ampN * 0.35 * e;
    }
  }
  return out;
}

// ── body apply + two-bone arm IK ──
const _bEuler = new THREE.Euler();
const _bq1 = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bq3 = new THREE.Quaternion(), _bq4 = new THREE.Quaternion();
const _bS = new THREE.Vector3(), _bE = new THREE.Vector3(), _bW = new THREE.Vector3(), _bAP = new THREE.Vector3();
const _bT = new THREE.Vector3(), _bOff = new THREE.Vector3(), _bDir = new THREE.Vector3(), _bPole = new THREE.Vector3();
const _bWork = new THREE.Vector3(), _bDes = new THREE.Vector3(), _bElbow = new THREE.Vector3(), _bClampT = new THREE.Vector3();
const DEFAULT_POLE = { L: [0.85, -1.0, 0.1], R: [-0.85, -1.0, 0.1] };

function applyBody() {
  if (!bodyReady) return;
  // 1) FK bones (shoulder elevation is counter-rotated on the upper arm so the arm hangs instead of flaring out)
  const shL = BODY_OUT.bones.LeftShoulder[2], shR = BODY_OUT.bones.RightShoulder[2];
  for (let i = 0; i < BONE_LIST.length; i++) {
    const name = BONE_LIST[i];
    const b = BONES[name]; if (!b) continue;
    const st = BODY_STANCE[name] || ZERO3;
    const d = BODY_OUT.bones[name];
    const comp = name === 'LeftArm' ? -shL : (name === 'RightArm' ? -shR : 0);
    _bEuler.set((st[0] + d[0]) * D2R, (st[1] + d[1]) * D2R, (st[2] + d[2] + comp) * D2R, 'YXZ');
    _bq1.setFromEuler(_bEuler);
    b.quaternion.copy(bodyRestQ[name]).multiply(_bq1);
  }
  const hp = BONES.Hips;
  if (hp) hp.position.set(bodyRestPos.Hips.x + BODY_OUT.hips[0] / bodyHipsUnit, bodyRestPos.Hips.y + BODY_OUT.hips[1] / bodyHipsUnit, bodyRestPos.Hips.z + BODY_OUT.hips[2] / bodyHipsUnit);
  bodyRoot.updateMatrixWorld(true);
  // 2) hand IK
  if (BODY_OUT.handL) solveHand('L', BODY_OUT.handL);
  if (BODY_OUT.handR) solveHand('R', BODY_OUT.handR);
  // 3) fingers
  applyFingers('L', BODY_OUT.curlL, BODY_OUT.handL ? BODY_OUT.handL.spec : null);
  applyFingers('R', BODY_OUT.curlR, BODY_OUT.handR ? BODY_OUT.handR.spec : null);
  bodyRoot.updateMatrixWorld(true);
}

function solveHand(side, hs) {
  const arm = BONES[side === 'L' ? 'LeftArm' : 'RightArm'];
  const fore = BONES[side === 'L' ? 'LeftForeArm' : 'RightForeArm'];
  const hand = BONES[side === 'L' ? 'LeftHand' : 'RightHand'];
  if (!arm || !fore || !hand) return;
  const spec = hs.spec;
  const anc = BODY_ANCHORS[spec.a];
  if (!anc) return;
  const ab = BONES[anc.bone]; if (!ab) return;
  const blend = clamp(hs.blend, 0, 1);

  arm.getWorldPosition(_bS);
  fore.getWorldPosition(_bE);
  hand.getWorldPosition(_bW);
  ab.getWorldPosition(_bAP);
  ab.getWorldQuaternion(_bq1);                    // anchor bone world rotation
  // anchor world point = bone pos + bone quat * local offset (metres)
  _bT.copy(anc.local).applyQuaternion(_bq1).add(_bAP);
  _bOff.set(hs.off[0], hs.off[1], hs.off[2]).applyQuaternion(_bq1);
  _bT.add(_bOff);                                 // IK target
  if (blend < 1) _bT.lerpVectors(_bW, _bT, blend);

  const L1 = _bE.distanceTo(_bS);
  const L2 = _bW.distanceTo(_bE);
  _bDir.copy(_bT).sub(_bS);
  const d = _bDir.length();
  if (d < 1e-5 || L1 < 1e-5 || L2 < 1e-5) return;
  _bDir.multiplyScalar(1 / d);
  const dc = clamp(d, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.006);
  const a = (dc * dc + L1 * L1 - L2 * L2) / (2 * dc);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pole = spec.pole || DEFAULT_POLE[side];
  _bPole.set(pole[0], pole[1], pole[2]).applyQuaternion(_bq1);
  _bPole.addScaledVector(_bDir, -_bPole.dot(_bDir));
  if (_bPole.lengthSq() < 1e-6) _bPole.set(0, -1, 0).addScaledVector(_bDir, _bDir.y);
  _bPole.normalize();
  _bElbow.copy(_bS).addScaledVector(_bDir, a).addScaledVector(_bPole, h);
  _bClampT.copy(_bS).addScaledVector(_bDir, dc);

  // upper arm: rotate S→E onto S→elbow
  arm.getWorldQuaternion(_bq2);
  _bWork.copy(_bE).sub(_bS).normalize();
  _bDes.copy(_bElbow).sub(_bS).normalize();
  _bq3.setFromUnitVectors(_bWork, _bDes).multiply(_bq2);
  arm.parent.getWorldQuaternion(_bq4);
  arm.quaternion.copy(_bq4.invert()).multiply(_bq3);
  arm.updateWorldMatrix(false, true);

  // forearm: rotate E→W onto E→target
  arm.getWorldPosition(_bS);
  fore.getWorldPosition(_bE);
  hand.getWorldPosition(_bW);
  fore.getWorldQuaternion(_bq2);
  _bWork.copy(_bW).sub(_bE).normalize();
  _bDes.copy(_bClampT).sub(_bE).normalize();
  _bq3.setFromUnitVectors(_bWork, _bDes).multiply(_bq2);
  arm.getWorldQuaternion(_bq4);
  fore.quaternion.copy(_bq4.invert()).multiply(_bq3);
  fore.updateWorldMatrix(false, true);

  // hand: align finger axis with spec.dir (anchor frame), blended by envelope
  hand.getWorldQuaternion(_bq2);
  if (spec.dir) {
    const fingerAxis = side === 'L' ? AXIS_RIGHT : AXIS_LEFT;
    _bWork.copy(fingerAxis).applyQuaternion(_bq2).normalize();
    _bDes.set(spec.dir[0], spec.dir[1], spec.dir[2]).applyQuaternion(_bq1).normalize();
    const qd = new THREE.Quaternion().setFromUnitVectors(_bWork, _bDes);
    const angle = 2 * Math.acos(clamp(qd.w, -1, 1));
    if (angle > 1e-4 && blend < 0.999) {
      const sinH = Math.sqrt(Math.max(0, 1 - qd.w * qd.w));
      if (sinH > 1e-6) {
        const f = blend * angle, s = Math.sin(f / 2) / sinH;
        qd.set(qd.x * s, qd.y * s, qd.z * s, Math.cos(f / 2));
      } else if (blend < 0.5) qd.identity();
    }
    _bq4.copy(qd).multiply(_bq2);
    fore.getWorldQuaternion(_bq3);
    hand.quaternion.copy(_bq3.invert()).multiply(_bq4);
    hand.updateWorldMatrix(false, true);
  }
  if (spec.tw) {
    hand.rotateOnAxis(side === 'L' ? AXIS_RIGHT : AXIS_LEFT, spec.tw * D2R * blend);
  }
}
const AXIS_LEFT = new THREE.Vector3(-1, 0, 0);

function applyFingers(side, curl, spec) {
  const pt = !!(spec && spec.pt);
  const pinch = (spec && spec.pinch) || 0;
  const sgn = side === 'L' ? -1 : 1;
  for (let i = 0; i < FINGER_JOINTS.length; i++) {
    const fj = FINGER_JOINTS[i];
    if (fj.side !== side) continue;
    const b = BONES[fj.bone]; if (!b) continue;
    const isThumb = fj.fn === 'Thumb';
    const isIndex = fj.fn === 'Index';
    let c = curl;
    if (pt) c = isIndex ? 0.04 : Math.max(curl, 0.92);
    if (pinch > 0) {
      if (isIndex || isThumb) c = Math.min(1, c * 0.55 + pinch * 0.55);
      else c = Math.max(c, 0.55 + pinch * 0.3);
      if (pt && isIndex) c = 0.04;
    }
    let rx = 0, ry = 0, rz = 0;
    if (isThumb) {
      if (fj.j === 1) { rz = sgn * 26 * c; ry = -sgn * 18 * c; rx = sgn * 10 * c; }
      else if (fj.j === 2) { rz = sgn * 34 * c; ry = -sgn * 8 * c; }
      else { rz = sgn * 30 * c; }
    } else {
      const base = fj.j === 1 ? 58 : fj.j === 2 ? 72 : 46;
      rz = sgn * base * c;
    }
    _bEuler.set(rx * D2R, ry * D2R, rz * D2R, 'XYZ');
    _bq1.setFromEuler(_bEuler);
    b.quaternion.copy(bodyRestQ[fj.bone]).multiply(_bq1);
  }
  const hb = BONES[side === 'L' ? 'LeftHand' : 'RightHand'];
  if (hb) hb.updateWorldMatrix(false, true);   // 손끝 월드 좌표(가이드 접촉점) 최신화
}

// ═══════════════════════════════════════════════ v2.0 가이드 오버레이 (접촉점 · 궤적 · 이동점) ═══════════════════════════════════════════════
const GUIDE = { group: null, ready: false, rings: [], halos: [], dots: [], lines: [] };
const G_MAX_RINGS = 6, G_MAX_DOTS = 4, G_MAX_LINES = 8, G_LINE_PTS = 41;
const COL_GUIDE = 0xf4efe2, COL_TRAIL = 0xdcd5bd;

function initGuide() {
  if (GUIDE.ready || !scene) return;
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);
  const ringGeo = new THREE.RingGeometry(0.0115, 0.0158, 44);
  const haloGeo = new THREE.RingGeometry(0.019, 0.043, 44);
  const dotGeo = new THREE.CircleGeometry(0.0062, 20);
  const mk = (geo, col, op, order) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = order; g.add(m); return m;
  };
  for (let i = 0; i < G_MAX_RINGS; i++) GUIDE.rings.push(mk(ringGeo, COL_GUIDE, 0.95, 903));
  for (let i = 0; i < 2; i++) GUIDE.halos.push(mk(haloGeo, COL_GUIDE, 0.10, 901));
  for (let i = 0; i < G_MAX_DOTS; i++) GUIDE.dots.push(mk(dotGeo, 0xffffff, 1, 904));
  for (let i = 0; i < G_MAX_LINES; i++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(G_LINE_PTS * 3), 3));
    geo.setDrawRange(0, 0);
    const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: COL_TRAIL, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, toneMapped: false }));
    ln.visible = false; ln.frustumCulled = false; ln.renderOrder = 902; g.add(ln); GUIDE.lines.push(ln);
  }
  GUIDE.group = g; GUIDE.ready = true;
}

const _gP = new THREE.Vector3(), _gQ = new THREE.Quaternion(), _gV = new THREE.Vector3(), _gX = new THREE.Vector3();
function anchorWorld(name, out) {
  const anc = BODY_ANCHORS[name]; const b = anc && BONES[anc.bone]; if (!b) return null;
  b.getWorldPosition(_gP); b.getWorldQuaternion(_gQ);
  out.copy(anc.local).applyQuaternion(_gQ).add(_gP);
  return out;
}
function anchorBoneQ(name, out) {
  const anc = BODY_ANCHORS[name]; const b = anc && BONES[anc.bone]; if (!b) return null;
  return b.getWorldQuaternion(out);
}

// 현재 재생 중인 몸 스크립트(sc)와 시각(t)으로 가이드 오버레이를 갱신
// 실제 손끝(검지·중지·엄지 관절)의 현재 월드 위치를 접촉점으로 삼고, osc 변위로 궤적을 그린다.
const GUIDE_BONE = {
  pt: { L: ['LeftHandIndex3'], R: ['RightHandIndex3'] },
  pinch: { L: ['LeftHandThumb3', 'LeftHandIndex3'], R: ['RightHandThumb3', 'RightHandIndex3'] },
  mid: { L: ['LeftHandIndex3', 'LeftHandMiddle3', 'LeftHandRing3', 'LeftHandPinky3'], R: ['RightHandIndex3', 'RightHandMiddle3', 'RightHandRing3', 'RightHandPinky3'] },
  palm: { L: ['LeftHand', 'LeftHandMiddle1'], R: ['RightHand', 'RightHandMiddle1'] },
};
const _gpA = new THREE.Vector3(), _gpB = new THREE.Vector3(), _gpC = new THREE.Vector3();

function handContactPoint(side, hs, out) {
  let keys;
  if (hs.pinch >= 0.5) keys = GUIDE_BONE.pinch[side];
  else if (hs.pt) keys = GUIDE_BONE.pt[side];
  else if (hs.curl <= 0.25) keys = GUIDE_BONE.palm[side];
  else keys = GUIDE_BONE.mid[side];
  out.set(0, 0, 0); let n = 0;
  for (const k of keys) { const b = BONES[k]; if (!b) continue; b.getWorldPosition(_gpA); out.add(_gpA); n++; }
  if (!n) return null;
  out.multiplyScalar(1 / n);
  return out;
}

function updateGuide(sc, t) {
  const G = GUIDE; if (!G.ready) return;
  const hide = () => { if (G.group.visible) { G.group.visible = false; for (const m of G.rings) m.visible = false; for (const m of G.halos) m.visible = false; for (const m of G.dots) m.visible = false; for (const m of G.lines) m.visible = false; } };
  if (!state.guide.on || view.mode !== 'body' || !bodyReady || !sc || !sc.recipe) { hide(); return; }
  const rc = sc.recipe;
  const dur = Math.max(0.001, sc.dur || 1), tStart = sc.tStart || 0;
  const u = clamp((t - tStart) / dur, 0, 1);
  const env = (uu) => envU(uu, clamp(sc.atk != null ? sc.atk : 0.3, 0.04, 0.48), clamp(sc.dec != null ? sc.dec : 0.32, 0.04, 0.48));
  const ev = (t >= tStart && t <= tStart + dur) ? env(u) : 0;
  const kh = clamp((sc.k == null ? 1 : sc.k) * 1.12, 0, 1);
  G.group.visible = true;
  let nr = 0, nd = 0, nl = 0, nh = 0;
  for (const side of ['L', 'R']) {
    const hs = rc['h' + side]; if (!hs) continue;
    const bq = anchorBoneQ(hs.a, new THREE.Quaternion()); if (!bq) continue;
    const cp = handContactPoint(side, hs, new THREE.Vector3()); if (!cp) continue;
    const shown = clamp(0.42 + 0.58 * ev, 0, 1);
    // 접촉 링 (카메라 빌보드)
    if (nr < G_MAX_RINGS) {
      const ring = G.rings[nr++]; ring.visible = true;
      ring.position.copy(cp); ring.quaternion.copy(camera.quaternion);
      const k = (hs.pinch >= 0.5 ? 0.78 : 1) * (0.88 + 0.22 * ev);
      ring.scale.setScalar(k); ring.material.opacity = shown;
    }
    // 넓은 손바닥/손끝 접촉: 부드러운 할로
    if (hs.pinch < 0.5 && !hs.pt && hs.curl <= 0.6 && nh < G.halos.length) {
      const h = G.halos[nh++]; h.visible = true;
      h.position.copy(cp); h.quaternion.copy(camera.quaternion); h.scale.setScalar(0.9 + 0.35 * ev);
      h.material.opacity = 0.07 + 0.11 * ev;
    }
    // 핀치: 엄지·검지 두 점
    if (hs.pinch >= 0.5) {
      for (const k of GUIDE_BONE.pinch[side]) {
        if (nd >= G_MAX_DOTS) break;
        const b = BONES[k]; if (!b) continue;
        const d = G.dots[nd++]; d.visible = true;
        b.getWorldPosition(d.position); d.quaternion.copy(camera.quaternion);
        d.scale.setScalar(0.5 + 0.22 * ev); d.material.opacity = shown;
      }
    }
    const oscs = (rc.o || []).filter((o) => o.k === 'h' + side);
    if (!oscs.length) continue;
    const axes = oscs.map((o) => ({ axw: new THREE.Vector3(o.ax[0], o.ax[1], o.ax[2]).applyQuaternion(bq), amp: o.amp, n: o.n, abs: o.w === 'abs', cos: o.w === 'cos' }));
    const sVal = (o, uu) => (o.abs ? Math.abs(Math.sin(Math.PI * o.n * uu)) : (o.cos ? Math.cos(TAU * o.n * uu) : Math.sin(TAU * o.n * uu)));
    // 궤적: p(uu) = 현재 손끝 + kh·Σ axw·amp·(s(uu) − s(u))
    const ptAt = (uu, out) => {
      out.copy(cp);
      for (const o of axes) out.addScaledVector(o.axw, kh * o.amp * (sVal(o, uu) - sVal(o, u)));
      return out;
    };
    if (nl < G_MAX_LINES) {
      const ln = G.lines[nl++]; ln.visible = true;
      const pos = ln.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let j = 0; j < G_LINE_PTS; j++) { ptAt(j / (G_LINE_PTS - 1), v); pos.setXYZ(j, v.x, v.y, v.z); }
      pos.needsUpdate = true; ln.geometry.setDrawRange(0, G_LINE_PTS);
      ln.material.opacity = 0.34 + 0.5 * ev;
    }
    // 극점(손끝 기준 최대 변위)과 화살촉
    const tmp = new THREE.Vector3(); let best = -1, bestU = 0;
    for (let j = 0; j <= 32; j++) { ptAt(j / 32, tmp); const dd = tmp.distanceTo(cp); if (dd > best) { best = dd; bestU = j / 32; } }
    const peak = ptAt(bestU, new THREE.Vector3());
    const dir = peak.clone().sub(cp);
    if (dir.lengthSq() > 1e-8 && best > 0.004) {
      dir.normalize();
      const camDir = camera.getWorldDirection(new THREE.Vector3());
      const perp = new THREE.Vector3().crossVectors(dir, camDir).normalize();
      const addArrow = (tip, d, len) => {
        if (nl >= G_MAX_LINES) return;
        const ln = G.lines[nl++]; ln.visible = true;
        const pos = ln.geometry.attributes.position;
        const w1 = tip.clone().addScaledVector(d, -len).addScaledVector(perp, len * 0.56);
        const w2 = tip.clone().addScaledVector(d, -len).addScaledVector(perp, -len * 0.56);
        pos.setXYZ(0, w1.x, w1.y, w1.z); pos.setXYZ(1, tip.x, tip.y, tip.z); pos.setXYZ(2, w2.x, w2.y, w2.z);
        pos.needsUpdate = true; ln.geometry.setDrawRange(0, 3);
        ln.material.opacity = 0.4 + 0.5 * ev;
      };
      addArrow(peak, dir, clamp(best * 0.42, 0.011, 0.026));
      if (!axes.some((o) => o.abs)) {
        // sin 왕복: 반대쪽 극점에도 화살촉
        let bestNeg = -1, negU = 0;
        for (let j = 0; j <= 32; j++) { ptAt(j / 32, tmp); const sg = tmp.clone().sub(cp).dot(dir); if (-sg > bestNeg) { bestNeg = -sg; negU = j / 32; } }
        if (bestNeg > 0.004) { const tip2 = ptAt(negU, new THREE.Vector3()); addArrow(tip2, dir.clone().negate(), clamp(bestNeg * 0.42, 0.011, 0.026)); }
      }
    }
    // 이동점: 절대 항상 손끝 위에 있으므로 링이 곧 이동점이다 → 별도 점은 작게 손끝에 표시
  }
  for (let i = nr; i < G.rings.length; i++) G.rings[i].visible = false;
  for (let i = nh; i < G.halos.length; i++) G.halos[i].visible = false;
  for (let i = nd; i < G.dots.length; i++) G.dots[i].visible = false;
  for (let i = nl; i < G.lines.length; i++) G.lines[i].visible = false;
}

// ── 손 모양 · 접촉 부위 · 방향 요약 태그
const ANCHOR_KO = {
  forehead: '이마', templeL: '관자놀이', templeR: '관자놀이', browL: '눈썹 바깥', browR: '눈썹 바깥', eyeL: '눈가', eyeR: '눈가',
  cheekL: '뺨', cheekR: '뺨', nose: '코', philtrum: '인중', mouth: '입가', lipL: '윗입술', lipR: '윗입술', chin: '턱끝',
  jawL: '아래턱 옆', jawR: '아래턱 옆', underChin: '턱밑', earL: '귀(귓불)', earR: '귀(귓불)', backHead: '뒤통수', headTop: '정수리',
  crown: '정수리 뒤', behindHeadL: '머리 뒤', behindHeadR: '머리 뒤', nape: '목덜미', neckFront: '목 앞', neckSideL: '목 옆', neckSideR: '목 옆',
  neckBack: '목덜미', throat: '목 앞(후두)', sternum: '목 아래 오목', collarL: '쇄골·깃', collarR: '쇄골·깃', chest: '가슴', chestL: '가슴 왼쪽', chestR: '가슴 오른쪽',
  crossR: '반대쪽 팔', crossL: '반대쪽 팔', oppShoulderR: '반대쪽 어깨', oppShoulderL: '반대쪽 어깨', oppArmR: '반대쪽 팔', oppArmL: '반대쪽 팔',
  belly: '배', waistL: '옆구리', waistR: '옆구리', hipL: '골반 옆', hipR: '골반 옆', pocketL: '주머니', pocketR: '주머니', groin: '아랫배',
  backL: '등', backR: '등', thighL: '허벅지', thighR: '허벅지', thighSideL: '허벅지 옆', thighSideR: '허벅지 옆', kneeL: '무릎', kneeR: '무릎',
  shinL: '정강이', shinR: '정강이', ankleL: '발목', ankleR: '발목', toeL: '발끝', toeR: '발끝',
};
function handShapeKo(h) {
  if (h.pinch >= 0.5) return '엄지·검지 집기';
  if (h.pt) return '검지 끝';
  if (h.curl >= 0.8) return '주먹';
  if (h.curl <= 0.45) return '편 손바닥';
  if (h.curl >= 0.62) return '손끝 모아';
  return '손끝 접촉';
}
function axisWord(ax, anchor) {
  const A = Math.abs, x = ax[0], y = ax[1], z = ax[2];
  if (A(y) >= A(x) && A(y) >= A(z)) return y > 0 ? '위로' : '아래로';
  if (A(z) >= A(x)) return z > 0 ? '몸쪽으로' : '바깥쪽으로';
  const side = anchor ? anchor.slice(-1) : '';
  if (side === 'L') return x > 0 ? '바깥쪽으로' : '안쪽으로';
  if (side === 'R') return x < 0 ? '바깥쪽으로' : '안쪽으로';
  return x > 0 ? '오른쪽으로' : '왼쪽으로';
}
function guideText(rc) {
  if (!rc) return '';
  const out = [];
  for (const side of ['L', 'R']) {
    const h = rc['h' + side]; if (!h) continue;
    const oscs = (rc.o || []).filter((o) => o.k === 'h' + side);
    let motion = '정지 접촉';
    if (oscs.length) {
      let big = oscs[0], bigV = 0;
      for (const o of oscs) { const v = Math.hypot(o.ax[0], o.ax[1], o.ax[2]) * Math.abs(o.amp); if (v > bigV) { bigV = v; big = o; } }
      motion = (oscs.some((o) => o.w === 'cos') ? '작은 원형 문지름' : (big.w === 'abs' ? '두드림' : '왕복')) + ' · ' + (oscs.some((o) => o.w === 'cos') ? '' : axisWord(big.ax, h.a) + ' ') + '×' + big.n;
    }
    out.push((side === 'L' ? '왼손' : '오른손') + ' ' + handShapeKo(h) + ' · ' + (ANCHOR_KO[h.a] || h.a) + ' · ' + motion);
  }
  return out.join('  /  ');
}

function bodyRecipeSummary(rc) {
  if (!rc) return '';
  const parts = [];
  const b = rc.b || {};
  for (const k of Object.keys(b)) {
    const v = b[k];
    if (!v[0] && !v[1] && !v[2]) continue;
    const seg = [];
    if (v[0]) seg.push('pitch ' + sgn1(v[0]) + v[0] + '°');
    if (v[1]) seg.push('yaw ' + sgn1(v[1]) + v[1] + '°');
    if (v[2]) seg.push('roll ' + sgn1(v[2]) + v[2] + '°');
    parts.push(k + ' ' + seg.join(' '));
  }
  if (rc.hips) parts.push('hips x ' + sgn1(rc.hips[0]) + f2(rc.hips[0]) + 'm y ' + sgn1(rc.hips[1]) + f2(rc.hips[1]) + 'm z ' + sgn1(rc.hips[2]) + f2(rc.hips[2]) + 'm');
  for (const side of ['L', 'R']) {
    const h = rc['h' + side]; if (!h) continue;
    let s = (side === 'L' ? '왼손' : '오른손') + '→' + h.a + ' (curl ' + f2(h.curl);
    if (h.pt) s += ', 검지 폄';
    if (h.pinch) s += ', pinch ' + f2(h.pinch);
    if (h.tw) s += ', twist ' + h.tw + '°';
    s += ')';
    parts.push(s);
  }
  for (const o of (rc.o || [])) {
    const isM = (o.k === 'hips' || o.k === 'hL' || o.k === 'hR');
    const mag = Math.hypot(o.ax[0], o.ax[1], o.ax[2]) * Math.abs(o.amp);
    const magTxt = isM ? ('±' + f2(mag) + 'm') : ('±' + (Math.round(mag * 10) / 10) + '°');
    parts.push('osc ' + o.k + ' ' + magTxt + ' ×' + o.n + (o.w === 'abs' ? ' (tap)' : ''));
  }
  parts.push('cam ' + (BODY_CAM_KO[rc.cam] || rc.cam) + ' · dur ' + rc.dur + 's · attack ' + Math.round(rc.atk * 100) + '% · decay ' + Math.round(rc.dec * 100) + '%');
  return parts.join('  ·  ');
}

// ═══════════════════════════════════════════════ scene / cameras ═══════════════════════════════════════════════
let sceneReady = false;
let camAnim = null;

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

  const hemi = new THREE.HemisphereLight(0x9fb0c0, 0x16130f, 0.30);
  scene.add(hemi);
  // v2.0 3점 림 라이트: 키(앞쪽 위) · 부드러운 필 + 뒤쪽에서 턱선·목선·손가락 마디 윤곽을 세우는 rimR / rimL
  const key = new THREE.DirectionalLight(0xfff1de, 2.05);
  const fill = new THREE.DirectionalLight(0xd9cfc4, 0.40);
  const rim = new THREE.DirectionalLight(0xdde6f5, 2.35);
  const rimL = new THREE.DirectionalLight(0xcfdcf0, 1.15);
  const bounce = new THREE.DirectionalLight(0xffe6d0, 0.22);
  for (const l of [key, fill, rim, rimL, bounce]) { scene.add(l); scene.add(l.target); }
  window.__lights = { key, fill, rim, rimL, bounce, hemi };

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
  controls.addEventListener('start', () => { if (camAnim) { camAnim = null; controls.enabled = true; } });
  initGuide();

  const loader = new GLTFLoader();
  const ktx2 = new KTX2Loader().detectSupport(renderer);
  loader.setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);

  let loaded = 0;
  const markLoaded = (label) => {
    loaded++;
    if (loaded >= 2) {
      $('load').classList.add('hide');
      sceneReady = true;
    } else if (label) $('load-text').textContent = label;
  };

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
    setL(key, -0.85, 0.62, 1.35);
    setL(fill, 1.05, 0.05, 1.25);
    setL(rim, 0.72, 0.62, -1.30);
    setL(rimL, -0.66, 0.5, -1.35);
    setL(bounce, 0.0, -0.72, 1.15);

    W = new Float32Array(N);
    state.lab.values = new Float32Array(N);
    state.idle = makeIdleScript();
    modelReady = true;

    frameCamera = () => {
      if (view.mode !== 'face') return;
      const vp = viewportSetup();
      const { w, hh, wide, fullW, fullH, freeH } = vp;
      const targetH = wide ? 0.56 * hh : Math.min(0.42 * hh, 0.80 * freeH);
      const targetW = (wide ? 0.52 : 0.64) * w;
      const tanHalf = Math.tan(camera.fov * D2R / 2);
      const effH = headSize.y * 0.60, effW = headSize.x * 0.76;
      const dH = effH * fullH / (2 * tanHalf * targetH);
      const dW = effW * fullH / (2 * tanHalf * targetW);
      const dist = Math.max(dH, dW);
      controls.enabled = true;
      controls.target.set(headCenter.x, headCenter.y - headSize.y * 0.02, headCenter.z);
      camera.position.set(headCenter.x + headSize.x * 0.05, headCenter.y + headSize.y * 0.01, headCenter.z + dist);
      camera.near = Math.max(0.05, dist * 0.05);
      camera.far = dist * 6;
      camera.updateProjectionMatrix();
      controls.minDistance = dist * 0.82;
      controls.maxDistance = dist * 1.28;
      controls.minPolarAngle = Math.PI / 2 - 0.28;
      controls.maxPolarAngle = Math.PI / 2 + 0.16;
      controls.update();
    };

    buildLab();
    onResize();
    newRound();
    updateStatsLine();
    updateQuizUI();
    markLoaded('전신 모델 준비 중…');
  }, (ev) => {
    if (ev && ev.total) $('load-text').textContent = `3D 얼굴 모델 준비 중… ${Math.min(99, Math.round(ev.loaded / ev.total * 100))}%`;
  }, (err) => {
    failLoad('3D 얼굴 모델을 불러오지 못했습니다. 네트워크 확인 후 새로고침해 주세요.');
    console.error(err && err.message ? err.message : err);
  });

  // ── full-body model (Xbot from three.js examples) ──
  const BDBG = window.__bodyDbg = { stage: 'request' };
  loader.load('./assets/Xbot.glb', (gltf) => {
   try {
    BDBG.stage = 'onload';
    bodyRoot = new THREE.Group();
    bodyRoot.visible = false;
    scene.add(bodyRoot);
    const root = gltf.scene;
    bodyRoot.add(root);

    // calm matte studio materials (replace the stock orange/red robot material)
    const matBody = new THREE.MeshStandardMaterial({ name: 'body-slate', color: 0x8b949c, roughness: 0.72, metalness: 0.04 });
    const matJoint = new THREE.MeshStandardMaterial({ name: 'body-joint', color: 0x3a4148, roughness: 0.82, metalness: 0.06 });
    const matDark = new THREE.MeshStandardMaterial({ name: 'body-dark', color: 0x23282d, roughness: 0.88, metalness: 0.04 });
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      bodyMeshes.push(o);
      const mn = (o.material && o.material.name) || '';
      if (mn.includes('Joints')) o.material = matJoint;
      else if (mn.includes('HighLimbs') || mn.includes('Beta')) o.material = matBody;
      else o.material = matDark;
    });

    root.updateMatrixWorld(true);
    const wanted = new Set([...BONE_LIST, ...FINGER_JOINTS.map((f) => f.bone), 'LeftEye', 'RightEye', 'HeadTop_End']);
    const rawNames = [];
    root.traverse((o) => {
      if (!o.name) return;
      if (rawNames.length < 24) rawNames.push(o.name);
      let nm = o.name;
      const mi = nm.lastIndexOf('mixamorig');          // GLTFLoader sanitizes 'mixamorig:Hips' → 'mixamorigHips'
      if (mi >= 0) nm = nm.slice(mi + 9);   // 'mixamorig' is 9 chars
      nm = nm.replace(/^[:_\s]+/, '');
      if (!wanted.has(nm) || BONES[nm]) return;
      BONES[nm] = o;
      bodyRestQ[nm] = o.quaternion.clone();
      bodyRestPos[nm] = o.position.clone();
    });
    if (!BONES.Hips || !BONES.Head || !BONES.LeftArm) { BDBG.stage = 'nobones'; BDBG.found = Object.keys(BONES); BDBG.rawNames = rawNames; failLoad('전신 3D 모델에서 뼈대를 찾지 못했습니다.'); return; }
    BONES.Hips.getWorldPosition(bodyRestHipsPos);
    if (BONES.Hips.parent) { const ws = new THREE.Vector3(); BONES.Hips.parent.getWorldScale(ws); bodyHipsUnit = ws.y || 1; }
    initBodyAnchors();
    state.bodyIdle = makeBodyIdle();
    bodyReady = true;
    if (view.mode === 'body') { rig.visible = false; bodyRoot.visible = true; frameBody(view.cam, false); }
    BDBG.stage = 'done';
    BDBG.boneCount = Object.keys(BONES).length;
    markLoaded();
   } catch (e) {
    BDBG.stage = 'throw'; BDBG.err = String((e && e.stack) || e);
    console.error('body onLoad: ' + (e && e.message ? e.message : e));
    failLoad('전신 3D 모델 초기화 오류: ' + (e && e.message ? e.message : e));
   }
  }, (ev) => {
    if (ev && ev.total) BDBG.progress = Math.round(ev.loaded / ev.total * 100);
    if (ev && ev.total && !modelReady) $('load-text').textContent = `3D 전신 모델 준비 중… ${Math.min(99, Math.round(ev.loaded / ev.total * 100))}%`;
  }, (err) => {
    BDBG.stage = 'onerror'; BDBG.err = String((err && err.message) || err);
    console.error('body model load: ' + (err && err.message ? err.message : err));
    failLoad('전신 3D 모델을 불러오지 못했습니다: ' + (err && err.message ? err.message : err));
  });

  return true;
}

function viewportSetup() {
  const canvas = $('gl');
  const w = canvas.clientWidth || window.innerWidth;
  const hh = canvas.clientHeight || window.innerHeight;
  const wide = w >= 900;
  const PW = wide ? 372 : 0;
  let BH = wide ? 0 : Math.round(hh * 0.22);
  if (!wide && sceneReady) {
    // 모바일: 지금 열린 하단 시트 높이를 실측해 무대(가려지지 않은 영역) 한가운데로 모델을 올린다
    const panel = document.querySelector('#panel-' + state.mode);
    if (panel && !panel.hidden) {
      const r = panel.getBoundingClientRect();
      const overlap = Math.max(0, hh - r.top);
      BH = Math.min(Math.round(overlap), Math.round(hh * 0.56));
    }
  }
  const fullW = w + PW, fullH = hh + BH;
  camera.aspect = fullW / fullH;
  camera.setViewOffset(fullW, fullH, PW, BH, w, hh);
  camera.updateProjectionMatrix();
  return { w, hh, wide, PW, BH, fullW, fullH, freeH: hh - BH };
}

const BODY_CAMS = {
  full: { y0: -0.05, y1: 1.90, xw: 1.05 },
  upper: { y0: 0.86, y1: 1.93, xw: 1.04 },
  neck: { y0: 1.37, y1: 1.74, xw: 0.54, az: -14, el: 3 },
  hands_close: { y0: 1.20, y1: 1.68, xw: 0.60, az: 8, el: 2 },
  hands: { y0: 0.92, y1: 1.74, xw: 0.9 },
  head_touch: { y0: 1.34, y1: 1.90, xw: 0.66 },
  lower: { y0: 0.04, y1: 1.26, xw: 0.86 },
  feet: { y0: -0.05, y1: 0.64, xw: 0.72 },
};

function frameBody(preset, animate = true) {
  if (!bodyReady) return;
  preset = BODY_CAMS[preset] ? preset : 'full';
  view.cam = preset;
  const { w, hh, wide, fullW, fullH, freeH } = viewportSetup();
  const c = BODY_CAMS[preset];
  const tanHalf = Math.tan(camera.fov * D2R / 2);
  const targetH = wide ? 0.76 * hh : Math.min(0.60 * hh, 0.84 * freeH);
  const targetW = (wide ? 0.70 : 0.80) * w;
  const regionH = c.y1 - c.y0, regionW = c.xw;
  const dH = regionH * fullH / (2 * tanHalf * targetH);
  const dW = regionW * fullH / (2 * tanHalf * targetW);
  const dist = Math.max(dH, dW);
  const cy = (c.y0 + c.y1) / 2;
  const target = new THREE.Vector3(0, cy, 0);
  const az = (c.az == null ? 3.4 : c.az) * D2R, el = (c.el == null ? 2 : c.el) * D2R;
  const pos = new THREE.Vector3(Math.sin(az) * dist, cy + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.near = Math.max(0.05, dist * 0.04);
  camera.far = dist * 8;
  camera.updateProjectionMatrix();
  controls.minDistance = dist * 0.42;
  controls.maxDistance = dist * 2.3;
  controls.minPolarAngle = Math.PI * 0.12;
  controls.maxPolarAngle = Math.PI * 0.90;
  updateCamChips();
  if (!animate) {
    camAnim = null; controls.enabled = true;
    controls.target.copy(target);
    camera.position.copy(pos);
    camera.lookAt(target);
    controls.update();
    return;
  }
  camAnim = { t: 0, dur: 0.65, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target };
  controls.enabled = false;
}

function updateCamChips() {
  const wrap = $('d-cams'); if (!wrap) return;
  for (const b of wrap.querySelectorAll('button')) b.classList.toggle('on', b.dataset.cam === view.cam);
  const lbl = $('d-cam-state'); if (lbl) lbl.textContent = BODY_CAM_KO[view.cam] || view.cam;
}

function setView(mode, opts = {}) {
  if (!modelReady) return;
  const prev = view.mode;
  view.mode = mode;
  $('view-face').classList.toggle('on', mode === 'face');
  $('view-body').classList.toggle('on', mode === 'body');
  $('view-face').setAttribute('aria-pressed', mode === 'face' ? 'true' : 'false');
  $('view-body').setAttribute('aria-pressed', mode === 'body' ? 'true' : 'false');
  rig.visible = mode === 'face';
  if (bodyRoot) bodyRoot.visible = mode === 'body';
  if (mode === 'face') {
    camAnim = null; controls.enabled = true;
    if (frameCamera) frameCamera();
  } else if (bodyReady) {
    const cam = opts.cam || view.cam || 'full';
    if (prev !== 'body' || opts.cam) frameBody(cam, opts.instant ? false : (prev !== 'body' ? false : true));
  }
  updateCamChips();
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
  if (!modelReady) return;
  if (view.mode === 'face') frameCamera();
  else if (bodyReady) frameBody(view.cam, false);
  layoutClip();
}

// ─────────────────────────────────────────────── quiz scope & pool
function scopeBasePool(scope) {
  if (scope === 'core') return CORE_ADAPT;
  if (scope === 'direct') return ALL.filter((a) => a.status === 'direct');
  if (scope === 'partial') return ALL.filter((a) => a.status === 'direct' || a.status === 'partial');
  if (scope === 'body') return ALL.filter((a) => a.status === 'body_direct' || a.status === 'body_partial');
  if (scope === 'review') return reviewAdapters();
  return ALL.filter((a) => a.status === 'direct' || a.status === 'partial' || a.status === 'body_direct' || a.status === 'body_partial');
}

function currentPool() {
  const base = scopeBasePool(state.opts.scope);
  if (state.opts.scope === 'core' || state.opts.scope === 'review' || state.opts.part === '전체') return base;
  return base.filter((a) => a.part === state.opts.part);
}

function updatePoolNote() {
  const pool = currentPool();
  const label = { core: '핵심 16종', direct: '얼굴 3D 구현', partial: '얼굴+부분 구현', body: '전신 3D 전체', all: '얼굴+전신 전체', review: '오답 복습' }[state.opts.scope];
  const partTxt = (state.opts.part === '전체' || state.opts.scope === 'review') ? '' : ` · ${state.opts.part}`;
  const modelTxt = state.opts.scope === 'body' ? '전신 3D 뼈대 모델' : ((state.opts.scope === 'all' || state.opts.scope === 'review') ? '얼굴 3D + 전신 3D 뼈대' : '얼굴 3D 모델');
  $('q-pool-note').innerHTML = `풀 <b>${pool.length}</b>종 (${label}${partTxt}) · ${modelTxt} · <button class=\"link info-open\">자세히</button>`;
  const btn = $('q-pool-note').querySelector('.info-open');
  if (btn) btn.addEventListener('click', () => { $('info').hidden = false; });
}

function buildPartOptions() {
  const sel = $('opt-part');
  const base = scopeBasePool(state.opts.scope);
  const parts = [];
  for (const p of FACE_DATA.parts) if (base.some((a) => a.part === p)) parts.push(p);
  sel.innerHTML = '';
  const all = document.createElement('option'); all.value = '전체'; all.textContent = '전체'; sel.appendChild(all);
  for (const p of parts) {
    const o = document.createElement('option');
    o.value = p; o.textContent = p;
    sel.appendChild(o);
  }
  if (!parts.includes(state.opts.part)) state.opts.part = '전체';
  sel.value = state.opts.part;
}

function buildScopeOptions() {
  $('opt-scope').value = state.opts.scope;
  buildPartOptions();
  updatePoolNote();
  updateSrsUI();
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
    let fill = core ? CORE_ADAPT : scopeBasePool(state.opts.scope);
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
  if (!pool.length) { updatePoolNote(); return; }
  quizCmp.on = false; quizCmp.auto = false;
  $('r-cmp').hidden = true;
  const seed = (Math.random() * 0x7fffffff) >>> 0;
  const opts = { intensity: state.opts.intensity, noiseRate: state.opts.noiseRate, pool };
  const script = makeScript(seed, opts);
  let choices = [];
  if (script.kind === 'signal') choices = buildChoiceList(script.signal, pool, mulberry32((seed ^ 0x9e3779b9) >>> 0));
  state.round = { seed, script, pool, choices, view: script.model };
  state.t = 0; state.tapT = null; state.last = null;
  state.phase = 'live';
  $('q-track-fill').style.width = '0%';
  $('q-track-mark').hidden = true;
  $('q-search').value = '';
  // auto view + camera preset for the round's model
  if (script.model === 'body') setView('body', { cam: script.cam || 'upper' });
  else setView('face');
  renderSheetChoices();
  updateQuizUI();
  updateSrsUI();
  updateMediaSeg();
  hideClip();
  hideQuizCmpUI();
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
  // ── 경량 SRS: 틀리거나 놓친 신호는 즉시 복습 큐로(box 0), 맞히면 박스 상승
  if (sc.kind === 'signal') {
    const key = reviewKeyOf(sc.signal);
    if (verdict === 'hit') srsMark(key, true); else srsMark(key, false);
  }
  if (verdict === 'wrong' && answerKey && answerKey !== 'none') {
    const ad = state.round.choices.find((x) => x.key === answerKey) || state.round.pool.find((x) => x.key === answerKey);
    if (ad) srsMark(reviewKeyOf(ad), false);
  }
  buildResult();
  updateStatsLine();
  updateSrsUI();
  startReplay(0.25);
}

function hideQuizCmpUI() {
  const rc = $('r-cmp'); if (rc) rc.hidden = true;
  const bc = $('btn-cmp'); if (bc) bc.hidden = true;
  const rg = $('r-guide'); if (rg) rg.hidden = true;
  const gt = $('r-guide-tag'); if (gt) { gt.hidden = true; gt.textContent = ''; }
  const rm = $('r-mediaseg'); if (rm) rm.hidden = true;
  for (const el of document.querySelectorAll('.clip-rate')) el.hidden = true;
}

function buildResult() {
  const sc = state.round.script;
  const last = state.last;
  quizCmp.on = false; quizCmp.auto = false;
  $('r-cmp').hidden = true;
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
        b.textContent = (sig.status === 'partial' || sig.status === 'body_partial' ? ' · 빠진 요소: ' : ' · ');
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
    if (sc.model === 'body') {
      $('r-values').textContent = bodyRecipeSummary(sc.recipe);
    } else {
      const parts = sc.weights.map(([i, w]) => `${NAME_OF[i]} ${f2(w)}`);
      if (sc.signalHead) parts.push(`head yaw ${sc.signalHead.yaw.toFixed(1)}° · pitch ${sc.signalHead.pitch.toFixed(1)}° · roll ${sc.signalHead.roll.toFixed(1)}°`);
      if (sc.gazeEvt.yaw || sc.gazeEvt.pitch) parts.push(`gaze yaw ${sc.gazeEvt.yaw.toFixed(0)}° · pitch ${sc.gazeEvt.pitch.toFixed(0)}°`);
      if (sc.eblinks.length) parts.push(`blink ×${sc.eblinks.length}`);
      if (sc.jawSway) parts.push(`jaw sway ×${sc.jawSway.cycles}`);
      if (sc.osc) parts.push(`osc ×${sc.osc.cycles}`);
      $('r-values').textContent = parts.join('  ·  ');
    }
    // 가이드 요약 태그 (전신 3D) · 가이드 토글
    const isBody = sc.model === 'body';
    const gtxt = isBody ? guideText(sc.recipe) : '';
    $('r-guide-tag').textContent = gtxt; $('r-guide-tag').hidden = !gtxt;
    $('r-guide').hidden = !isBody;
    updateGuideToggleUI();
  } else {
    $('r-name').textContent = '변화 없음';
    $('r-emo').textContent = '노이즈 · ' + NOISE_KO[sc.noise || 'nothing'];
    meta.hidden = true;
    $('r-hint').textContent = '베이스라인 범위의 움직임(노이즈)입니다. 미세표정 이탈로 보면 안 됩니다.';
    if (sc.model === 'body') {
      $('r-values').textContent = sc.noise === 'nothing' ? '적용된 자세 변화 없음' : `베이스라인 범위 변화 · ${NOISE_KO[sc.noise]}`;
    } else {
      $('r-values').textContent = sc.noise === 'blink' ? 'eyeBlink_L/R 1.00  ·  노이즈(깜빡임)' : '적용된 표정 블렌드셰이프 없음';
    }
    $('r-guide-tag').hidden = true; $('r-guide').hidden = true;
    $('r-guide-tag').textContent = '';
  }

  const mine = $('r-mine');
  if (last.answerKey == null) mine.textContent = last.timedOut ? '응답 없음' : '';
  else if (last.answerKey === 'none') mine.textContent = '내 선택: 변화 없음';
  else mine.textContent = '내 선택: ' + labelOfKey(last.answerKey);
  mine.hidden = !mine.textContent || last.verdict === 'hit' || last.verdict === 'pass';

  // 오답이면 '내 선택 ↔ 정답 교차 비교' 버튼
  const canCmp = last.verdict === 'wrong' && last.answerKey && last.answerKey !== 'none';
  $('btn-cmp').hidden = !canCmp;
  updateMediaSeg();
  updateSrsTag();
  updateQuizCmpUI();
}

// ── 훈련 결과: 내 선택 ↔ 정답 교차 비교
function scriptForAdapter(ad) {
  if (!ad || !ad.playable) return null;
  if (ad.model === 'body') return makeBodyCatalogScript(ad);
  return makeCatalogScript(ad);
}
function quizCmpScript() { return quizCmp.side === 'mine' ? quizCmp.mine : state.round.script; }
function quizCmpBounds(cs) { const t0 = Math.max(0, cs.tStart - 0.55); return { t0, t1: cs.tStart + cs.dur + 0.55 }; }
function updateQuizCmpUI() {
  $('r-cmp-mine').classList.toggle('on', quizCmp.side === 'mine');
  $('r-cmp-truth').classList.toggle('on', quizCmp.side === 'truth');
  $('r-cmp-auto').classList.toggle('on', !!quizCmp.auto);
  const lbl = $('r-replay-label');
  if (quizCmp.on) lbl.textContent = (quizCmp.side === 'mine' ? '내 선택' : '정답') + (quizCmp.auto ? ' ⇄ 자동 교차' : (quizCmp.rate === 0.25 ? ' · 0.25× 교차' : ' · 1× 교차'));
  for (const id of ['btn-slow', 'btn-real', 'btn-peak']) { const el = $(id); if (el) el.hidden = quizCmp.on; }
  const rt = $('r-track'); if (rt) rt.hidden = quizCmp.on;
}
function applyQuizCmpView() {
  const sc = quizCmpScript(); if (!sc) return;
  if (sc.model === 'body') setView('body', { cam: sc.cam || 'upper', instant: true });
  else setView('face');
  updateCamChips();
}
function openQuizCmp() {
  if (state.phase !== 'reveal' || !state.round || state.round.script.kind !== 'signal') return;
  if (!state.last || state.last.verdict !== 'wrong' || !state.last.answerKey || state.last.answerKey === 'none') return;
  const r = state.round;
  const ad = r.choices.find((x) => x.key === state.last.answerKey) || r.pool.find((x) => x.key === state.last.answerKey);
  if (!ad || !ad.playable) return;
  quizCmp.on = true; quizCmp.auto = false; quizCmp.mineAd = ad; quizCmp.mine = scriptForAdapter(ad);
  quizCmp.side = 'mine'; quizCmp.rate = 0.25; quizCmp.playing = true;
  { const b = quizCmpBounds(quizCmp.mine); quizCmp.t = b.t0; quizCmp.t1 = b.t1; }
  $('r-cmp').hidden = false;
  $('r-cmp-mine').textContent = '내 선택 · ' + labelOfKey(state.last.answerKey);
  const sig = r.script.signal;
  $('r-cmp-truth').textContent = '정답 · ' + (sig.num ? '#' + sig.num + ' ' + sig.name : sig.name);
  $('btn-cmp').hidden = true;
  hideClip();
  applyQuizCmpView();
  updateQuizCmpUI();
}
function closeQuizCmp() {
  if (!quizCmp.on) return;
  quizCmp.on = false; quizCmp.auto = false;
  $('r-cmp').hidden = true;
  const sc = state.round.script;
  if (sc.model === 'body') setView('body', { cam: sc.cam || 'upper' });
  else setView('face');
  updateQuizCmpUI();
  $('r-replay-label').textContent = state.replay.rate === 0.25 ? '0.25× 슬로우 리플레이' : '1× 리플레이';
  updateMediaSeg();
  syncClip();
}
function setQuizCmpSide(side) {
  if (!quizCmp.on) return;
  quizCmp.side = side; quizCmp.playing = true; quizCmp.auto = false;
  const b = quizCmpBounds(quizCmpScript()); quizCmp.t = b.t0; quizCmp.t1 = b.t1;
  applyQuizCmpView(); updateQuizCmpUI();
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
  quizCmp.on = false;
  $('r-replay-label').textContent = rate === 0.25 ? '0.25× 슬로우 리플레이' : (rate === 0.5 ? '0.5× 리플레이' : '1× 리플레이');
  updateQuizUI();
  setReplayTrack();
  updateQuizCmpUI();
  updateMediaSeg();
  syncClip();
}

function setReplayPeak() {
  if (state.phase !== 'reveal' || !state.round) return;
  if (quizCmp.on) { quizCmp.playing = false; quizCmp.t = quizCmp.mine ? (quizCmpScript().tStart + quizCmpScript().dur * 0.5) : quizCmp.t; updateQuizCmpUI(); return; }
  const sc = state.round.script;
  state.replay.t = sc.tStart + sc.dur * 0.5;
  state.replay.playing = false;
  $('r-replay-label').textContent = '피크 순간 고정';
  setReplayTrack();
}

function tickQuiz(dt) {
  const st = state;
  if (!st.round) return;
  if (st.phase === 'reveal' && quizCmp.on) {
    const cs = quizCmpScript();
    if (quizCmp.playing) {
      quizCmp.t += dt * quizCmp.rate;
      if (quizCmp.t >= quizCmp.t1) {
        if (quizCmp.auto) {
          quizCmp.side = quizCmp.side === 'mine' ? 'truth' : 'mine';
          const b = quizCmpBounds(quizCmpScript()); quizCmp.t = b.t0; quizCmp.t1 = b.t1;
          applyQuizCmpView(); updateQuizCmpUI();
        } else quizCmp.t = quizCmpBounds(cs).t0;
      }
    }
    const tt2 = quizCmp.t;
    if (cs.model === 'body') { evaluateBody(cs, tt2); applyBody(); updateGuide(cs, tt2); }
    else { const pose2 = evaluateScript(cs, tt2, W); applyPose(W, pose2); updateGuide(null, 0); }
    return;
  }
  const sc = st.round.script;
  let tt = st.t;
  if (st.phase === 'live') {
    st.t += dt;
    if (st.t >= sc.deadline) { resolve(null, true); return; }
    tt = st.t;
    setTrackLive(st.t / sc.deadline);
    updateGuide(null, 0);
  } else if (st.phase === 'reveal') {
    const rp = st.replay;
    if (rp.playing) {
      rp.t += dt * rp.rate;
      if (rp.t >= rp.t1) { rp.t = rp.t1; rp.playing = false; }
      setReplayTrack();
    }
    tt = rp.t;
  } else {
    updateGuide(null, 0);
  }
  if (sc.model === 'body') {
    evaluateBody(sc, tt);
    applyBody();
    if (st.phase === 'reveal') updateGuide(sc, tt); else updateGuide(null, 0);
  } else {
    const pose = evaluateScript(sc, tt, W);
    applyPose(W, pose);
    updateGuide(null, 0);
  }
}

// ─────────────────────────────────────────────── SRS 숙련도 · 복습 표시
function masteryData() {
  const out = [];
  for (const p of FACE_DATA.parts) {
    let total = 0, seen = 0, learned = 0;
    for (const a of ALL) {
      if (a.part !== p || !a.playable) continue;
      total++;
      const e = state.srs.items[a.num];
      if (e) { seen++; if (e.box >= 2) learned++; }
    }
    if (total) out.push({ part: p, total, seen, learned });
  }
  return out;
}
function renderMastery(el, compact) {
  if (!el) return;
  const rows = masteryData().filter((r) => !compact || r.seen > 0);
  el.innerHTML = '';
  if (!rows.length) {
    const d = document.createElement('div'); d.className = 'mnote';
    d.textContent = compact ? '아직 기록이 없습니다 — 훈련을 시작하면 부위별 진행이 쌓입니다.' : '';
    el.appendChild(d); return;
  }
  for (const r of rows) {
    const row = document.createElement('div'); row.className = 'mrow';
    const p = document.createElement('span'); p.className = 'mp'; p.textContent = r.part;
    const bar = document.createElement('span'); bar.className = 'mbar';
    const fill = document.createElement('i'); fill.style.width = (r.learned / r.total * 100).toFixed(1) + '%';
    bar.appendChild(fill);
    const n = document.createElement('span'); n.className = 'mn'; n.textContent = r.learned + '/' + r.total;
    row.append(p, bar, n);
    el.appendChild(row);
  }
}
function updateSrsTag() {
  // 결과 화면의 SRS 박스 표시
  const el = $('r-srs'); if (!el) return;
  const sc = state.round && state.round.script;
  if (!sc || sc.kind !== 'signal') { el.hidden = true; return; }
  const e = state.srs.items[reviewKeyOf(sc.signal)];
  if (!e) { el.hidden = true; return; }
  el.hidden = false;
  const lbl = e.box === 0 ? '복습 대기' : ('박스 ' + e.box + ' · ' + (e.box >= 4 ? '완료' : SRS_DAYS[e.box] + '일 후 복습'));
  el.textContent = 'SRS ' + lbl + ' (✓' + e.right + ' ✗' + e.wrong + ')';
}
function updateSrsUI() {
  const n = reviewAdapters().length;
  const rn = $('review-n'); if (rn) rn.textContent = n;
  const crn = $('c-review-n'); if (crn) crn.textContent = n;
  const btn = $('btn-review');
  if (btn) { btn.disabled = n === 0; btn.classList.toggle('off', n === 0); }
  const opt = $('opt-scope');
  if (opt) {
    const o = opt.querySelector('option[value="review"]');
    if (o) { o.textContent = '오답 복습 (' + n + ')'; o.disabled = n === 0; }
  }
  renderMastery($('c-mastery-bars'), false);
  renderMastery($('q-mastery'), true);
  updateSrsTag();
}

// ─────────────────────────────────────────────── catalog
function buildCatalogUI() {
  const c = (FACE_DATA && FACE_DATA.counts) || {};
  const clipN = ALL.filter((a) => a.clip).length;
  const cs = $('c-stats');
  cs.innerHTML = `얼굴 3D <b>${c.face_direct || 0}</b> · 얼굴 부분 <b>${c.face_partial || 0}</b> · 전신 3D <b>${c.body_direct || 0}</b> · 전신 부분 <b>${c.body_partial || 0}</b> · 추가 요소 필요 <b>${c.needs_extra || 0}</b> · 합계 <b>${ALL.length}</b> · 실사 클립 <b>${clipN}</b>`;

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
  const sts = [['전체', '전체'], ['direct', '얼굴 3D'], ['partial', '얼굴 부분'], ['body_direct', '전신 3D'], ['body_partial', '전신 부분'], ['needs_extra', '추가 요소'], ['clip', '실사 클립']];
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

  // camera preset chips for the detail view
  const cw = $('d-cams');
  cw.innerHTML = '';
  for (const preset of CAM_PRESETS) {
    const b = document.createElement('button');
    b.className = 'chip cam'; b.dataset.cam = preset; b.textContent = BODY_CAM_KO[preset];
    b.addEventListener('click', () => { if (cat.shown && cat.shown.model === 'body') { setView('body', { cam: preset }); updateCamChips(); } });
    cw.appendChild(b);
  }

  $('c-search').addEventListener('input', (e) => { cat.filter.q = e.target.value; renderCatalogList(); });
  $('d-close').addEventListener('click', closeCatalogDetail);
  $('d-play1').addEventListener('click', () => startCatalogPlay(1));
  $('d-play025').addEventListener('click', () => startCatalogPlay(0.25));
  $('d-peak').addEventListener('click', setCatalogPeak);
  $('d-prev').addEventListener('click', () => catalogStep(-1));
  $('d-next').addEventListener('click', () => catalogStep(1));
  $('d-guide').addEventListener('click', () => { state.guide.on = !state.guide.on; updateGuideToggleUI(); });
  for (const b of $('d-mediaseg').querySelectorAll('button')) b.addEventListener('click', () => setClipMode(b.dataset.clip));
  $('d-cmp-open').addEventListener('click', openCompare);
  $('d-cmp-close').addEventListener('click', closeCompare);
  $('d-cmp-a').addEventListener('click', () => setCompareActive('A'));
  $('d-cmp-b').addEventListener('click', () => setCompareActive('B'));
  $('d-cmp-auto').addEventListener('click', () => {
    if (!cat.cmp.on) return;
    cat.cmp.auto = !cat.cmp.auto;
    if (cat.cmp.auto) { const other = cat.cmp.active === 'A' ? 'B' : 'A'; cat.cmp.active = other; showCatalogItem(cmpAd(other), cat.rate); }
    renderCmpBox();
  });
  renderCatalogList();
}

function catalogFiltered() {
  const q = (cat.filter.q || '').trim().toLowerCase();
  return ALL.filter((a) => {
    if (cat.filter.part !== '전체' && a.part !== cat.filter.part) return false;
    if (cat.filter.status === 'clip') { if (!a.clip) return false; }
    else if (cat.filter.status !== '전체' && a.status !== cat.filter.status) return false;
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
    if (a.clip) { const v = document.createElement('span'); v.className = 'cl-clip'; v.textContent = '실사'; b.appendChild(v); }
    const g = document.createElement('span'); g.className = 'cl-tag t-' + a.status; g.textContent = STATUS_TAG[a.status];
    b.append(n, t, g);
    b.addEventListener('click', () => openCatalog(a));
    frag.appendChild(b);
  }
  wrap.appendChild(frag);
}

function cmpAd(side) { return side === 'A' ? cat.cmp.a : cat.cmp.b; }

function openCatalog(a) {
  cat.open = a;
  cat.cmp.on = false; cat.cmp.a = null; cat.cmp.b = null; cat.cmp.active = 'A'; cat.cmp.auto = false;
  showCatalogItem(a, 1);
  $('panel-catalog').scrollTop = 0;
}

function updateGuideToggleUI() {
  const b = $('d-guide'); if (!b) return;
  b.classList.toggle('on', !!state.guide.on);
  b.textContent = state.guide.on ? '가이드 ON' : '가이드 OFF';
  const r = $('r-guide'); if (r) { r.classList.toggle('on', !!state.guide.on); r.textContent = state.guide.on ? '가이드 ON' : '가이드 OFF'; }
}

function updateCmpUI() {
  $('d-cmp-open').hidden = !(cat.open && cat.open.playable && !cat.cmp.on && (cat.open.similar || []).some((n) => ALL_BY_NUM[n] && ALL_BY_NUM[n].playable));
  $('d-cmp-box').hidden = !(cat.cmp.on && cat.shown && cat.shown.playable);
}

function showCatalogItem(a, rate) {
  cat.shown = a;
  const playable = !!a.playable;
  const isBody = a.model === 'body';
  $('c-browse').hidden = true;
  $('c-detail').hidden = false;
  $('d-num').textContent = '#' + a.num;
  $('d-title').textContent = a.name;
  $('d-badge').textContent = STATUS_TAG[a.status];
  $('d-badge').className = 'badge s-' + a.status;
  $('d-meta').textContent = a.part + ' · ' + a.statusKo + (isBody ? ' · 전신 뼈대' : ' · 얼굴') + (a.clip ? ' · 실사 클립' : '');
  $('d-sum').textContent = a.item.summary;
  const noteEl = $('d-note');
  if (a.status === 'partial' || a.status === 'body_partial') { noteEl.hidden = false; noteEl.textContent = '빠진 요소 — ' + a.note; }
  else { noteEl.hidden = true; noteEl.textContent = ''; }
  const tipEl = $('d-tip');
  if (a.status === 'needs_extra' && a.tip) { tipEl.hidden = false; tipEl.textContent = a.tip; } else { tipEl.hidden = true; tipEl.textContent = ''; }
  $('d-play').hidden = !playable;
  $('d-msg').hidden = playable;
  $('d-cams').hidden = !(playable && isBody);
  $('d-bs-head').textContent = isBody ? '적용 관절 값' : '적용 블렌드셰이프';
  $('d-mediaseg').hidden = !a.clip;
  updateMediaSeg();
  const gt = (isBody && a.bodyRecipe) ? guideText(a.bodyRecipe) : '';
  $('d-guide-tag').textContent = gt;
  $('d-guide-tag').hidden = !gt;
  $('d-guide').hidden = !isBody;
  updateGuideToggleUI();
  updateCmpUI();
  if (cat.cmp.on) renderCmpBox();
  if (!playable) {
    $('d-msg').textContent = '3D 모델로는 재생할 수 없습니다 — ' + a.note;
    cat.script = null; cat.bodyScript = null; cat.playing = false;
  } else if (isBody) {
    cat.script = null;
    cat.bodyScript = makeBodyCatalogScript(a);
    setView('body', { cam: (a.bodyRecipe && a.bodyRecipe.cam) || 'upper' });
    updateCamChips();
    startCatalogPlay(rate || 1);
  } else {
    cat.bodyScript = null;
    setView('face');
    cat.script = null;
    startCatalogPlay(rate || 1);
  }
  syncClip();
}

function openCompare() {
  const a = cat.open;
  if (!a || !a.playable) return;
  const sims = (a.similar || []).map((n) => ALL_BY_NUM[n]).filter((s) => s && s.playable);
  if (!sims.length) return;
  cat.cmp.on = true; cat.cmp.a = a; cat.cmp.b = sims[0]; cat.cmp.active = 'A'; cat.cmp.auto = false;
  showCatalogItem(a, cat.rate || 1);
  renderCmpBox();
  updateCmpUI();
}

function closeCompare() {
  if (!cat.cmp.on) return;
  const a = cat.cmp.a || cat.open;
  cat.cmp.on = false; cat.cmp.auto = false; cat.cmp.b = null; cat.cmp.active = 'A';
  showCatalogItem(a, cat.rate || 1);
  updateCmpUI();
}

function setCompareActive(side) {
  if (!cat.cmp.on) return;
  const ad = cmpAd(side); if (!ad) return;
  cat.cmp.active = side; cat.cmp.auto = false;
  showCatalogItem(ad, cat.rate || 1);
  renderCmpBox();
}

function renderCmpBox() {
  const a = cat.cmp.a, b = cat.cmp.b;
  if (!a || !b) return;
  $('d-cmp-a').textContent = 'A #' + a.num + ' ' + a.name;
  $('d-cmp-b').textContent = 'B #' + b.num + ' ' + b.name;
  $('d-cmp-a').classList.toggle('on', cat.cmp.active === 'A');
  $('d-cmp-b').classList.toggle('on', cat.cmp.active === 'B');
  $('d-cmp-auto').classList.toggle('on', cat.cmp.auto);
  const opts = $('d-cmp-opts'); opts.innerHTML = '';
  const sims = (a.similar || []).map((n) => ALL_BY_NUM[n]).filter((s) => s && s.playable);
  for (const s of sims) {
    const btn = document.createElement('button');
    btn.className = 'chip' + (b.num === s.num ? ' on' : '');
    btn.textContent = '#' + s.num + ' ' + s.name;
    btn.addEventListener('click', () => {
      cat.cmp.b = s; cat.cmp.active = 'B'; cat.cmp.auto = false;
      showCatalogItem(s, cat.rate || 1);
      renderCmpBox();
    });
    opts.appendChild(btn);
  }
}

function closeCatalogDetail() {
  $('c-detail').hidden = true;
  $('c-browse').hidden = false;
  cat.open = null; cat.shown = null; cat.script = null; cat.bodyScript = null; cat.playing = false;
  cat.cmp.on = false; cat.cmp.a = null; cat.cmp.b = null; cat.cmp.auto = false;
  hideClip();
  updateGuide(null, 0);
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
  const a = cat.shown;
  if (!a || !a.playable) return;
  cat.rate = rate;
  if (a.model === 'body') {
    if (!cat.bodyScript) cat.bodyScript = makeBodyCatalogScript(a);
    const sc = cat.bodyScript;
    cat.t0 = 0; cat.t1 = sc.tStart + sc.dur + 0.85; cat.t = cat.t0; cat.playing = true;
    setCatLabel(rate === 0.25 ? '0.25× 슬로우 재생' : '1× 재생');
    updateCatTrack(); updateCatBs();
    return;
  }
  if (!cat.script) cat.script = makeCatalogScript(a);
  const sc = cat.script;
  cat.t0 = 0;
  cat.t1 = sc.tStart + sc.dur + 0.85;
  cat.t = cat.t0; cat.playing = true;
  setCatLabel(rate === 0.25 ? '0.25× 슬로우 재생' : '1× 재생');
  updateCatTrack();
  updateCatBs();
}

function setCatalogPeak() {
  const a = cat.shown;
  if (!a) return;
  if (a.model === 'body' && cat.bodyScript) {
    const sc = cat.bodyScript;
    cat.t = sc.tStart + sc.dur * 0.5;
    cat.playing = false;
    setCatLabel('피크 순간 고정');
    updateCatTrack();
    return;
  }
  if (!cat.script) return;
  const sc = cat.script;
  cat.t = sc.tStart + sc.dur * 0.5;
  cat.playing = false;
  setCatLabel('피크 순간 고정');
  updateCatTrack();
}

function activeCatScript() {
  if (cat.shown && cat.shown.model === 'body') return cat.bodyScript;
  return cat.script;
}

function updateCatTrack() {
  const sc = activeCatScript(); if (!sc) return;
  const span = Math.max(0.001, cat.t1 - cat.t0);
  $('d-track-fill').style.width = (clamp((cat.t - cat.t0) / span, 0, 1) * 100).toFixed(2) + '%';
  const mark = $('d-track-mark');
  mark.hidden = false;
  mark.style.left = (clamp((sc.tStart - cat.t0) / span, 0, 1) * 100).toFixed(2) + '%';
  mark.style.width = (clamp(sc.dur / span, 0.02, 1) * 100).toFixed(2) + '%';
}

function updateCatBs() {
  const a = cat.shown;
  if (a && a.model === 'body') {
    const sc = cat.bodyScript;
    $('d-bs').textContent = sc ? bodyRecipeSummary(sc.recipe) : '';
    return;
  }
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

// 비교 모드 '⇄ 자동 교차': 한 신호가 끝나면 다른 신호로 넘어가 이어 재생
function afterCatCycleEnd() {
  if (cat.cmp.on && cat.cmp.auto && cat.cmp.b) {
    const other = cat.cmp.active === 'A' ? 'B' : 'A';
    cat.cmp.active = other;
    const ad = cmpAd(other);
    const rate = cat.rate || 1;
    showCatalogItem(ad, rate);
    renderCmpBox();
    return true;
  }
  setCatLabel('재생 끝');
  return false;
}

function tickCatalogFace(dt) {
  if (cat.shown && cat.shown.model === 'face' && cat.script) {
    const sc = cat.script;
    if (cat.playing) {
      cat.t += dt * cat.rate;
      if (cat.t >= cat.t1) { cat.t = cat.t1; cat.playing = false; afterCatCycleEnd(); }
      updateCatTrack();
    }
    const pose = evaluateScript(sc, cat.t, W);
    applyPose(W, pose);
  } else {
    const pose = evaluateScript(state.idle, state.clockTime % 28.9, W);
    applyPose(W, pose);
  }
}

function tickCatalogBody(dt) {
  if (cat.shown && cat.shown.model === 'body' && cat.bodyScript) {
    const sc = cat.bodyScript;
    if (cat.playing) {
      cat.t += dt * cat.rate;
      if (cat.t >= cat.t1) { cat.t = cat.t1; cat.playing = false; if (afterCatCycleEnd()) return; }
      updateCatTrack();
    }
    evaluateBody(sc, cat.t);
    applyBody();
    updateGuide(sc, cat.t);
  } else {
    tickBodyIdle();
  }
}

function tickBodyIdle() {
  if (!bodyReady) return;
  if (!state.bodyIdle) state.bodyIdle = makeBodyIdle();
  evaluateBody(state.bodyIdle, state.clockTime % 23.0);
  applyBody();
  updateGuide(null, 0);
}

function tickFaceIdle() {
  if (!modelReady) return;
  const pose = evaluateScript(state.idle, state.clockTime % 28.9, W);
  applyPose(W, pose);
}

// ─────────────────────────────────────────────── 실사 클립 (하이브리드: 3D / 실사)
function updateMediaSeg() {
  const seg = $('d-mediaseg');
  for (const b of seg.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.clip === 'real') === !!state.clipOn);
  const rb = $('r-mediaseg');
  if (rb) {
    rb.hidden = !(state.mode === 'quiz' && state.phase === 'reveal' && state.round && state.round.script.kind === 'signal' && state.round.script.signal && state.round.script.signal.clip);
    for (const b of rb.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.clip === 'real') === !!state.clipOn);
  }
  for (const el of document.querySelectorAll('.clip-rate')) {
    el.hidden = !state.clipOn;
    el.textContent = state.clipRate === 0.5 ? '0.5× 느리게' : '1×';
    el.classList.toggle('on', state.clipRate === 0.5);
  }
}
function setClipMode(mode) {
  state.clipOn = mode === 'real';
  updateMediaSeg();
  syncClip();
}
function toggleClipRate() {
  state.clipRate = state.clipRate === 0.5 ? 1 : 0.5;
  updateMediaSeg();
  const v = $('clip-video');
  try { v.playbackRate = state.clipRate; } catch (e) { /* ignore */ }
}
function syncClip() {
  let ad = null;
  if (state.mode === 'catalog' && cat.shown && cat.shown.clip && state.clipOn) ad = cat.shown;
  else if (state.mode === 'quiz' && state.phase === 'reveal' && state.clipOn && !quizCmp.on) {
    const sc = state.round && state.round.script;
    if (sc && sc.kind === 'signal' && sc.signal && sc.signal.clip) ad = sc.signal;
  }
  const v = $('clip-video'), wrap = $('clip-wrap');
  if (!ad) {
    wrap.hidden = true;
    try { v.pause(); } catch (e) { /* ignore */ }
    return;
  }
  if (v.dataset.num !== ad.num) {
    v.dataset.num = ad.num;
    v.poster = './' + ad.clip.replace(/\.mp4$/, '.jpg');
    v.src = './' + ad.clip + '?v=2';
  }
  v.loop = true; v.muted = true;
  try { v.playbackRate = state.clipRate; } catch (e) { /* ignore */ }
  wrap.hidden = false;
  layoutClip();
  const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
}
function layoutClip() {
  const wrap = $('clip-wrap'); if (!wrap || wrap.hidden) return;
  const panel = document.querySelector('#panel-' + state.mode);
  let bottom = 0, right = 0;
  if (panel && !panel.hidden) {
    const r = panel.getBoundingClientRect();
    if (window.innerWidth >= 900) right = Math.max(0, window.innerWidth - r.left + 12);
    else bottom = Math.max(0, window.innerHeight - r.top + 6);
  }
  wrap.style.bottom = bottom + 'px';
  wrap.style.right = right + 'px';
  wrap.style.top = '0px';
}
function hideClip() {
  const wrap = $('clip-wrap'); if (wrap) wrap.hidden = true;
  const v = $('clip-video'); if (v) { try { v.pause(); } catch (e) { /* ignore */ } }
}

// ─────────────────────────────────────────────── lab UI (face)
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
  if (m === 'lab') {
    state.clockTime = 0; updateLabActive();
    setView('face');
    hideClip();
  } else if (m === 'quiz') {
    updateQuizUI();
    if (state.round) {
      if (state.phase === 'reveal' && quizCmp.on) {
        applyQuizCmpView();
      } else {
        const sc = state.round.script;
        if (sc.model === 'body') setView('body', { cam: sc.cam || 'upper' }); else setView('face');
      }
    }
    updateMediaSeg(); syncClip();
  } else if (m === 'catalog') {
    hideClip();
    const cur = cat.shown || cat.open;
    if (cur) {
      setCatLabel(cat.playing ? (cat.rate === 0.25 ? '0.25× 슬로우 재생' : '1× 재생') : '일시정지');
      setView(cur.model === 'body' ? 'body' : 'face', cur.model === 'body' ? { cam: (cur.bodyRecipe && cur.bodyRecipe.cam) || 'upper' } : {});
      updateGuideToggleUI();
      updateMediaSeg(); syncClip();
    }
  }
}

function wireEvents() {
  $('tab-quiz').addEventListener('click', () => setMode('quiz'));
  $('tab-catalog').addEventListener('click', () => setMode('catalog'));
  $('tab-lab').addEventListener('click', () => setMode('lab'));
  $('view-face').addEventListener('click', () => setView('face'));
  $('view-body').addEventListener('click', () => setView('body'));

  $('btn-catch').addEventListener('click', onCatch);
  $('btn-none').addEventListener('click', onNone);
  $('btn-back').addEventListener('click', onBack);
  $('btn-sheet-none').addEventListener('click', () => resolve('none', false));
  $('btn-next').addEventListener('click', newRound);
  $('btn-slow').addEventListener('click', () => startReplay(0.25));
  $('btn-real').addEventListener('click', () => startReplay(1));
  $('btn-peak').addEventListener('click', setReplayPeak);
  $('r-guide').addEventListener('click', () => { state.guide.on = !state.guide.on; updateGuideToggleUI(); });
  for (const b of $('r-mediaseg').querySelectorAll('button')) b.addEventListener('click', () => setClipMode(b.dataset.clip));
  for (const b of document.querySelectorAll('.clip-rate')) b.addEventListener('click', toggleClipRate);
  $('btn-cmp').addEventListener('click', openQuizCmp);
  $('r-cmp-close').addEventListener('click', closeQuizCmp);
  $('r-cmp-mine').addEventListener('click', () => setQuizCmpSide('mine'));
  $('r-cmp-truth').addEventListener('click', () => setQuizCmpSide('truth'));
  $('r-cmp-auto').addEventListener('click', () => { if (!quizCmp.on) return; quizCmp.auto = !quizCmp.auto; quizCmp.playing = true; updateQuizCmpUI(); });
  $('btn-review').addEventListener('click', () => {
    if (!reviewAdapters().length) return;
    state.opts.scope = 'review'; $('opt-scope').value = 'review';
    buildPartOptions(); updatePoolNote();
    if (modelReady) newRound();
  });
  $('btn-q-mastery').addEventListener('click', () => { const el = $('q-mastery'); el.hidden = !el.hidden; });

  $('q-search').addEventListener('input', renderSheetChoices);

  $('opt-scope').addEventListener('change', (e) => {
    if (e.target.value === 'review' && reviewAdapters().length === 0) { e.target.value = state.opts.scope; updatePoolNote(); return; }
    state.opts.scope = e.target.value;
    buildPartOptions();
    updatePoolNote();
    if (modelReady) newRound();
  });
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
  $('btn-reset-srs').addEventListener('click', () => {
    state.srs = { items: {} };
    saveSrs();
    updateSrsUI();
    updateSrsTag();
  });

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 150));

  document.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (state.mode === 'catalog') {
      if (e.code === 'Space' && (cat.script || cat.bodyScript)) { e.preventDefault(); if (cat.playing) cat.playing = false; else startCatalogPlay(cat.rate || 1); }
      return;
    }
    if (state.mode !== 'quiz') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.phase === 'live') onCatch();
      else if (state.phase === 'reveal' && !quizCmp.on && !state.replay.playing) startReplay(state.replay.rate);
    } else if (e.key === 'n' || e.key === 'N') {
      if (state.phase === 'live') onNone();
    } else if (e.key === 'Enter') {
      if (state.phase === 'reveal') newRound();
      else if (state.phase === 'sheet') onBack();
    }
  });
}

// ─────────────────────────────────────────────── debug pose (tuning hook; also used by verification)
function makeDebugScript(recipe) {
  const rng = mulberry32(1234);
  return {
    kind: 'signal', noise: null, signal: null, recipe, o: recipe.o || null, k: 1,
    tStart: 0, dur: recipe.dur, atk: recipe.atk, dec: recipe.dec, cam: recipe.cam || 'upper', base: makeBodyBase(rng), deadline: 999,
  };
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

  // camera transition
  if (camAnim) {
    camAnim.t += dt;
    const k = smooth(Math.min(1, camAnim.t / camAnim.dur));
    camera.position.lerpVectors(camAnim.p0, camAnim.p1, k);
    controls.target.lerpVectors(camAnim.t0, camAnim.t1, k);
    camera.lookAt(controls.target);
    if (camAnim.t >= camAnim.dur) {
      camera.position.copy(camAnim.p1);
      controls.target.copy(camAnim.t1);
      controls.enabled = true;
      controls.update();
      camAnim = null;
    }
  }

  if (modelReady && sceneReady) {
    if (dbgPose && bodyReady) {
      const sc = makeDebugScript(dbgPose.recipe);
      evaluateBody(sc, sc.dur * (dbgPose.frac == null ? 0.5 : dbgPose.frac));
      applyBody();
      updateGuide(dbgPose.guide ? sc : null, sc.dur * (dbgPose.frac == null ? 0.5 : dbgPose.frac));
    } else if (state.mode === 'quiz') {
      const rv = state.round ? state.round.view : 'face';
      if (rv === view.mode) tickQuiz(dt);
      else { tickQuiz(dt); if (view.mode === 'body') tickBodyIdle(); else tickFaceIdle(); }
    } else if (state.mode === 'lab') {
      if (view.mode === 'face') tickLab(); else tickBodyIdle();
    } else {
      if (view.mode === 'body') tickCatalogBody(dt); else tickCatalogFace(dt);
    }
    if (!camAnim) controls.update();
  }
  if (renderer && scene && camera) renderer.render(scene, camera);
}

async function boot() {
  loadStats();
  loadSrs();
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
    state, IDX, SIGNALS, CORE_ADAPT, cat, view, quizCmp, GUIDE, BODY_ANCHORS, BONES, bodyMeshes, camera, scene,
    get ALL() { return ALL; },
    get ALL() { return ALL; },
    get counts() { return FACE_DATA ? FACE_DATA.counts : null; },
    get dataTotal() { return ALL.length; },
    openCatalog(num) { const a = ALL_BY_NUM[String(num).padStart(3, '0')]; if (a) openCatalog(a); return a ? a.num : null; },
    closeCatalogDetail, catalogStep, setMode, newRound, resolve, onCatch, onNone, startReplay, setReplayPeak,
    setScope(s) { state.opts.scope = s; $('opt-scope').value = s; buildPartOptions(); updatePoolNote(); newRound(); },
    setPart(p) { state.opts.part = p; $('opt-part').value = p; updatePoolNote(); newRound(); },
    get poolSize() { return currentPool().length; },
    get N() { return N; },
    get names() { return NAME_OF.slice(); },
    setView, setBodyCam(preset) { if (view.mode !== 'body') setView('body'); frameBody(preset, true); },
    bodyRecipeSummary,
    debugPose(recipe, cam, frac, guide) {
      dbgPose = { recipe, frac: frac == null ? 0.5 : frac, guide: !!guide };
      if (view.mode !== 'body') setView('body', { cam: cam || recipe.cam || 'upper', instant: true });
      else if (cam) frameBody(cam, false);
    },
    clearDebugPose() { dbgPose = null; },
    poseNow(rc, frac) { dbgPose = { recipe: rc, frac: frac == null ? 0.5 : frac, guide: false }; const sc = makeDebugScript(rc); evaluateBody(sc, sc.dur * dbgPose.frac); applyBody(); return true; },
    // ── 진단용 튜닝 훅: 표면 레이캐스트 · 손끝 관통 측정
    probeSurface(ys, xs, zFrom) {
      const rc = new THREE.Raycaster(); const out = [];
      for (const y of ys) {
        const row = { y, z: [] };
        for (const x of xs) {
          rc.set(new THREE.Vector3(x, y, zFrom == null ? 0.6 : zFrom), new THREE.Vector3(0, 0, -1)); rc.far = 2;
          const hits = rc.intersectObjects(bodyMeshes, false);
          row.z.push(hits.length ? +hits[0].point.z.toFixed(4) : null);
        }
        out.push(row);
      }
      return out;
    },
    probeSide(ys, zs, sign) {
      const rc = new THREE.Raycaster(); const out = [];
      for (const y of ys) {
        const row = { y, x: [] };
        for (const z of zs) {
          rc.set(new THREE.Vector3(0.6 * sign, y, z), new THREE.Vector3(-sign, 0, 0)); rc.far = 2;
          const hits = rc.intersectObjects(bodyMeshes, false);
          row.x.push(hits.length ? +hits[0].point.x.toFixed(4) : null);
        }
        out.push(row);
      }
      return out;
    },
    fingertipGaps() {
      const dirs = []; const t = (1 + Math.sqrt(5)) / 2;
      for (const v of [[1, t, 0], [-1, t, 0], [1, -t, 0], [-1, -t, 0], [0, 1, t], [0, -1, t], [0, 1, -t], [0, -1, -t], [t, 0, 1], [-t, 0, 1], [t, 0, -1], [-t, 0, -1]]) { const vv = new THREE.Vector3(...v).normalize(); dirs.push(vv); }
      const rc = new THREE.Raycaster(); const out = {};
      for (const side of ['L', 'R']) {
        for (const fn of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
          const b = BONES[(side === 'L' ? 'LeftHand' : 'RightHand') + fn + '3']; if (!b) continue;
          const p = new THREE.Vector3(); b.getWorldPosition(p);
          let best = Infinity, outside = true;
          for (const d of dirs) {
            rc.set(p, d); rc.far = 0.25;
            const hits = rc.intersectObjects(bodyMeshes, false);
            // 자기 손가락 표면(≈1cm 이내)은 건너뛰고 다른 부위 표면과의 관계만 본다
            let h = null;
            for (const hh of hits) { if (hh.distance > 0.011) { h = hh; break; } }
            if (!h) continue;
            if (h.distance < best) { best = h.distance; outside = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(d) < 0 : true; }
          }
          out[side + fn] = { p: p.toArray().map((v) => +v.toFixed(3)), gap: best === Infinity ? null : +(outside ? best : -best).toFixed(4) };
        }
      }
      return out;
    },
    anchorWorldPos(name) { const v = new THREE.Vector3(); const r = anchorWorld(name, v); return r ? r.toArray().map((x) => +x.toFixed(4)) : null; },
    get bodyInfo() {
      return {
        ready: bodyReady, bones: Object.keys(BONES), boneCount: Object.keys(BONES).length,
        anchors: Object.keys(BODY_ANCHORS), hips: bodyRestHipsPos.toArray(),
        viewMode: view.mode, camPreset: view.cam,
      };
    },
    get info() { return { modelReady, bodyReady, errs: window.__errs, renderer: renderer ? renderer.info.render : null, headSize: [headSize.x, headSize.y, headSize.z], headCenter: [headCenter.x, headCenter.y, headCenter.z], camera: camera ? camera.position.toArray() : null, target: controls ? controls.target.toArray() : null, dataTotal: ALL.length, counts: FACE_DATA ? FACE_DATA.counts : null, view: view.mode, cam: view.cam }; },
  };
}

boot();
