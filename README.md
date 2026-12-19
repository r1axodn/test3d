# microexpr-3d

微表情(microexpression) 관찰 훈련을 위한 3D 얼굴 프로토타입. Three.js WebGL로 실제 얼굴 스캔 모델을 렌더링하고, ARKit 52개 블렌드셰이프로 매 라운드 무작위 베이스라인과 짧은 미세표정 이탈을 실시간 합성한다.

- 라이브: https://r1axodn.github.io/test3d/
- 정적 사이트(GitHub Pages) — 빌드 도구 없음, 모든 의존성을 `vendor/`에 포함.

## 기능

### 훈련 모드
- 범위 선택: **핵심 16종** / **3D 구현 전체**(direct 81) / **부분 구현 포함**(direct+partial 125), 부위 필터(머리·이마·눈썹·눈·귀·코·입·입술·뺨·턱·아래턱·얼굴).
- 매 라운드 시드 기반 랜덤으로 **베이스라인** 생성: 깜빡임 간격·쌍깜빡임, 미세 시선 이동, 고개 기울기, 호흡성 움직임, 약한 좌우 비대칭.
- 무작위 시점에 **0.3~0.8초** 미세표정 이탈(강도 0.18~0.50 조절, ±15% 지터) 또는 **노이즈**(단순 깜빡임·시선 이동·고개 움직임·변화 없음 — 비율 없음/보통/많음).
- 407 도감 신호는 같은 부위 유사 신호 중심 **4~8지선다** + 검색, 핵심 16종은 4지선다 + 검색.
- 결과: 정답 여부, 반응 시간, **신호 번호(#034)·부위·지원 상태(3D 구현 / 부분 구현 + 빠진 요소)**, 적용된 ARKit 블렌드셰이프·고개·시선 수치, **0.25× 슬로우 리플레이**(1× 다시보기·피크 순간 고정 포함).
- 세션 적중률·평균 반응 시간은 `localStorage`에 저장.

### 도감 모드 (`data/signals-407.json`)
- 《FBI 관찰의 기술》 001~407 전체를 번호·짧은 신호명·부위·한 줄 요약·구현 상태로 수록(원문 문장·스캔 이미지 없음).
- 상태 집계: **3D 구현 81 · 부분 구현 44 · 추가 요소 필요 80 · 전신 필요 202 = 407**.
- 검색 + 부위 필터(19개 부위) + 상태 필터.
- 3D 구현·부분 구현 항목을 누르면 **즉시 3D 얼굴에서 재생**: 1× / 0.25× 슬로우 / 피크 고정 / 적용 블렌드셰이프·고개·시선 표시 / 이전·다음 이동.
- 추가 요소 필요·전신 필요 항목은 억지 재생 없이 왜 얼굴 전용 모델로 안 되는지 한 줄로 안내.
- 001~205의 `direct`·`partial` 125개 항목 모두 고유한 ARKit 52 블렌드셰이프 + 고개(yaw/pitch/roll)·시선·지속시간·진입/이탈·반복(진동) 프로파일 레시피를 가진다.

### 실험실 모드
- ARKit 52개 블렌드셰이프 슬라이더(핵심 34개 + 전체 52개 보기)와 전역 강도(0.1~1.0).
- 프리셋: 억제된 분노, 미세 혐오, 편측 경멸, 불안, 슬픔 억제, 놀람.

### 데이터 재생성
- `python3 tools/build_signals.py` → `data/signals-407.json`.

## 3D 모델 출처·라이선스
- 얼굴 모델: `assets/facecap.glb` — [three.js](https://github.com/mrdoob/three.js) 예제 `examples/models/gltf/facecap.glb` (three.js 저장소, MIT License; 모델 제공: [Face Cap](https://www.bannaflak.com/face-cap/) · bannaflak.com). 별도 모델 라이선스 파일은 없으며 three.js 예제 페이지에 "model by Face Cap"으로 크레딧되어 있다.
  - 크기 332,808바이트, `gltfpack` 압축(Meshopt `EXT_meshopt_compression`, `KHR_mesh_quantization`, KTX2 `KHR_texture_basisu`).
  - 메쉬: 머리 2,694정점(52개 morph target), 눈구슬 2×530정점, 치아 614정점.
  - morph target 52종: browInnerUp, browDown_L/R, browOuterUp_L/R, eyeLookUp/Down/In/Out_L/R, eyeBlink_L/R, eyeSquint_L/R, eyeWide_L/R, cheekPuff, cheekSquint_L/R, noseSneer_L/R, jawOpen, jawForward, jawLeft, jawRight, mouthFunnel, mouthPucker, mouthLeft, mouthRight, mouthRollUpper/Lower, mouthShrugUpper/Lower, mouthClose, mouthSmile_L/R, mouthFrown_L/R, mouthDimple_L/R, mouthUpperUp_L/R, mouthLowerDown_L/R, mouthPress_L/R, mouthStretch_L/R, tongueOut.
- three.js r187 (MIT) — `vendor/three.module.js`, `vendor/three.core.js`, addons(OrbitControls, GLTFLoader, KTX2Loader, MeshoptDecoder, RoomEnvironment, BufferGeometryUtils, SkeletonUtils, WorkerPool, ktx-parse, zstddec, basis_transcoder).

## 솔직한 한계
- 얼굴 전용 모델이다. 전신·손·어깨·머리카락·소품·소리가 없고, 동공 크기·홍조·땀·눈물·정맥·치아/혀의 세부 움직임은 표현하지 못한다(부분 구현 항목).
- 머리카락·눈썹 텍스처가 없는 매끈한 스캔 두상이라 사진 같은 실사 인물은 아니다(반실사 스컬프 톤).
- 훈련 강도(0.18~0.50)는 실제 사람의 미세표정보다 크게 과장되어 있다.
- WebGL이 막힌 인앱 웹뷰(일부 앱 내장 브라우저)에서는 열리지 않는다 — Safari/Chrome에서 열 것.
