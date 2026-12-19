# microexpr-3d

微表情(microexpression)·비언어 신호 관찰 훈련을 위한 3D 프로토타입. Three.js WebGL로 **얼굴 전용 3D 두상**(facecap.glb, ARKit 블렌드셰이프 52종)과 **전신 3D 뼈대 리그**(Xbot.glb, Mixamo 67조인트)를 렌더링하고, 407개 비언어 신호 도감을 두 모델에서 재생한다.

- 라이브: https://r1axodn.github.io/test3d/
- 정적 사이트(GitHub Pages) — 빌드 도구 없음, 모든 의존성을 `vendor/`에 포함.

## 기능

### 얼굴 / 전신 듀얼 뷰
- 상단 왼쪽 `얼굴 / 전신` 버튼으로 전환. 도감에서 항목을 누르면 그 항목의 모델(얼굴·전신)로 **자동 전환**되고, 전신 항목은 권장 카메라 프리셋(상반신·손·몸통·얼굴 접촉·전신·하체·발)으로 부드럽게 포커스된다.
- 전신 뷰는 OrbitControls 자유 회전·줌, 상세 패널의 카메라 프리셋 칩으로 시점 전환.

### 훈련 모드
- 범위 선택: **핵심 16종**(얼굴) / **얼굴 3D 구현**(81) / **얼굴 부분 포함**(125) / **전신 3D 전체**(236) / **얼굴+전신 전체**(361). 부위 필터는 범위에 맞는 부위만 표시.
- 매 라운드 시드 기반 랜덤 **베이스라인**: 얼굴은 깜빡임·시선·고개 기울기·호흡·좌우 비대칭, 전신은 호흡 깊이·무게중심 이동·고개 흔들림.
- 무작위 시점에 이탈(얼굴: 0.3~0.8초 미세표정, 전신: 0.5~3.2초 자세 변화) 또는 **노이즈**(얼굴: 깜빡임·시선·고개·없음, 전신: 무게중심 이동·호흡 변화·고개·없음).
- 407 도감 신호는 같은 부위 유사 신호 중심 4~8지선다 + 검색.
- 결과: 정답 여부·반응 시간·신호 번호(#034)·부위·지원 상태·적용된 블렌드셰이프 또는 **전신 관절 값**(본 회전 각도·손 IK 목표·진동)·**0.25× 슬로우 리플레이**(1×·피크 고정 포함).
- 세션 적중률·평균 반응 시간은 `localStorage`에 저장.

### 도감 모드 (`data/signals-407.json`)
- 《FBI 관찰의 기술》 001~407 전체를 번호·짧은 신호명·부위·한 줄 요약·구현 상태로 수록(원문 문장·스캔 이미지 없음).
- 상태 집계: **얼굴 3D 81 · 얼굴 부분 44 · 전신 3D 179 · 전신 부분 57 · 추가 요소 필요 46 = 407**.
- 검색 + 부위 필터(19개 부위) + 상태 필터(얼굴 3D·얼굴 부분·전신 3D·전신 부분·추가 요소).
- 재생 가능한 항목을 누르면 해당 모델에서 **즉시 재생**: 1× / 0.25× 슬로우 / 피크 고정 / 적용 값 표시 / 이전·다음.
- 001~205의 얼굴 `direct`·`partial` 125개 레시피는 이전 버전 그대로 유지. 기존 `needs_extra` 80개 중 51개(손으로 머리·얼굴·턱·목 만지기 등)를 전신 레시피로 옮겼고, 206~407(202개) 중 185개에 전신 레시피를 부여, 17개는 정직하게 추가 요소 필요로 남겼다. 빠지는 요소가 있으면 `body_partial` + 한 줄 노트.
- 236개 전신 레시피 모두 고유한 본 각도·손 IK·진동·타이밍·카메라 프리셋을 가진다(빌드 스크립트에서 중복 레시피 검증).

### 실험실 모드
- ARKit 52개 블렌드셰이프 슬라이더(핵심 34개 + 전체 52개 보기)와 전역 강도(0.1~1.0), 프리셋 6종.

### 데이터 재생성
- `python3 tools/build_signals.py` → `data/signals-407.json` (전신 레시피는 `tools/body_recipes.py`).

## 3D 모델 출처·라이선스
- **얼굴**: `assets/facecap.glb` — [three.js](https://github.com/mrdoob/three.js) 예제 `examples/models/gltf/facecap.glb` (three.js 저장소, MIT License; 모델 제공: [Face Cap](https://www.bannaflak.com/face-cap/)). 332,808바이트, 52개 morph target, `gltfpack` 압축(Meshopt·KTX2).
- **전신**: `assets/Xbot.glb` — [three.js](https://github.com/mrdoob/three.js) r187 예제 `examples/models/gltf/Xbot.glb` (three.js 저장소, MIT License; 모델 출처 Mixamo — three.js 예제 페이지에 "model from mixamo.com" 크레딧).
  - 크기 2,930,032바이트. 스킨 조인트 **67개**: `Hips · Spine · Spine1 · Spine2 · Neck · Head · HeadTop_End · Left/RightEye · Left/RightShoulder · Arm · ForeArm · Hand · (Thumb·Index·Middle·Ring·Pinky)1~4 ×좌우 · Left/RightUpLeg · Leg · Foot · ToeBase · Toe_End`.
  - 손가락 본: **한 손당 5지 × 4관절 = 20개, 양손 40개** (Thumb1~4, Index1~4, Middle1~4, Ring1~4, Pinky1~4).
  - 원래의 주황색 재질을 차분한 무광 슬레이트/다크 조인트 재질로 교체(MeshStandardMaterial, roughness 0.72~0.88).
  - 포함된 내장 애니메이션(agree·headShake·idle·run·sad_pose·sneak_pose·walk)은 재생하지 않고, 정지 T포즈에서 본 로컬 오일러 + 두 뼈 팔 IK로 자세를 합성한다.
- three.js r187 (MIT) — `vendor/three.module.js`, `vendor/three.core.js`, addons(OrbitControls, GLTFLoader, KTX2Loader, MeshoptDecoder, RoomEnvironment 등).

## 솔직한 한계
- 얼굴 모델에는 머리카락·소품·소리가 없고 동공 크기·홍조·땀·눈물·정맥은 표현하지 못한다.
- 전신 모델은 사람 스캔이 아닌 로봇 마네킹이라 피부·체모·얼굴 표정·소품(넥타이·목걸이·반지·의자·테이블 등)·상대방이 없고 손가락 접촉이 정확하지 않다. 이런 항목은 전신 부분으로 두고 빠진 요소를 적었다.
- 정맥·홍조·소름·땀·흉터·옷차림·소리·말하기·상대방 상호작용 등은 3D로 불가능해 추가 요소 필요로 남겼다.
- 훈련 강도(0.18~0.50)는 실제보다 크게 과장되어 있다.
- WebGL이 막힌 인앱 웹뷰에서는 열리지 않는다 — Safari/Chrome에서 열 것.
