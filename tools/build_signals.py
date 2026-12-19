#!/usr/bin/env python3
"""Builds data/signals-407.json for the test3d catalog/quiz.

Only short signal titles, part names, status tags, our own one-line summaries,
and ARKit blendshape recipes are stored — no book sentences or scans.
"""
import json
import os

PART_RANGES = [
    ("머리", 1, 18), ("이마", 19, 29), ("눈썹", 30, 35), ("눈", 36, 78),
    ("귀", 79, 84), ("코", 85, 96), ("입", 97, 140), ("입술", 141, 166),
    ("뺨·턱", 167, 181), ("아래턱", 182, 196), ("얼굴", 197, 205),
    ("목", 206, 222), ("어깨", 223, 231), ("팔", 232, 256), ("손", 257, 325),
    ("가슴·몸통", 326, 350), ("골반·엉덩이", 351, 360), ("다리", 361, 387),
    ("발", 388, 407),
]


def part_of(n):
    for name, a, b in PART_RANGES:
        if a <= n <= b:
            return name
    raise ValueError(n)


items = []


def add(num, title, status, summary, note=None, recipe=None):
    n = int(num)
    assert 1 <= n <= 407
    it = {"num": f"{n:03d}", "title": title, "part": part_of(n), "status": status, "summary": summary}
    if note:
        it["note"] = note
    if recipe:
        it["recipe"] = recipe
    items.append(it)


def face(num, title, status, summary, note=None, recipe=None):
    add(num, title, status, summary, note, recipe)


def body(num, title, summary):
    add(num, title, "needs_body", summary,
        "전신·손·다리 등 몸 전체 모델이 필요 — 얼굴 전용 모델 범위 밖")


# ───────────────────────────── 001~018 머리 ─────────────────────────────
face("001", "머리 장식", "needs_extra", "모자·안전모·장식으로 지위·직업·소속을 드러냄",
     "머리 장식(소품)이 없어 얼굴 모델로는 표현 불가")
face("002", "머리카락", "needs_extra", "머리카락의 상태와 스타일이 건강·정체성을 보여 줌",
     "모델에 머리카락이 없어 표현 불가")
face("003", "머리카락 만지기", "needs_extra", "머리카락을 돌리고 쓰다듬는 진정 행동", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("004", "머리카락 만지기(손바닥 밖)", "needs_extra", "손바닥을 밖으로 향한 채 머리카락을 만져 편안함을 드러냄", "손·머리카락이 필요해 표현 불가")
face("005", "머리카락 쓸어 넘기기", "needs_extra", "손가락으로 머리카락을 넘겨 스트레스를 완화·의심 표현", "손·머리카락이 필요해 표현 불가")
face("006", "머리카락 환기하기", "needs_extra", "목 뒤 머리카락을 들어 올려 열과 스트레스를 떨침", "손·머리카락이 필요해 표현 불가")
face("007", "머리카락 젖히기", "needs_extra", "머리카락을 홱 젖히거나 만져 관심을 끌려 함", "손·머리카락이 필요해 표현 불가")
face("008", "머리카락 잡아당기기", "needs_extra", "머리카락을 잡아당겨 긴장·불안을 달램", "손·머리카락이 필요해 표현 불가")
face("009", "머리 끄덕이기", "direct", "고개를 아래위로 끄덕이며 긍정·동의를 보임", None,
     {"bs": {"browInnerUp": 0.10, "mouthSmile_L": 0.12, "mouthSmile_R": 0.12},
      "head": {"yaw": 0, "pitch": 26, "roll": 0}, "dur": 0.45, "attack": 0.32, "decay": 0.5})
face("010", "머리 끄덕이기(상충)", "direct", "끄덕이면서 입술을 오므려 말과 몸이 어긋남", None,
     {"bs": {"mouthPucker": 0.82, "mouthShrugLower": 0.25, "mouthFunnel": 0.15, "browDown_L": 0.18, "browDown_R": 0.18},
      "head": {"yaw": 0, "pitch": 24, "roll": 0}, "dur": 0.5, "attack": 0.3, "decay": 0.5})
face("011", "뒤통수 토닥이기", "needs_extra", "뒤통수를 토닥여 스트레스를 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("012", "머리 긁기", "needs_extra", "머리를 긁으며 불안·의심을 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("013", "머리 쓰다듬기", "needs_extra", "머리를 쓰다듬으며 자신을 진정시킴", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("014", "배 문지르며 머리 긁기", "needs_extra", "한 손으로 배를 문지르고 다른 손으로 머리를 긁음", "두 손·몸통이 필요해 표현 불가")
face("015", "후딩(머리 뒤 손깍지)", "needs_extra", "팔꿈치를 들어 머리 뒤에서 손깍지를 낌", "팔·어깨 자세가 필요해 표현 불가")
face("016", "머리로 손 가져가기", "needs_extra", "멍한 상태에서 손이 머리로 향함", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("017", "머리 위 손깍지", "needs_extra", "머리 위에서 손깍지를 겨루는 우월·자신감 자세", "팔·손이 필요해 표현 불가")
face("018", "모자 들어 올리기", "needs_extra", "모자를 들어 머리를 통풍시킴", "모자(소품)가 필요해 표현 불가")

# ───────────────────────────── 019~029 이마 ─────────────────────────────
face("019", "긴장한 이마", "partial", "스트레스로 이마 근육이 뻣뻣하게 긴장",
     "이마 근육의 팽팽한 주름은 직접 표현 불가 — 눈썹 미세 상승으로 근사",
     {"bs": {"browOuterUp_L": 0.35, "browOuterUp_R": 0.35, "browInnerUp": 0.40, "eyeWide_L": 0.12, "eyeWide_R": 0.12},
      "dur": 0.8, "attack": 0.25, "decay": 0.45})
face("020", "이마 찌푸리기", "direct", "이마를 찌푸려 잘못됨·불안·집중을 드러냄", None,
     {"bs": {"browDown_L": 0.72, "browDown_R": 0.72, "browInnerUp": 0.35, "eyeSquint_L": 0.22, "eyeSquint_R": 0.22},
      "dur": 0.6})
face("021", "보톡스 맞은 이마", "needs_extra", "보톡스로 이마 주름이 사라져 감정 읽기가 어려움",
     "이마 근육 마비로 굳은 정적 상태 — 표정 모션으로 재현 불가")
face("022", "이마의 주름", "needs_extra", "깊은 이마 주름은 고된 삶·야외 활동을 암시",
     "피부 주름(영구 특징)은 모델·모션으로 표현 불가")
face("023", "땀이 나는 이마", "partial", "스트레스로 이마에 땀이 맺힘",
     "땀방울 표현 불가 — 미간 긴장·입술 압착으로 근사",
     {"bs": {"browInnerUp": 0.30, "browDown_L": 0.25, "browDown_R": 0.25, "eyeSquint_L": 0.12, "eyeSquint_R": 0.12,
             "mouthPress_L": 0.18, "mouthPress_R": 0.18}, "dur": 0.8})
face("024", "고동치는 관자놀이 정맥", "partial", "관자놀이 정맥이 고동쳐 자율신경 활성화를 보임",
     "관자 정맥 고동 표현 불가 — 미간·눈가 긴장과 고개 경직으로 근사",
     {"bs": {"browDown_L": 0.40, "browDown_R": 0.40, "browInnerUp": 0.30, "eyeWide_L": 0.18, "eyeWide_R": 0.18,
             "mouthPress_L": 0.22, "mouthPress_R": 0.22}, "head": {"yaw": 0, "pitch": 1.5, "roll": 1.2}, "dur": 0.8})
face("025", "이마 문지르기", "needs_extra", "이마를 문지르며 두통·걱정·긴장을 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("026", "손가락으로 이마 가리키기", "needs_extra", "이마를 손가락으로 가리키는 모욕적 행동", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("027", "손으로 이마 누르기", "needs_extra", "손으로 이마를 지그시 눌러 긴장을 완화", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("028", "어리둥절한 표정", "direct", "눈썹을 찌푸리고 실눈·곁눈질·고개 기울임으로 혼란을 보임", None,
     {"bs": {"browDown_L": 0.45, "browDown_R": 0.45, "browInnerUp": 0.50, "eyeSquint_L": 0.45, "eyeSquint_R": 0.45,
             "mouthPress_L": 0.20, "mouthPress_R": 0.20}, "side": True,
      "gaze": {"yaw": 14, "pitch": -3}, "head": {"yaw": 3, "pitch": 0, "roll": 8}, "dur": 0.75})
face("029", "모자로 이마 가리기", "needs_extra", "모자·후드로 이마를 가려 부끄러움을 숨김", "모자(소품)가 필요해 표현 불가")

# ───────────────────────────── 030~035 눈썹 ─────────────────────────────
face("030", "눈썹 아치(행복)", "direct", "눈썹을 빠르게 올려 아치를 만들며 반가움을 보임", None,
     {"bs": {"browOuterUp_L": 0.95, "browOuterUp_R": 0.95, "browInnerUp": 0.35, "eyeWide_L": 0.35, "eyeWide_R": 0.35,
             "cheekSquint_L": 0.15, "cheekSquint_R": 0.15}, "dur": 0.18, "attack": 0.3, "decay": 0.5})
face("031", "눈썹으로 인사하기", "direct", "눈썹을 올리고 눈을 크게 떠 멀리서도 인사를 건넴", None,
     {"bs": {"browOuterUp_L": 0.90, "browOuterUp_R": 0.90, "browInnerUp": 0.30, "eyeWide_L": 0.30, "eyeWide_R": 0.30,
             "mouthSmile_L": 0.30, "mouthSmile_R": 0.30}, "dur": 0.35})
face("032", "눈썹 아치(긴장)", "direct", "충격·나쁜 소식에 눈썹을 오래 올린 채 긴장한 얼굴", None,
     {"bs": {"browOuterUp_L": 0.85, "browOuterUp_R": 0.85, "browInnerUp": 0.60, "eyeWide_L": 0.30, "eyeWide_R": 0.30,
             "mouthPress_L": 0.42, "mouthPress_R": 0.42, "jawOpen": 0.06}, "dur": 1.2})
face("033", "눈썹 아치 + 턱 당김", "partial", "눈썹은 아치형, 아래턱은 목 쪽으로 당겨 놀람·의문을 보임",
     "아래턱을 목 쪽으로 당기는 후퇴는 블렌드셰이프에 없어 입 다뭄·턱 최소화로 근사",
     {"bs": {"browOuterUp_L": 0.80, "browOuterUp_R": 0.80, "browInnerUp": 0.50, "eyeWide_L": 0.25, "eyeWide_R": 0.25,
             "mouthPress_L": 0.55, "mouthPress_R": 0.55, "mouthShrugLower": 0.35, "mouthClose": 0.40, "jawOpen": 0.03},
      "head": {"yaw": 0, "pitch": 4, "roll": 0}, "dur": 0.9})
face("034", "눈썹 비대칭", "direct", "한쪽 눈썹만 올려 의심·불확실을 드러냄", None,
     {"bs": {"browOuterUp_L": 1.0, "browInnerUp": 0.15, "browDown_R": 0.10, "eyeSquint_L": 0.10, "mouthPress_L": 0.12},
      "side": True, "dur": 0.75})
face("035", "눈썹 사이 좁히기", "direct", "미간을 찌푸려 문제·걱정·반감을 드러냄", None,
     {"bs": {"browDown_L": 0.85, "browDown_R": 0.85, "browInnerUp": 0.45, "eyeSquint_L": 0.30, "eyeSquint_R": 0.30,
             "noseSneer_L": 0.10, "noseSneer_R": 0.10}, "dur": 0.35})

# ───────────────────────────── 036~078 눈 ─────────────────────────────
face("036", "동공 팽창", "partial", "편안하거나 좋은 대상에서 동공이 커짐",
     "동공 크기 변화 표현 불가 — 눈꺼풀 이완·눈가 부드러움으로 근사",
     {"bs": {"eyeBlink_L": 0.08, "eyeBlink_R": 0.08, "eyeWide_L": 0.14, "eyeWide_R": 0.14,
             "cheekSquint_L": 0.20, "cheekSquint_R": 0.20, "browInnerUp": 0.10}, "dur": 0.9})
face("037", "동공 수축", "partial", "불쾌·부정 감정에서 동공이 점처럼 줄어듦",
     "동공 수축 표현 불가 — 눈가 긴장·실눈으로 근사",
     {"bs": {"eyeSquint_L": 0.50, "eyeSquint_R": 0.50, "browDown_L": 0.30, "browDown_R": 0.30,
             "cheekSquint_L": 0.25, "cheekSquint_R": 0.25}, "dur": 0.6})
face("038", "이완된 눈", "direct", "눈과 눈가 근육이 풀려 편안하고 자신감 있어 보임", None,
     {"bs": {"eyeBlink_L": 0.12, "eyeBlink_R": 0.12, "cheekSquint_L": 0.14, "cheekSquint_R": 0.14,
             "browInnerUp": 0.06, "eyeWide_L": 0.08, "eyeWide_R": 0.08}, "dur": 0.9})
face("039", "눈구멍 좁아짐", "direct", "눈 밑 근육이 수축해 눈구멍이 가늘어짐", None,
     {"bs": {"eyeSquint_L": 0.85, "eyeSquint_R": 0.85, "cheekSquint_L": 0.35, "cheekSquint_R": 0.35,
             "browDown_L": 0.25, "browDown_R": 0.25}, "dur": 0.6})
face("040", "눈 밑 떨림", "partial", "눈 밑 작은 근육이 떨려 걱정·두려움을 드러냄",
     "눈 밑 근육의 미세 떨림은 표현 제한 — cheekSquint 짧은 반복 수축으로 근사",
     {"bs": {"cheekSquint_L": 0.42, "eyeSquint_L": 0.25}, "side": True, "osc": {"cycles": 3, "depth": 0.75}, "dur": 0.4})
face("041", "깜박임의 빈도", "direct", "평소보다 잦은 깜박임 빈도로 각성·긴장을 보임", None,
     {"bs": {"browInnerUp": 0.10}, "blinks": {"count": 3, "dur": 0.11, "amp": 1.0, "gap": 0.16}, "dur": 0.65})
face("042", "눈 자주 깜박이기", "direct", "불안·스트레스로 깜박임이 잦아짐", None,
     {"bs": {"browInnerUp": 0.14, "eyeWide_L": 0.10, "eyeWide_R": 0.10},
      "blinks": {"count": 4, "dur": 0.10, "amp": 1.0, "gap": 0.12}, "dur": 0.7})
face("043", "눈 맞춤", "direct", "시선을 정면에 맞춰 상대를 바라봄", None,
     {"bs": {"browInnerUp": 0.08}, "gazeHold": True, "dur": 1.0})
face("044", "눈 피하기", "direct", "불편하거나 호감이 없을 때 시선을 옆으로 피함", None,
     {"bs": {"eyeSquint_L": 0.15, "eyeSquint_R": 0.15, "browInnerUp": 0.15}, "side": True,
      "gaze": {"yaw": 22, "pitch": 6}, "head": {"yaw": -8, "pitch": 2, "roll": 0}, "dur": 0.8})
face("045", "시선과 우월감", "direct", "시선을 흔들림 없이 맞추고 턱을 살짝 들어 우월감을 보임", None,
     {"bs": {"browDown_L": 0.15, "browDown_R": 0.15, "eyeSquint_L": 0.10, "eyeSquint_R": 0.10,
             "mouthPress_L": 0.15, "mouthPress_R": 0.15}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": -4, "roll": 0}, "dur": 1.0})
face("046", "적극적인 눈 맞춤", "direct", "눈이 마주칠 때까지 적극적으로 바라보며 말을 걸 기회를 찾음", None,
     {"bs": {"browInnerUp": 0.20, "eyeWide_L": 0.25, "eyeWide_R": 0.25, "browOuterUp_L": 0.20, "browOuterUp_R": 0.20,
             "mouthSmile_L": 0.15, "mouthSmile_R": 0.15}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 3, "roll": 0}, "dur": 1.0})
face("047", "시선과 감정", "direct", "관심 어린 눈빛과 부드러운 표정이 친밀감의 첫 단서", None,
     {"bs": {"eyeBlink_L": 0.12, "eyeBlink_R": 0.12, "cheekSquint_L": 0.30, "cheekSquint_R": 0.30,
             "mouthSmile_L": 0.30, "mouthSmile_R": 0.30, "browInnerUp": 0.15}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 0, "roll": 5}, "dur": 1.2})
face("048", "시선 마주치기", "direct", "상냥한 얼굴로 눈을 마주쳐 관심·호의를 전함", None,
     {"bs": {"mouthSmile_L": 0.45, "mouthSmile_R": 0.45, "cheekSquint_L": 0.40, "cheekSquint_R": 0.40,
             "browInnerUp": 0.20, "eyeBlink_L": 0.10, "eyeBlink_R": 0.10}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 0, "roll": 6}, "dur": 1.0})
face("049", "응시하기 대 빤히 쳐다보기", "direct", "눈을 크게 뜨고 미간을 좁힌 채 뚫어지게 쳐다봄", None,
     {"bs": {"eyeWide_L": 0.30, "eyeWide_R": 0.30, "browDown_L": 0.35, "browDown_R": 0.35,
             "eyeSquint_L": 0.15, "eyeSquint_R": 0.15, "mouthPress_L": 0.20, "mouthPress_R": 0.20}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 2, "roll": 0}, "dur": 1.3})
face("050", "감은 눈", "direct", "눈을 오래 감아 불편한 정보를 차단하려 함", None,
     {"bs": {"eyeBlink_L": 1.0, "eyeBlink_R": 1.0, "browInnerUp": 0.12, "mouthPress_L": 0.15, "mouthPress_R": 0.15},
      "dur": 1.4, "attack": 0.15, "decay": 0.25})
face("051", "눈 감아 강조하기", "direct", "짧게 눈을 감아 상대 말에 동의·강조를 보탬", None,
     {"bs": {"eyeBlink_L": 0.95, "eyeBlink_R": 0.95, "browInnerUp": 0.15, "mouthSmile_L": 0.10, "mouthSmile_R": 0.10},
      "dur": 0.30})
face("052", "눈 가리기", "needs_extra", "손으로 눈을 가려 나쁜 소식·부정 감정을 차단", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("053", "눈 감고 콧등 문지르기", "needs_extra", "눈을 감고 콧등을 문지르며 걱정·의심을 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("054", "울기", "partial", "눈을 찡그리고 입꼬리를 내려 울음을 터뜨림",
     "눈물·흐느낌 표현 불가 — 찡그린 눈·처진 입꼬리·눈썹 안쪽 올림으로 근사",
     {"bs": {"browInnerUp": 0.95, "eyeBlink_L": 0.55, "eyeBlink_R": 0.55, "eyeSquint_L": 0.60, "eyeSquint_R": 0.60,
             "cheekSquint_L": 0.50, "cheekSquint_R": 0.50, "mouthFrown_L": 0.65, "mouthFrown_R": 0.65,
             "mouthUpperUp_L": 0.35, "mouthUpperUp_R": 0.35, "jawOpen": 0.18, "mouthShrugLower": 0.30}, "dur": 1.2})
face("055", "물체 움켜잡고 울기", "needs_extra", "목걸이·셔츠를 움켜잡고 울어 더 심한 괴로움을 보임", "손·소품이 필요해 표현 불가")
face("056", "눈동자 왔다 갔다 하기", "direct", "눈동자가 좌우로 빠르게 오가며 불안·의심·탐색을 보임", None,
     {"bs": {"browInnerUp": 0.25, "browDown_L": 0.20, "browDown_R": 0.20, "eyeWide_L": 0.12, "eyeWide_R": 0.12},
      "gazeOsc": {"yaw": 18, "pitch": 0, "cycles": 2.5}, "dur": 1.2})
face("057", "눈동자 측면 바라보기", "direct", "시선을 위·아래 옆쪽으로 돌려 생각하는 중임을 보임", None,
     {"bs": {"browInnerUp": 0.15, "eyeSquint_L": 0.10, "eyeSquint_R": 0.10}, "side": True,
      "gaze": {"yaw": 24, "pitch": -6}, "dur": 1.0})
face("058", "눈꺼풀 떨림", "direct", "눈꺼풀이 잔떨림해 불신·고통·단어 탐색을 드러냄", None,
     {"bs": {"browInnerUp": 0.22, "eyeSquint_L": 0.15, "eyeSquint_R": 0.15},
      "blinks": {"count": 4, "dur": 0.07, "amp": 0.35, "gap": 0.08}, "dur": 0.6})
face("059", "눈 가리키기", "needs_extra", "검지로 눈 밑을 가리켜 의심·의혹을 표시", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("060", "눈 가리키기 + 동반 행동", "needs_extra", "눈 가리키기에 아치형 눈썹·다문 입술·당긴 턱이 동반됨", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("061", "눈동자 굴리기", "direct", "눈동자를 위로 굴려 경멸·반항을 드러냄", None,
     {"bs": {"browOuterUp_L": 0.30, "browOuterUp_R": 0.30, "eyeWide_L": 0.20, "eyeWide_R": 0.20,
             "mouthPress_L": 0.10, "mouthPress_R": 0.10}, "gaze": {"yaw": 0, "pitch": -22},
      "gazeOsc": {"yaw": 16, "pitch": 0, "cycles": 1.5}, "head": {"yaw": 0, "pitch": -3, "roll": 2}, "dur": 1.0})
face("062", "눈꺼풀 만지기", "needs_extra", "눈을 감고 눈꺼풀을 만져 부적절한 말을 차단", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("063", "피로한 눈", "partial", "눈꺼풀이 무겁고 눈가가 처져 피로를 보임",
     "부종·다크서클 표현 불가 — 무거운 윗눈꺼풀·눈가 이완으로 근사",
     {"bs": {"eyeBlink_L": 0.35, "eyeBlink_R": 0.35, "eyeSquint_L": 0.20, "eyeSquint_R": 0.20,
             "browInnerUp": 0.20, "mouthShrugLower": 0.15}, "dur": 1.2})
face("064", "먼 곳 바라보기", "direct", "시선을 먼 곳으로 올려 깊이 생각하는 중임을 보임", None,
     {"bs": {"eyeWide_L": 0.10, "eyeWide_R": 0.10, "browInnerUp": 0.12}, "gaze": {"yaw": 6, "pitch": -14},
      "head": {"yaw": 0, "pitch": -5, "roll": 0}, "dur": 1.3})
face("065", "명한 눈", "partial", "시선이 흐리고 입이 살짝 벌어져 멍한 상태",
     "초점 흐림·약물 상태 표현 불가 — 고정 시선·느슨한 눈꺼풀·입 벌림으로 근사",
     {"bs": {"eyeBlink_L": 0.25, "eyeBlink_R": 0.25, "eyeWide_L": 0.06, "eyeWide_R": 0.06, "jawOpen": 0.14,
             "mouthShrugUpper": 0.10, "browInnerUp": 0.08}, "gaze": {"yaw": 4, "pitch": 2}, "dur": 1.4})
face("066", "곁눈질하기", "direct", "고개는 두고 눈동자만 옆으로 돌려 의심·경계를 보임", None,
     {"bs": {"eyeSquint_L": 0.25, "eyeSquint_R": 0.25, "browDown_L": 0.20, "browDown_R": 0.20,
             "mouthPress_L": 0.15, "mouthPress_R": 0.15}, "side": True,
      "gaze": {"yaw": 26, "pitch": 0}, "head": {"yaw": -6, "pitch": 0, "roll": 0}, "dur": 1.0})
face("067", "천장·하늘 바라보기", "direct", "고개를 뒤로 젖히고 하늘을 보며 탄식·간청을 보임", None,
     {"bs": {"browInnerUp": 0.45, "eyeWide_L": 0.20, "eyeWide_R": 0.20, "mouthFrown_L": 0.25, "mouthFrown_R": 0.25,
             "mouthShrugLower": 0.30}, "gaze": {"yaw": 0, "pitch": -18},
      "head": {"yaw": 0, "pitch": -16, "roll": 0}, "dur": 1.1})
face("068", "동의 구하기", "direct", "시선을 고정하고 눈썹을 올려 상대의 동의를 살핌", None,
     {"bs": {"browInnerUp": 0.40, "eyeWide_L": 0.25, "eyeWide_R": 0.25, "browOuterUp_L": 0.20, "browOuterUp_R": 0.20,
             "mouthPress_L": 0.15, "mouthPress_R": 0.15}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 4, "roll": 0}, "dur": 1.1})
face("069", "시선 내리기", "direct", "눈을 맞춘 뒤 시선을 내려 존중·겸손·뉘우침을 보임", None,
     {"bs": {"browInnerUp": 0.15, "eyeBlink_L": 0.15, "eyeBlink_R": 0.15, "mouthPress_L": 0.10, "mouthPress_R": 0.10},
      "gaze": {"yaw": 0, "pitch": 20}, "head": {"yaw": 0, "pitch": 7, "roll": 0}, "dur": 0.9})
face("070", "슬픈 눈", "direct", "윗눈꺼풀이 처지고 눈썹 안쪽이 올라가 슬픔을 드러냄", None,
     {"bs": {"browInnerUp": 0.75, "browOuterUp_L": 0.15, "browOuterUp_R": 0.15, "eyeBlink_L": 0.30, "eyeBlink_R": 0.30,
             "cheekSquint_L": 0.12, "cheekSquint_R": 0.12, "mouthFrown_L": 0.30, "mouthFrown_R": 0.30}, "dur": 1.2})
face("071", "눈길 돌리기", "direct", "이야기를 풀거나 기억을 더듬으며 시선을 옆으로 돌림", None,
     {"bs": {"browInnerUp": 0.10, "eyeSquint_L": 0.08, "eyeSquint_R": 0.08}, "side": True,
      "gaze": {"yaw": 20, "pitch": -8}, "head": {"yaw": 5, "pitch": 0, "roll": 0}, "dur": 0.9})
face("072", "오랫동안 뻘히 쳐다보기", "direct", "시선을 한 곳에 둔 채 오래 멍하니 쳐다봄", None,
     {"bs": {"eyeWide_L": 0.12, "eyeWide_R": 0.12, "browInnerUp": 0.08, "jawOpen": 0.05}, "gazeHold": True, "dur": 1.6})
face("073", "실눈 뜨기", "direct", "눈을 가늘게 떠 불쾌·우려·집중을 드러냄", None,
     {"bs": {"eyeSquint_L": 0.85, "eyeSquint_R": 0.85, "cheekSquint_L": 0.30, "cheekSquint_R": 0.30,
             "browDown_L": 0.25, "browDown_R": 0.25, "noseSneer_L": 0.10, "noseSneer_R": 0.10}, "dur": 0.9})
face("074", "실눈 뜨기(가라앉힘)", "direct", "눈꺼풀을 내리며 실눈을 떠 화를 가라앉힘", None,
     {"bs": {"eyeBlink_L": 0.45, "eyeBlink_R": 0.45, "eyeSquint_L": 0.50, "eyeSquint_R": 0.50,
             "browDown_L": 0.30, "browDown_R": 0.30, "mouthPress_L": 0.30, "mouthPress_R": 0.30}, "dur": 1.0})
face("075", "공격적으로 뻘히 쳐다보기", "direct", "미간을 좁히고 깜박임 없이 노려봄", None,
     {"bs": {"browDown_L": 0.85, "browDown_R": 0.85, "browInnerUp": 0.25, "eyeSquint_L": 0.35, "eyeSquint_R": 0.35,
             "eyeWide_L": 0.12, "eyeWide_R": 0.12, "noseSneer_L": 0.20, "noseSneer_R": 0.20,
             "mouthPress_L": 0.35, "mouthPress_R": 0.35}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 4, "roll": 0}, "dur": 1.4})
face("076", "분노한 눈", "partial", "눈살을 찌푸리고 코에 주름을 잡아 분노를 보임",
     "콧구멍 확장·드러난 치아 디테일 부족 — 눈살 찌푸림·코 주름·입술 당김으로 근사",
     {"bs": {"browDown_L": 0.95, "browDown_R": 0.95, "browInnerUp": 0.25, "noseSneer_L": 0.60, "noseSneer_R": 0.60,
             "eyeSquint_L": 0.45, "eyeSquint_R": 0.45, "mouthStretch_L": 0.45, "mouthStretch_R": 0.45,
             "jawOpen": 0.12, "mouthUpperUp_L": 0.25, "mouthUpperUp_R": 0.25}, "dur": 1.0})
face("077", "눈 크게 뜨기(경직)", "direct", "눈을 평소보다 오래 크게 뜬 채 경직됨", None,
     {"bs": {"eyeWide_L": 0.95, "eyeWide_R": 0.95, "browOuterUp_L": 0.50, "browOuterUp_R": 0.50,
             "browInnerUp": 0.30, "jawOpen": 0.08}, "dur": 1.3})
face("078", "눈 꾸미기", "needs_extra", "눈 화장·장식으로 눈을 강조", "화장·장식(소품)이 필요해 표현 불가")

# ───────────────────────────── 079~084 귀 ─────────────────────────────
face("079", "귓불 잡아당기기·문지르기", "needs_extra", "귓불을 잡아당기거나 문질러 의심·망설임을 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("080", "귀 빨개지기", "partial", "귀·얼굴이 붉어지며 자율신경 활성화를 보임",
     "홍조(색 변화) 표현 불가 — 미간 긴장·고개 기울임으로만 근사",
     {"bs": {"browInnerUp": 0.30, "browDown_L": 0.20, "browDown_R": 0.20, "eyeSquint_L": 0.15, "eyeSquint_R": 0.15,
             "mouthPress_L": 0.20, "mouthPress_R": 0.20}, "head": {"yaw": 2, "pitch": 0, "roll": -4}, "dur": 0.9})
face("081", "귀 기울이기", "direct", "고개를 기울여 귀를 소리 쪽으로 향하며 경청함", None,
     {"bs": {"browInnerUp": 0.20, "browOuterUp_L": 0.20, "browOuterUp_R": 0.20, "eyeWide_L": 0.10, "eyeWide_R": 0.10},
      "side": True, "head": {"yaw": 14, "pitch": 1, "roll": 9}, "dur": 1.1})
face("082", "경청하기", "direct", "시선을 맞추고 고개를 기울여 흥미·공감을 보이며 들음", None,
     {"bs": {"browInnerUp": 0.15, "eyeBlink_L": 0.10, "eyeBlink_R": 0.10, "mouthSmile_L": 0.15, "mouthSmile_R": 0.15,
             "cheekSquint_L": 0.15, "cheekSquint_R": 0.15}, "gazeHold": True,
      "head": {"yaw": 0, "pitch": 2, "roll": 7}, "dur": 1.2})
face("083", "귀 장식하기", "needs_extra", "귀걸이·천공으로 지위·소속·취향을 드러냄", "귀 장식(소품)이 필요해 표현 불가")
face("084", "상처 남은 귀", "needs_extra", "반복된 외상으로 귀 연골이 변형됨", "귀 변형(영구 특징)은 모델로 표현 불가")

# ───────────────────────────── 085~096 코 ─────────────────────────────
face("085", "양손으로 코 가리기", "needs_extra", "충격·불안 때 양손으로 코와 입을 가림", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("086", "코 위쪽 주름(혐오)", "direct", "코를 찡그려 윗코에 주름을 만들며 혐오를 보임", None,
     {"bs": {"noseSneer_L": 1.0, "noseSneer_R": 1.0, "mouthUpperUp_L": 0.45, "mouthUpperUp_R": 0.45,
             "cheekSquint_L": 0.30, "cheekSquint_R": 0.30, "eyeSquint_L": 0.35, "eyeSquint_R": 0.35,
             "browDown_L": 0.20, "browDown_R": 0.20}, "dur": 0.7})
face("087", "코 한쪽 주름(엘비스 효과)", "direct", "코와 같은 쪽 윗입술 한쪽만 씰룩여 혐오를 보임", None,
     {"bs": {"noseSneer_L": 1.0, "mouthUpperUp_L": 0.70, "mouthDimple_L": 0.25, "cheekSquint_L": 0.30,
             "eyeSquint_L": 0.25, "mouthSmile_L": 0.12}, "side": True, "dur": 0.7})
face("088", "코 씰룩거리기(카리브해)", "direct", "눈은 그대로 두고 코만 빠르게 씰룩여 무언의 질문을 보냄", None,
     {"bs": {"noseSneer_L": 0.85, "noseSneer_R": 0.85, "mouthUpperUp_L": 0.25, "mouthUpperUp_R": 0.25,
             "browOuterUp_L": 0.25, "browOuterUp_R": 0.25, "browInnerUp": 0.20}, "dur": 0.16, "attack": 0.3, "decay": 0.5})
face("089", "코에 검지 가져가기", "needs_extra", "검지를 코 밑에 오래 두며 걱정·근심을 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("090", "코 스치기", "needs_extra", "검지로 코를 가볍게 여러 번 스쳐 스트레스를 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("091", "코 치켜들기", "direct", "머리를 뒤로 젖히고 코를 치켜들어 우월·오만·분노를 보임", None,
     {"bs": {"eyeBlink_L": 0.30, "eyeBlink_R": 0.30, "browDown_L": 0.25, "browDown_R": 0.25,
             "mouthPress_L": 0.30, "mouthPress_R": 0.30, "noseSneer_L": 0.10, "noseSneer_R": 0.10},
      "head": {"yaw": 0, "pitch": -14, "roll": 0}, "dur": 1.1})
face("092", "코 톡톡 두드리기", "needs_extra", "검지로 코를 톡톡 두드려 의심·인정 신호를 보냄", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("093", "콧구멍 벌렁거리기", "partial", "콧구멍을 벌렁거리며 행동 준비(투쟁·도주)를 보임",
     "콧구멍 확장 표현 불가 — 코 주름·눈 확대·고개 준비 자세로 근사",
     {"bs": {"noseSneer_L": 0.40, "noseSneer_R": 0.40, "browDown_L": 0.30, "browDown_R": 0.30,
             "eyeWide_L": 0.25, "eyeWide_R": 0.25, "jawOpen": 0.10}, "head": {"yaw": 0, "pitch": 2, "roll": 0}, "dur": 0.5})
face("094", "인중 만지기", "needs_extra", "인중을 만지거나 긁어 스트레스를 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("095", "코 몰래 만지기", "needs_extra", "남이 모르게 살짝 코를 만지며 긴장을 숨김", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("096", "코로 빠르게 숨 들이마시기", "needs_extra", "코로 크게 들이마시는 소리로 불편함을 알림", "호흡 소리 신호 — 얼굴 모델로 표현 불가")

# ───────────────────────────── 097~140 입 ─────────────────────────────
face("097", "큰 소리로 숨 짧게 내쉬기", "needs_extra", "입술을 살짝 벌리고 짧게 숨을 내쉬어 불만·스트레스를 보임", "호흡 소리 신호 — 얼굴 모델로 표현 불가")
face("098", "카타르시스 숨 내쉬기", "partial", "뺨을 부풀리고 입술 사이로 길게 숨을 내쉬어 긴장을 털어 냄",
     "숨 내쉬는 소리 표현 불가 — 뺨 부풂·입술 오므림으로 시각 부분만 근사",
     {"bs": {"cheekPuff": 0.85, "mouthPucker": 0.45, "mouthPress_L": 0.20, "mouthPress_R": 0.20,
             "browInnerUp": 0.25, "eyeSquint_L": 0.20, "eyeSquint_R": 0.20}, "dur": 1.1})
face("099", "긍정하는 숨 들이마시기", "needs_extra", "들숨 소리로 동의를 전함", "들숨 소리 신호 — 얼굴 모델로 표현 불가")
face("100", "입가로 공기 빨아들이기", "partial", "입가가 벌어지며 공기를 빠르게 빨아들여 두려움·불안을 보임",
     "빨아들이는 소리 불가 — 입술 살짝 벌림·긴장 표정으로 근사",
     {"bs": {"jawOpen": 0.16, "mouthFunnel": 0.30, "browInnerUp": 0.50, "eyeWide_L": 0.30, "eyeWide_R": 0.30,
             "browDown_L": 0.15, "browDown_R": 0.15}, "dur": 0.5})
face("101", "숨 참기", "partial", "숨을 참고 멈춰 두려움·불안을 보임",
     "호흡 정지 자체는 보이지 않음 — 입 다뭄·턱 긴장·정지 자세로 근사",
     {"bs": {"mouthPress_L": 0.70, "mouthPress_R": 0.70, "mouthClose": 0.40, "browInnerUp": 0.30,
             "browDown_L": 0.20, "browDown_R": 0.20, "eyeWide_L": 0.20, "eyeWide_R": 0.20}, "dur": 1.3})
face("102", "건조한 입", "partial", "입안이 말라 입술이 달라붙고 혀가 입술을 찾음",
     "입안 건조·점액 표현 불가 — 입술 다뭄·핥기 시도로 근사",
     {"bs": {"mouthPress_L": 0.40, "mouthPress_R": 0.40, "mouthShrugLower": 0.30, "tongueOut": 0.15,
             "jawOpen": 0.06, "browInnerUp": 0.25}, "dur": 0.9})
face("103", "입안의 타액 덩어리", "needs_extra", "건조해진 타액이 입가에 뭉쳐 보임", "입안 타액·말림은 모델로 표현 불가")
face("104", "껌 씹기", "direct", "규칙적으로 턱을 움직이며 씹어 마음을 진정시킴", None,
     {"bs": {"jawOpen": 0.30, "mouthClose": 0.35, "mouthShrugLower": 0.15, "cheekSquint_L": 0.10, "cheekSquint_R": 0.10},
      "osc": {"cycles": 2.5, "depth": 1.0}, "dur": 1.0})
face("105", "음성틱", "needs_extra", "갑작스러운 소리·헛기침을 반복함", "음성틱(소리)은 얼굴 모델로 표현 불가")
face("106", "혀 깨물기·씹기", "partial", "뺨 안쪽·혀를 깨물어 스트레스를 달램",
     "혀·뺨 안쪽을 깨무는 디테일 불가 — 뺨 미세 부풂·입 다뭄으로 근사",
     {"bs": {"cheekPuff": 0.30, "mouthPress_L": 0.45, "mouthPress_R": 0.45, "mouthShrugLower": 0.25,
             "jawLeft": 0.12, "browDown_L": 0.20, "browDown_R": 0.20}, "dur": 0.7})
face("107", "입 스트레칭하기", "direct", "입을 아래 양옆으로 늘려 아래 치아를 드러내며 실수를 깨달음", None,
     {"bs": {"mouthLowerDown_L": 0.90, "mouthLowerDown_R": 0.90, "mouthStretch_L": 0.55, "mouthStretch_R": 0.55,
             "jawOpen": 0.28, "browInnerUp": 0.55, "eyeWide_L": 0.35, "eyeWide_R": 0.35,
             "mouthFrown_L": 0.30, "mouthFrown_R": 0.30}, "dur": 0.7})
face("108", "하품하기", "direct", "입을 크게 벌리고 눈을 감아 턱을 자극하며 긴장을 풂", None,
     {"bs": {"jawOpen": 0.95, "mouthFunnel": 0.15, "mouthUpperUp_L": 0.20, "mouthUpperUp_R": 0.20,
             "mouthStretch_L": 0.20, "mouthStretch_R": 0.20, "eyeBlink_L": 0.80, "eyeBlink_R": 0.80,
             "browInnerUp": 0.30, "noseSneer_L": 0.15, "noseSneer_R": 0.15}, "dur": 1.5, "attack": 0.3, "decay": 0.4})
face("109", "담배 피우기", "needs_extra", "스트레스를 받으면 담배를 더 피움", "담배·손·연기 소품 필요")
face("110", "과식", "needs_extra", "스트레스를 식욕으로 바꿔 과식함", "음식·손·전신 필요")
face("111", "혀를 뺨 안쪽에 대기", "partial", "혀를 뺨 안쪽에 대고 밀며 긴장을 달램",
     "혀가 뺨을 미는 융기 표현 불가 — 뺨 부풂·입 다뭄으로 근사",
     {"bs": {"cheekPuff": 0.40, "mouthPress_L": 0.35, "mouthPress_R": 0.35, "mouthRollLower": 0.20,
             "mouthSmile_L": 0.25, "cheekSquint_L": 0.15, "jawLeft": 0.10}, "side": True, "dur": 1.0})
face("112", "혀 내밀기", "direct", "치아 사이로 혀를 갑자기 내밀어 들켰음을 보임", None,
     {"bs": {"tongueOut": 0.90, "jawOpen": 0.25, "browInnerUp": 0.25, "eyeWide_L": 0.20, "eyeWide_R": 0.20,
             "mouthShrugUpper": 0.10}, "dur": 0.6})
face("113", "혀로 모욕하기", "direct", "혀를 길게 내밀어 혐오·위협·모욕을 표현", None,
     {"bs": {"tongueOut": 0.95, "jawOpen": 0.40, "browDown_L": 0.50, "browDown_R": 0.50,
             "eyeWide_L": 0.50, "eyeWide_R": 0.50, "noseSneer_L": 0.30, "noseSneer_R": 0.30},
      "head": {"yaw": 0, "pitch": 5, "roll": 0}, "dur": 0.9})
face("114", "튀어나온 혀", "partial", "집중할 때 혀를 옆이나 입술 위로 내밀어 바쁨을 알림",
     "혀를 옆으로 내미는 방향 제어 불가 — 중립 tongueOut으로 근사",
     {"bs": {"tongueOut": 0.60, "jawOpen": 0.18, "eyeSquint_L": 0.40, "eyeSquint_R": 0.40,
             "browDown_L": 0.45, "browDown_R": 0.45, "mouthPress_L": 0.15, "mouthPress_R": 0.15}, "dur": 1.1})
face("115", "혀를 입천장에 대고 밀기", "partial", "혀를 입천장에 대고 밀며 진정하려 함",
     "입천장 밀기 표현 불가 — 입 살짝 벌림·턱 긴장으로 근사",
     {"bs": {"jawOpen": 0.14, "mouthPress_L": 0.30, "mouthPress_R": 0.30, "mouthShrugLower": 0.25,
             "browDown_L": 0.30, "browDown_R": 0.30, "tongueOut": 0.08}, "dur": 1.1})
face("116", "혀로 치아 핥기", "partial", "건조한 입안에서 혀로 치아를 훑어 스트레스를 달램",
     "혀의 치아 이동 표현 불가 — tongueOut 미량·입 다뭄으로 근사",
     {"bs": {"tongueOut": 0.20, "mouthClose": 0.30, "jawOpen": 0.08, "mouthRollLower": 0.20,
             "eyeSquint_L": 0.20, "eyeSquint_R": 0.20, "browDown_L": 0.20, "browDown_R": 0.20}, "dur": 1.0})
face("117", "혀 빠르게 왔다 갔다 하기", "partial", "혀를 입안에서 빠르게 좌우로 움직여 초조를 달램",
     "혀 좌우 이동 불가 — tongueOut 짧은 반복으로 근사",
     {"bs": {"tongueOut": 0.45, "jawOpen": 0.10, "browDown_L": 0.25, "browDown_R": 0.25,
             "eyeSquint_L": 0.20, "eyeSquint_R": 0.20}, "osc": {"cycles": 3, "depth": 1.0}, "dur": 0.9})
face("118", "손톱으로 치아 튕기기", "needs_extra", "엄지손톱으로 치아를 튕겨 불안을 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("119", "치아 드러내기(두려운 미소)", "direct", "입꼬리를 뒤로 당겨 꽉 다문 치아를 드러내며 두려움을 보임", None,
     {"bs": {"mouthStretch_L": 0.85, "mouthStretch_R": 0.85, "mouthUpperUp_L": 0.35, "mouthUpperUp_R": 0.35,
             "mouthLowerDown_L": 0.25, "mouthLowerDown_R": 0.25, "jawOpen": 0.10, "browInnerUp": 0.45,
             "eyeWide_L": 0.30, "eyeWide_R": 0.30}, "dur": 0.9})
face("120", "치아 톡톡 부딪치기", "partial", "턱을 미세하게 움직여 치아를 부딪치며 긴장을 달램",
     "치아 부딪힘·소리 디테일 부족 — 턱 미세 좌우 움직임으로 근사",
     {"bs": {"jawOpen": 0.08, "mouthPress_L": 0.20, "mouthPress_R": 0.20, "browDown_L": 0.20, "browDown_R": 0.20,
             "mouthShrugLower": 0.15}, "jawSway": {"amp": 0.18, "cycles": 4}, "dur": 0.9})
face("121", "목소리 톤", "needs_extra", "목소리 톤이 상대 인식과 분위기를 바꿈", "음성 신호 — 얼굴 모델로 표현 불가")
face("122", "목소리 음조", "needs_extra", "긴장하면 목소리가 높아지거나 갈라짐", "음성 신호 — 얼굴 모델로 표현 불가")
face("123", "말끝 올리기", "needs_extra", "평서문 끝을 올려 질문처럼 말해 자신 없어 보임", "말하기(음성) 필요")
face("124", "말 더듬기", "needs_extra", "음절을 반복하며 말을 더듬어 불안을 드러냄", "말하기(음성) 필요")
face("125", "답변 미루기", "partial", "대답을 잠시 미루며 생각할 시간을 법",
     "응답 지연(침묵) 자체는 표정으로 안 보임 — 입술 다뭄·시선 고정으로 근사",
     {"bs": {"mouthPress_L": 0.45, "mouthPress_R": 0.45, "mouthShrugLower": 0.20, "browInnerUp": 0.25,
             "eyeWide_L": 0.15, "eyeWide_R": 0.15}, "gazeHold": True, "dur": 1.3})
face("126", "침묵하기", "partial", "의미심장하게 침묵하며 생각·당황을 드러냄",
     "침묵(소리 없음) 표현 불가 — 입 다뭄·정지된 표정으로 근사",
     {"bs": {"mouthPress_L": 0.60, "mouthPress_R": 0.60, "mouthClose": 0.30, "browInnerUp": 0.20,
             "eyeSquint_L": 0.10, "eyeSquint_R": 0.10}, "dur": 1.5})
face("127", "침묵과 정지 반응", "partial", "갑자기 멈춰 서고 굳어 충격·부정 정보를 처리함",
     "호흡 변화·정지 표현 제한 — 고정 시선·눈 확대·입 다뭄으로 근사",
     {"bs": {"eyeWide_L": 0.45, "eyeWide_R": 0.45, "browInnerUp": 0.40, "browDown_L": 0.20, "browDown_R": 0.20,
             "mouthPress_L": 0.40, "mouthPress_R": 0.40, "jawOpen": 0.06}, "gazeHold": True, "dur": 1.2})
face("128", "말을 방해하는 행동", "needs_extra", "논의를 막으려 말 없이 주의를 흐트러뜨림", "소리·손·자세가 필요해 얼굴 모델 범위 밖")
face("129", "카타르시스 소리 내기", "needs_extra", "“오·우·후” 같은 비언어 소리로 스트레스를 풂", "비언어 소리 — 얼굴 모델로 표현 불가")
face("130", "말의 속도", "needs_extra", "말 속도의 변화로 스트레스·꺼림을 보임", "말하기(음성) 필요")
face("131", "쉴 새 없이 말하기", "needs_extra", "숨 쉴 틈 없이 이어 말하며 긴장·자기중심을 보임", "말하기(음성) 필요")
face("132", "두서없이 말하기", "needs_extra", "충격 뒤 앞뒤 없이 횡설수설함", "말하기(음성) 필요")
face("133", "같은 말 반복하기", "needs_extra", "같은 단어·문장을 이유 없이 반복함", "말하기(음성) 필요")
face("134", "반응 속도", "needs_extra", "반응이 빠르거나 느린 정도로 생각·처리 방식을 보임", "대화 반응 타이밍 — 음성·상호작용 필요")
face("135", "서둘러 말하기", "needs_extra", "사과·칭찬을 서둘러 말해 진심이 느껴지지 않음", "말하기(음성) 필요")
face("136", "공백을 채우는 소리", "needs_extra", "“아·흠” 같은 소리로 말 사이 공백을 메움", "말하기 소리 필요")
face("137", "기침·헛기침", "partial", "어려운 질문 앞에서 기침이나 헛기침을 함",
     "기침 소리 불가 — 입 벌림·눈 감김·턱 충격으로 시각 부분만 근사",
     {"bs": {"jawOpen": 0.45, "mouthFunnel": 0.20, "eyeBlink_L": 0.60, "eyeBlink_R": 0.60,
             "browDown_L": 0.30, "browDown_R": 0.30, "browInnerUp": 0.30, "cheekPuff": 0.15},
      "osc": {"cycles": 2, "depth": 0.8}, "dur": 0.6})
face("138", "초조하게 휘파람 불기", "partial", "혼자 어두운 곳에서 휘파람을 불며 마음을 진정시킴",
     "휘파람 소리 불가 — 입술 오므림·뺨 긴장으로 근사",
     {"bs": {"mouthPucker": 0.85, "mouthFunnel": 0.25, "mouthShrugUpper": 0.20, "cheekSquint_L": 0.15,
             "cheekSquint_R": 0.15, "browInnerUp": 0.20}, "dur": 1.1})
face("139", "쯧쯧 혀 차는 소리", "needs_extra", "혀 차는 소리로 비동의·주의 환기를 표현", "소리 신호 — 얼굴 모델로 표현 불가")
face("140", "소리 내어 웃기", "partial", "입을 벌리고 어깨·턱을 리듬 있게 움직이며 웃음",
     "웃음소리 불가 — 입 벌린 미소·턱 리듬·눈 찡그림으로 근사",
     {"bs": {"mouthSmile_L": 0.80, "mouthSmile_R": 0.80, "cheekSquint_L": 0.70, "cheekSquint_R": 0.70,
             "eyeSquint_L": 0.45, "eyeSquint_R": 0.45, "jawOpen": 0.42, "mouthUpperUp_L": 0.20, "mouthUpperUp_R": 0.20,
             "mouthLowerDown_L": 0.25, "mouthLowerDown_R": 0.25}, "osc": {"cycles": 2.5, "depth": 0.35}, "dur": 1.1})

# ───────────────────────────── 141~166 입술 ─────────────────────────────
face("141", "도톰한 입술", "partial", "편안할 때 입술이 도톰해 보임",
     "입술 부피·혈류 변화 표현 불가 — 입술 이완·살짝 내밈으로 근사",
     {"bs": {"mouthPucker": 0.18, "mouthFunnel": 0.10, "mouthShrugLower": 0.10, "mouthShrugUpper": 0.08,
             "cheekSquint_L": 0.10, "cheekSquint_R": 0.10, "eyeBlink_L": 0.08, "eyeBlink_R": 0.08}, "dur": 1.2})
face("142", "입술로 손 가져가기", "needs_extra", "손가락으로 입술을 가리며 불안·의심을 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("143", "입술 잡아당기기", "needs_extra", "입술을 잡아당기거나 뜯어 두려움·걱정을 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("144", "입술 깨물기", "partial", "입술을 깨물어 스트레스·분노를 자제함",
     "이로 입술을 깨무는 압력은 근사 — 입술 안쪽 감기·압착으로 표현",
     {"bs": {"mouthRollLower": 0.75, "mouthPress_L": 0.60, "mouthPress_R": 0.60, "mouthShrugLower": 0.30,
             "jawOpen": 0.06, "browInnerUp": 0.25}, "dur": 1.0})
face("145", "입술 핥기", "partial", "건조해진 입술을 혀로 핥아 불안을 달램",
     "혀의 입술 핥기 동작 불가 — tongueOut 미량·입술 이완으로 근사",
     {"bs": {"tongueOut": 0.22, "mouthRollLower": 0.20, "mouthShrugUpper": 0.15, "jawOpen": 0.08,
             "browInnerUp": 0.25, "eyeSquint_L": 0.10, "eyeSquint_R": 0.10}, "dur": 0.9})
face("146", "입술 가늘게 만들기", "direct", "입술을 가늘게 눌러 부정적 생각·불안을 드러냄", None,
     {"bs": {"mouthPress_L": 0.60, "mouthPress_R": 0.60, "mouthRollLower": 0.30, "mouthRollUpper": 0.25,
             "mouthShrugLower": 0.20, "browInnerUp": 0.30, "browDown_L": 0.15, "browDown_R": 0.15}, "dur": 1.0})
face("147", "입술 쪽 다물기", "direct", "위아래 입술을 꼭 눌러 가늘게 만들어 근심을 확정적으로 보임", None,
     {"bs": {"mouthPress_L": 0.95, "mouthPress_R": 0.95, "mouthRollLower": 0.40, "mouthRollUpper": 0.40,
             "mouthShrugLower": 0.30, "mouthShrugUpper": 0.20}, "dur": 1.0})
face("148", "입술 살짝 힘주어 다물기", "direct", "윗입술만 살짝 힘주어 다물어 짜증을 보임", None,
     {"bs": {"mouthShrugUpper": 0.55, "mouthPress_L": 0.50, "mouthPress_R": 0.50, "mouthFrown_L": 0.18,
             "mouthFrown_R": 0.18, "browDown_L": 0.15, "browDown_R": 0.15}, "dur": 0.9})
face("149", "꽉 다문 입술 내리기", "direct", "꽉 다문 입술과 입 주변 수축으로 큰 실수를 깨달았음을 보임", None,
     {"bs": {"mouthPress_L": 0.90, "mouthPress_R": 0.90, "mouthFrown_L": 0.65, "mouthFrown_R": 0.65,
             "mouthStretch_L": 0.40, "mouthStretch_R": 0.40, "mouthShrugLower": 0.35, "jawOpen": 0.06,
             "browInnerUp": 0.45, "eyeWide_L": 0.30, "eyeWide_R": 0.30}, "dur": 1.0})
face("150", "입술 꽉 다물고 있기", "direct", "입술을 꽉 다문 채 오래 유지해 위기에 대비함", None,
     {"bs": {"mouthPress_L": 0.95, "mouthPress_R": 0.95, "mouthRollLower": 0.35, "mouthRollUpper": 0.35,
             "mouthShrugLower": 0.25, "browDown_L": 0.20, "browDown_R": 0.20}, "dur": 1.6})
face("151", "입술 안으로 밀어 넣기", "direct", "입술이 보이지 않을 때까지 입 안쪽으로 말아 넣어 극심한 긴장을 보임", None,
     {"bs": {"mouthRollLower": 0.95, "mouthRollUpper": 0.95, "mouthPress_L": 0.55, "mouthPress_R": 0.55,
             "mouthShrugLower": 0.35, "jawOpen": 0.05, "browInnerUp": 0.35}, "dur": 1.1})
face("152", "입술 떨림", "partial", "입가가 떨려 불편·걱정·두려움을 드러냄",
     "고주파 떨림 표현 제한 — 입술 미세 반복 압착으로 근사",
     {"bs": {"mouthPress_L": 0.50, "mouthPress_R": 0.50, "mouthShrugLower": 0.30, "browInnerUp": 0.45,
             "mouthFrown_L": 0.20, "mouthFrown_R": 0.20}, "osc": {"cycles": 6, "depth": 0.7}, "dur": 0.9})
face("153", "입꼬리 내리기", "direct", "입술을 꽉 다물고 입꼬리가 내려가 감정이 좋지 않음을 보임", None,
     {"bs": {"mouthFrown_L": 0.95, "mouthFrown_R": 0.95, "mouthPress_L": 0.35, "mouthPress_R": 0.35,
             "mouthShrugLower": 0.20, "eyeBlink_L": 0.15, "eyeBlink_R": 0.15}, "dur": 1.1})
face("154", "입술 오므리기", "direct", "입술을 앞으로 모아 비동의·대안 검토를 드러냄", None,
     {"bs": {"mouthPucker": 0.90, "mouthFunnel": 0.20, "mouthShrugLower": 0.25, "browDown_L": 0.20,
             "browDown_R": 0.20, "eyeSquint_L": 0.12, "eyeSquint_R": 0.12}, "dur": 0.9})
face("155", "입술 오므리고 옆으로 끌기", "direct", "오므린 입술을 옆으로 강하게 끌어 강한 비동의를 보임", None,
     {"bs": {"mouthPucker": 0.85, "mouthLeft": 0.55, "mouthStretch_L": 0.30, "mouthFrown_L": 0.20,
             "browDown_L": 0.25, "browDown_R": 0.15, "eyeSquint_L": 0.15}, "side": True, "dur": 1.0})
face("156", "슬픈 입", "direct", "입꼬리가 살짝 내려가고 윗눈꺼풀이 처져 슬픔을 보임", None,
     {"bs": {"mouthFrown_L": 0.85, "mouthFrown_R": 0.85, "mouthShrugLower": 0.25, "eyeBlink_L": 0.25, "eyeBlink_R": 0.25,
             "browInnerUp": 0.55, "browOuterUp_L": 0.12, "browOuterUp_R": 0.12}, "dur": 1.2})
face("157", "입 O자로 벌리기", "direct", "놀라거나 괴로울 때 입술을 알파벳 O 모양으로 벌림", None,
     {"bs": {"mouthFunnel": 0.85, "jawOpen": 0.45, "mouthPucker": 0.15, "eyeWide_L": 0.55, "eyeWide_R": 0.55,
             "browInnerUp": 0.35, "browOuterUp_L": 0.25, "browOuterUp_R": 0.25}, "dur": 1.0})
face("158", "입 벌리고 턱 옆으로 밀기", "direct", "입을 벌린 채 턱을 옆으로 밀며 실수를 깨달았음을 보임", None,
     {"bs": {"jawOpen": 0.30, "jawLeft": 0.60, "mouthStretch_L": 0.55, "mouthLowerDown_L": 0.35,
             "mouthSmile_L": 0.15, "browInnerUp": 0.45, "eyeWide_L": 0.25, "eyeWide_R": 0.25,
             "mouthPress_R": 0.15}, "side": True, "dur": 0.8})
face("159", "미소", "direct", "입꼬리를 올려 호의·온화함을 전함", None,
     {"bs": {"mouthSmile_L": 0.70, "mouthSmile_R": 0.70, "cheekSquint_L": 0.22, "cheekSquint_R": 0.22,
             "mouthDimple_L": 0.15, "mouthDimple_R": 0.15}, "dur": 0.9})
face("160", "진짜 미소(뒤센)", "direct", "입꼬리와 눈가 근육이 함께 웃어 진심 어린 기쁨을 보임", None,
     {"bs": {"mouthSmile_L": 0.90, "mouthSmile_R": 0.90, "cheekSquint_L": 0.80, "cheekSquint_R": 0.80,
             "eyeSquint_L": 0.45, "eyeSquint_R": 0.45, "mouthDimple_L": 0.35, "mouthDimple_R": 0.35,
             "browInnerUp": 0.10}, "dur": 1.1})
face("161", "가짜 미소", "direct", "한쪽 입꼬리만 귀 쪽으로 올라가 부자연스러운 미소를 지음", None,
     {"bs": {"mouthSmile_L": 0.85, "mouthSmile_R": 0.25, "mouthDimple_L": 0.30, "cheekSquint_L": 0.12,
             "cheekSquint_R": 0.05, "eyeSquint_L": 0.08, "mouthStretch_L": 0.15}, "side": True, "dur": 1.0})
face("162", "초조한 미소", "direct", "눈썹을 올리고 입술을 긴장시킨 미소로 괜찮은 척함", None,
     {"bs": {"mouthSmile_L": 0.55, "mouthSmile_R": 0.55, "mouthStretch_L": 0.45, "mouthStretch_R": 0.45,
             "cheekSquint_L": 0.25, "cheekSquint_R": 0.25, "browInnerUp": 0.45, "eyeWide_L": 0.25, "eyeWide_R": 0.25,
             "mouthPress_L": 0.15, "mouthPress_R": 0.15}, "dur": 1.0})
face("163", "감정 지표로서의 미소", "direct", "성적·성과에 따라 미소의 정도가 달라짐", None,
     {"bs": {"mouthSmile_L": 0.30, "mouthSmile_R": 0.30, "mouthFrown_L": 0.25, "mouthFrown_R": 0.25,
             "cheekSquint_L": 0.30, "cheekSquint_R": 0.30, "browInnerUp": 0.30, "eyeBlink_L": 0.12, "eyeBlink_R": 0.12},
      "dur": 1.1})
face("164", "입꼬리 끌어당기기", "direct", "다문 한쪽 입꼬리를 옆·위로 끌어 우월감·경멸을 보임", None,
     {"bs": {"mouthSmile_L": 0.55, "mouthDimple_L": 0.45, "mouthStretch_L": 0.40, "mouthPress_L": 0.25,
             "eyeSquint_L": 0.30, "browDown_L": 0.20, "browDown_R": 0.12}, "side": True, "dur": 0.9})
face("165", "윗입술 올리기", "direct", "한쪽 윗입술을 올려 치아를 드러내며 혐오·경멸을 보임", None,
     {"bs": {"mouthUpperUp_L": 0.95, "noseSneer_L": 0.50, "mouthUpperUp_R": 0.25, "noseSneer_R": 0.15,
             "cheekSquint_L": 0.30, "eyeSquint_L": 0.20, "mouthStretch_L": 0.15}, "side": True, "dur": 0.8})
face("166", "혀로 윗입술 문지르기", "partial", "혀로 윗입술을 활발히 문질러 긍정 감정을 나타냄",
     "혀의 상하 이동 불가 — tongueOut 미량·윗입술 올림으로 근사",
     {"bs": {"tongueOut": 0.25, "mouthUpperUp_L": 0.30, "mouthUpperUp_R": 0.30, "jawOpen": 0.10,
             "cheekSquint_L": 0.25, "cheekSquint_R": 0.25, "browInnerUp": 0.15}, "dur": 0.9})

# ───────────────────────────── 167~181 뺨·턱 ─────────────────────────────
face("167", "갑작스러운 얼굴 경련", "partial", "뺨·입가가 갑자기 씰룩거려 긴장·불안을 드러냄",
     "불수의 경련 패턴은 근사 — 뺨·입가 미세 반복 수축",
     {"bs": {"cheekSquint_L": 0.50, "mouthDimple_L": 0.35, "eyeSquint_L": 0.30, "cheekPuff": 0.15},
      "side": True, "osc": {"cycles": 3.5, "depth": 0.85}, "dur": 0.8})
face("168", "뺨 누르기", "needs_extra", "손가락으로 뺨을 눌러 스트레스를 달램", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("169", "뺨·얼굴 문지르기", "needs_extra", "뺨·얼굴을 문질러 스트레스를 풀거나 깊이 생각함", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("170", "뺨 두드리기", "needs_extra", "손가락으로 뺨을 두드려 지루함을 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("171", "뺨에 틀 만들기", "needs_extra", "엄지로 턱을 받치고 검지를 뺨에 대는 고민 자세", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("172", "뺨 볼록 부풀리기", "direct", "숨을 들이지 않고 뺨을 부풀려 의심·신중·고민을 보임", None,
     {"bs": {"cheekPuff": 0.95, "mouthPress_L": 0.25, "mouthPress_R": 0.25, "mouthFunnel": 0.10,
             "browDown_L": 0.35, "browDown_R": 0.35, "eyeSquint_L": 0.20, "eyeSquint_R": 0.20}, "dur": 1.2})
face("173", "뺨 둘레 만지기", "needs_extra", "검지로 뺨을 살짝 문질러 몰래 진정함", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("174", "뺨 긁기", "needs_extra", "네 손가락으로 뺨을 긁어 망설임·우려를 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("175", "입가 꽉 집기", "needs_extra", "손가락으로 입가를 꽉 집어 스트레스를 완화", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("176", "뺨 닦기", "needs_extra", "손을 얼굴에 대고 아래로 끌어내려 극심한 스트레스를 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("177", "턱 긴장시키기", "partial", "귀 근처 턱 근육을 긴장시켜 화·두려움을 보임",
     "교근 융기 표현 불가 — 턱 고정·입술 압착·뺨 긴장으로 근사",
     {"bs": {"mouthPress_L": 0.70, "mouthPress_R": 0.70, "jawForward": 0.15, "cheekSquint_L": 0.30, "cheekSquint_R": 0.30,
             "mouthShrugLower": 0.30, "browDown_L": 0.40, "browDown_R": 0.40, "eyeSquint_L": 0.20, "eyeSquint_R": 0.20},
      "dur": 1.1})
face("178", "턱 위치 바꾸기·움직이기", "direct", "턱을 좌우로 반복해 움직여 긴장을 달램", None,
     {"bs": {"jawLeft": 0.30, "mouthPress_L": 0.15, "mouthPress_R": 0.15, "browInnerUp": 0.25,
             "eyeSquint_L": 0.10, "eyeSquint_R": 0.10}, "jawSway": {"amp": 0.32, "cycles": 2}, "dur": 1.0})
face("179", "턱 벌리기(놀람)", "direct", "턱을 갑자기 떨궈 입을 벌리고 치아를 보이며 크게 놀람", None,
     {"bs": {"jawOpen": 0.65, "mouthShrugUpper": 0.20, "eyeWide_L": 0.70, "eyeWide_R": 0.70, "browInnerUp": 0.50,
             "browOuterUp_L": 0.45, "browOuterUp_R": 0.45, "mouthFunnel": 0.15}, "dur": 0.8})
face("180", "턱 근육 움찔거리기", "partial", "턱 근육이 움찔거리며 초조·분노를 드러냄",
     "근육 융기 표현 불가 — 턱 미세 움찔(좌우 짧은 반복)로 근사",
     {"bs": {"mouthPress_L": 0.40, "mouthPress_R": 0.40, "browDown_L": 0.35, "browDown_R": 0.35,
             "eyeSquint_L": 0.15, "eyeSquint_R": 0.15}, "jawSway": {"amp": 0.16, "cycles": 3}, "dur": 0.8})
face("181", "턱 내밀기", "direct", "화가 나면 턱을 살짝 앞으로 내밀어 분노를 보임", None,
     {"bs": {"jawForward": 0.85, "mouthPress_L": 0.45, "mouthPress_R": 0.45, "browDown_L": 0.55, "browDown_R": 0.55,
             "eyeSquint_L": 0.30, "eyeSquint_R": 0.30, "noseSneer_L": 0.15, "noseSneer_R": 0.15},
      "head": {"yaw": 0, "pitch": -3, "roll": 0}, "dur": 1.0})

# ───────────────────────────── 182~196 아래턱 ─────────────────────────────
face("182", "아래턱 들어 올리기", "direct", "아래턱을 앞으로 들고 고개를 높여 자신감·자부심을 보임", None,
     {"bs": {"jawForward": 0.40, "mouthPress_L": 0.30, "mouthPress_R": 0.30, "browDown_L": 0.12, "browDown_R": 0.12,
             "eyeBlink_L": 0.10, "eyeBlink_R": 0.10}, "head": {"yaw": 0, "pitch": -12, "roll": 0}, "dur": 1.1})
face("183", "아래턱 떨어뜨리기", "direct", "질문·나쁜 소식에 아래턱이 툭 떨어져 자신감 부족·위협을 보임", None,
     {"bs": {"jawOpen": 0.45, "mouthShrugUpper": 0.10, "browInnerUp": 0.50, "browDown_L": 0.15, "browDown_R": 0.15,
             "eyeWide_L": 0.30, "eyeWide_R": 0.30, "mouthFrown_L": 0.15, "mouthFrown_R": 0.15}, "dur": 0.7})
face("184", "아래턱 잡아당기기", "partial", "걱정·불안할 때 아래턱을 목 쪽으로 최대한 당겨 보호 반응을 보임",
     "아래턱 후퇴·목 당김 표현 불가 — 입 다뭄·고개 숙임으로 근사",
     {"bs": {"mouthClose": 0.50, "mouthPress_L": 0.40, "mouthPress_R": 0.40, "mouthShrugLower": 0.40, "jawOpen": 0.04,
             "browInnerUp": 0.65, "browDown_L": 0.30, "browDown_R": 0.30, "eyeSquint_L": 0.15, "eyeSquint_R": 0.15},
      "head": {"yaw": 0, "pitch": 5, "roll": 0}, "dur": 1.1})
face("185", "아래턱 숨기기", "partial", "아래턱을 집어넣고 입을 내밀어 불만·기분 상함을 보임",
     "턱을 집어넣는 후퇴 표현 불가 — 고개 숙임·입 내밈으로 근사",
     {"bs": {"mouthFrown_L": 0.45, "mouthFrown_R": 0.45, "mouthPucker": 0.35, "mouthPress_L": 0.30, "mouthPress_R": 0.30,
             "browDown_L": 0.45, "browDown_R": 0.45, "eyeSquint_L": 0.15, "eyeSquint_R": 0.15},
      "head": {"yaw": 0, "pitch": 6, "roll": 3}, "dur": 1.1})
face("186", "어깨 쳐지고 아래턱 떨구기", "needs_extra", "어깨를 쭉 떨어뜨리고 아래턱을 떨궈 거부를 보임", "어깨·몸 자세가 핵심 — 얼굴 전용 모델 범위 밖")
face("187", "아래턱 만지기", "needs_extra", "손끝으로 아래턱을 만지며 생각·평가함", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("188", "손등으로 아래턱 문지르기", "needs_extra", "손등으로 아래턱을 문질러 의심을 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("189", "아래턱 받치기", "needs_extra", "손바닥에 아래턱을 올려놓아 지루함을 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("190", "아래턱 괴기", "needs_extra", "깍지 낀 손 위에 아래턱을 괴어 깊이 고민함", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("191", "아래턱 움직이기", "needs_extra", "손바닥 위에 턱을 얹고 좌우로 움직여 불만을 보임", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")
face("192", "수염·콧수염 쓰다듬기", "needs_extra", "수염을 쓰다듬으며 스트레스를 완화·이견을 표출", "손·수염이 필요해 표현 불가")
face("193", "움푹 파인 아래턱", "partial", "울기 직전·심리적 혼란 때 아래턱이 움푹 패임",
     "턱근 수축·패임 표현 불가 — 입술 내림·눈썹 안쪽 올림으로 근사",
     {"bs": {"browInnerUp": 0.60, "mouthFrown_L": 0.45, "mouthFrown_R": 0.45, "mouthShrugLower": 0.45,
             "mouthPress_L": 0.30, "mouthPress_R": 0.30, "eyeBlink_L": 0.25, "eyeBlink_R": 0.25, "jawOpen": 0.05},
      "dur": 1.1})
face("194", "아래턱 근육 떨림", "partial", "아래턱 근육이 떨려 두려움·근심·울먹임을 보임",
     "턱근 떨림 표현 제한 — 턱·입술 미세 반복 수축으로 근사",
     {"bs": {"browInnerUp": 0.55, "mouthPress_L": 0.35, "mouthPress_R": 0.35, "mouthFrown_L": 0.25, "mouthFrown_R": 0.25,
             "mouthShrugLower": 0.50, "eyeBlink_L": 0.20, "eyeBlink_R": 0.20}, "jawSway": {"amp": 0.07, "cycles": 6}, "dur": 0.9})
face("195", "아래턱을 어깨까지 내리기", "partial", "아래턱을 한쪽 어깨에 기대듯 내려 어려움·수치를 보임",
     "어깨가 없어 근사 — 고개를 옆어깨 쪽으로 크게 기울이고 숙임",
     {"bs": {"browInnerUp": 0.40, "browDown_L": 0.25, "browDown_R": 0.25, "mouthPress_L": 0.30, "mouthPress_R": 0.30,
             "eyeBlink_L": 0.20, "eyeBlink_R": 0.20, "mouthFrown_L": 0.20, "mouthFrown_R": 0.20}, "side": True,
      "head": {"yaw": 4, "pitch": 8, "roll": 18}, "dur": 1.3})
face("196", "아래턱으로 가리키기", "direct", "목을 내밀고 아래턱으로 방향을 가리킴", None,
     {"bs": {"jawForward": 0.65, "browOuterUp_L": 0.40, "browOuterUp_R": 0.40, "browInnerUp": 0.15,
             "mouthPress_L": 0.20, "mouthPress_R": 0.20}, "side": True,
      "head": {"yaw": 16, "pitch": -4, "roll": 0}, "dur": 0.9})

# ───────────────────────────── 197~205 얼굴 ─────────────────────────────
face("197", "얼굴 피하기", "direct", "고개를 돌려 상대와 얼굴을 마주하지 않으려 함", None,
     {"bs": {"browInnerUp": 0.25, "eyeSquint_L": 0.25, "eyeSquint_R": 0.25, "mouthPress_L": 0.25, "mouthPress_R": 0.25,
             "mouthFrown_L": 0.15, "mouthFrown_R": 0.15}, "side": True,
      "gaze": {"yaw": -10, "pitch": 6}, "head": {"yaw": 28, "pitch": 4, "roll": 0}, "dur": 1.2})
face("198", "얼굴 막기", "needs_extra", "팔꿈치를 대고 손으로 얼굴을 가린 채 훔쳐보거나 손을 향해 답함", "팔·손이 필요해 표현 불가")
face("199", "얼굴 가리기", "needs_extra", "수치·두려움·근심이 심할 때 손이나 물건으로 얼굴을 가림", "손·소품이 필요해 표현 불가")
face("200", "얼굴의 감정 배대칭", "direct", "얼굴 좌우가 서로 다른 감정(미소와 경멸)을 동시에 드러냄", None,
     {"bs": {"mouthSmile_L": 0.60, "mouthDimple_L": 0.25, "cheekSquint_L": 0.20, "mouthFrown_R": 0.55,
             "browDown_R": 0.40, "eyeSquint_R": 0.25, "browInnerUp": 0.15, "noseSneer_R": 0.15}, "dur": 1.2})
face("201", "얼굴 불일치", "direct", "말은 정중하지만 얼굴에는 긴장·반감·불편이 새어 나옴", None,
     {"bs": {"mouthSmile_L": 0.55, "mouthSmile_R": 0.55, "cheekSquint_L": 0.20, "cheekSquint_R": 0.20,
             "browDown_L": 0.45, "browDown_R": 0.45, "browInnerUp": 0.25, "eyeSquint_L": 0.20, "eyeSquint_R": 0.20,
             "mouthPress_L": 0.15, "mouthPress_R": 0.15}, "dur": 1.1})
face("202", "군중 사이 특이한 얼굴", "direct", "모두가 웃는 상황에서 화가 나거나 굳어 있는 얼굴", None,
     {"bs": {"browDown_L": 0.55, "browDown_R": 0.55, "browInnerUp": 0.20, "eyeSquint_L": 0.25, "eyeSquint_R": 0.25,
             "mouthPress_L": 0.45, "mouthPress_R": 0.45, "jawForward": 0.20, "noseSneer_L": 0.10, "noseSneer_R": 0.10},
      "dur": 1.3})
face("203", "혼돈 속의 평온", "partial", "상황과 어울리지 않게 지나치게 차분하고 평온한 표정",
     "상황과의 대비(맥락)가 핵심 — 평온한 표정 자체는 미세 미소·이완으로 재현",
     {"bs": {"mouthSmile_L": 0.20, "mouthSmile_R": 0.20, "cheekSquint_L": 0.12, "cheekSquint_R": 0.12,
             "eyeBlink_L": 0.08, "eyeBlink_R": 0.08, "browInnerUp": 0.05}, "dur": 1.5})
face("204", "속이는 기쁨(어울리지 않는 웃음)", "direct", "속임수가 통했다고 느낄 때 우쭐하며 짓는 희미한 웃음", None,
     {"bs": {"mouthSmile_L": 0.60, "mouthSmile_R": 0.55, "cheekSquint_L": 0.25, "cheekSquint_R": 0.20,
             "browOuterUp_L": 0.30, "browOuterUp_R": 0.30, "eyeSquint_L": 0.25, "eyeSquint_R": 0.25,
             "eyeBlink_L": 0.10, "eyeBlink_R": 0.10, "mouthDimple_L": 0.15, "mouthDimple_R": 0.15},
      "head": {"yaw": 3, "pitch": 0, "roll": 4}, "dur": 1.3})
face("205", "얼굴 만지기", "needs_extra", "얼굴을 만져 마음을 끌거나 스스로를 진정시킴", "손이 필요한 행동 — 얼굴 전용 모델 범위 밖")

# ───────────────────────────── 206~407 전신 영역 (needs_body) ─────────────────────────────
BODY = """
206|목 만지기|목을 만지는 것은 불안·걱정의 명확한 표현
207|흉골상절흔 가리기|목 아래 파인 곳을 만지거나 가려 위협·불안을 보임
208|넥타이 매듭 만지기|넥타이 매듭을 만지며 목을 가리고 불안을 달램
209|목걸이 만지기|목걸이를 만지며 취약한 목 앞을 보호
210|셔츠 깃 만지기|셔츠 깃으로 목을 가리고 바람을 통하게 함
211|목 문지르기|목 옆·뒤를 문질러 스트레스를 낮춤
212|미주신경 문지르기|목 옆 맥박 부위를 문질러 심박을 낮추려 함
213|피부 잡아당기기|아래턱 밑 목살을 세게 잡아당기며 긴장을 달램
214|목 통풍시키기|깃·목 부위를 열어 달아오름을 식힘
215|목 앞에서 주먹 잡기|목 앞에 주먹을 대어 취약 부위를 가림
216|목 정맥 꿈틀거림|목 정맥이 꿈틀거리며 스트레스·분노를 드러냄
217|강하게 삼키기|목젖이 크게 움직이는 삼키기로 고통·불안을 보임
218|목 스트레칭|목을 스트레칭해 답하기 어려운 질문의 긴장을 풂
219|목·얼굴 빨개짐|목과 얼굴이 붉어지며 당황·불안을 드러냄
220|목젖 튀기|목젖이 갑자기 위로 튀며 위협·불안을 보임
221|목 노출하기|머리를 기울여 목을 드러내 호감·편안함을 보임
222|경직된 목|목이 뻣뻣해지며 경계·비동의를 드러냄
223|한쪽 어깨 올리기|한쪽 어깨를 올리며 불확실·의심을 보임
224|관심을 보여 주는 어깨|한쪽 어깨를 올리고 머리를 기울여 관심을 표현
225|양쪽 어깨 높이 유지|양어깨를 올린 채 숨으려는 거북이 효과
226|빠르게 어깨 으쓱|어깨를 빠르게 으쓱하며 모른다고 답함
227|더 깊이 앉기|의자에 깊이 가라앉아 숨으려 함
228|어깨·쇄골 문지르기|반대쪽 어깨·쇄골을 문지르며 긴장을 달램
229|어깨 활짝 펴기|어깨를 넓게 펴 권위·자신감을 보임
230|손바닥 위로·어깨 올리기|손바닥을 들고 어깨를 올리며 간청
231|절하기|상반신을 숙여 존경·복종을 보임
232|포옹하기|포옹으로 친밀함·협력을 드러냄
233|활발한 몸짓|큰 몸짓으로 감정을 드러내고 주의를 끔
234|말하면서 몸짓하기|말을 강조하고 기억을 돕기 위해 몸짓
235|양팔 몸에 대고 손목 꺾기|손목을 꺾어 큰 기쁨을 자제
236|큰 기쁨 드러내기|두 팔을 들어 올리며 환희를 드러냄
237|뒷짐 지기|뒷짐으로 공간을 요구하고 무관심을 보임
238|경직된 팔|팔이 뻣뻣해지며 부정적 사건을 암시
239|겨드랑이 노출하기|팔 안쪽을 드러내 편안함·관심을 보임
240|팔짱 끼기(자신 포옹)|자신을 안으며 스트레스를 달램
241|팔짱 끼기(보호)|취약한 복부를 가리려 팔짱을 낌
242|팔짱 끼기(자기 제지)|감정을 억제하려 팔짱을 낌
243|팔짱 끼기(반감)|싫은 사람과 거리를 두려 팔짱을 낌
244|팔짱 끼기(문지르기)|반대쪽 팔을 문지르며 걱정을 드러냄
245|팔짱 끼기(팔목 잡기)|불리한 정보를 접하면 반대 손목을 잡음
246|팔 벌리기|팔을 벌리고 앉아 영역·자신감을 표시
247|팔꿈치 바깥으로 벌리기|팔꿈치를 넓게 펼쳐 자신감을 광고
248|팔꿈치 좁히기|팔꿈치가 좁아지며 불안·위협을 보임
249|팔꿈치 구부리기|팔꿈치를 굽혀 펼치며 말을 강조
250|상대방 팔짱 끼기|가까운 사이일 때 다른 사람이 팔짱을 낌
251|손목 노출|손목 안쪽을 드러내 편안함·호감을 보임
252|소름|추위·공포에 팔·다리에 닭살이 돋음
253|곤두선 털|목 뒤 털이 곤두서며 위험을 감지
254|과도한 땀|갑자기 흐르는 땀으로 숨기는 것을 암시
255|자해|베거나 긋는 자해 흔적으로 도움이 필요함을 보임
256|베는 자국|팔 안쪽 주사 자국이 중독을 드러냄
257|손의 상태|손의 굳은살·상처·떨림으로 직업·건강을 읽음
258|손 다듬기|잘 관리된 손이 자기 돌봄·건강을 보여 줌
259|접촉 빈도|자주 만질수록 관심이 크다는 신호
260|접촉 방법|접촉의 방식과 부위로 애정·배려를 전달
261|접촉과 사회적 지위|지위가 높은 사람이 더 자주 만짐
262|정치인의 악수|악수·포옹으로 결속과 친밀을 과시
263|손을 골반 위·엄지 뒤|엄지를 뒤로 한 손 허리 자세로 우월감을 보임
264|손을 골반 위·엄지 앞|엄지를 앞으로 한 손 허리 자세로 호기심을 보임
265|영역을 주장하는 손의 표현|책상에 손을 넓게 펴 공간을 차지
266|테이블에서 팔 떨어뜨리기|팔을 갑자기 떨어뜨려 비동의·위협을 보임
267|물건 만지기|물건을 만지며 마음을 진정시킴
268|물건 배치|물건 배치로 영역 확인·거리 두기를 표현
269|손으로 첨탑 만들기|손가락 첨탑으로 확신·자신감을 보임
270|수정된 첨탑 모양|검지를 맞대고 깍지 낀 자세로 확신을 보임
271|준비된 손 자세|허리선에서 손을 마주 보게 들어 주의를 끔
272|손바닥 위를 향한 자세|손바닥을 위로 향해 겸손·협력을 보임
273|손바닥 아래를 향한 자세|손바닥을 아래로 향해 확신을 보임
274|손바닥 아래·손가락 펼치기|손바닥을 아래로 펴며 단언해 진실성을 보임
275|손의 사용 제한|손짓이 줄어드는 것을 거짓말 단서로 보기도 함
276|손깍지 끼기|손을 단단히 깍지 껴 불안의 크기를 드러냄
277|손가락 잡기|자기 손가락을 잡아 스트레스를 안정시킴
278|불안정한 손|손이 떨리거나 물건을 놓쳐 스트레스를 드러냄
279|닻을 내린 손|손을 상대에게 고정해 영역을 표시
280|얼굴 향해 손 내밀기|손바닥을 면전에 내밀어 중단·거부를 뜻함
281|답하며 자기 만지기|답하면서 자기 몸을 만지면 자신감 부족
282|엄지 세우고 깍지 끼기|엄지를 세운 깍지로 자신감을 보임
283|엄지 내리고 깍지 끼기|엄지를 내린 깍지로 낮은 자신감을 보임
284|엄지 문지르기|깍지 낀 엄지를 문질러 진정
285|엄지 빙글빙글 돌리기|엄지를 돌리며 시간을 보내고 긴장을 누름
286|손가락 가까이 붙이기|손가락 간격을 좁혀 걱정·궁지를 드러냄
287|엄지 멀리 떨어뜨리기|엄지와 검지 간격이 확신의 눈금
288|엄지 움츠리기|엄지를 움츠려 위협·불안을 보임
289|엄지 내보이기|옷깃·벨트를 잡아 엄지를 드러내 확신을 보임
290|엄지 세워 오케이 신호|엄지를 세워 긍정·오케이를 보냄
291|대리 접촉|원하는 접촉을 물건·자기 팔로 대신함
292|상호 접촉|상대의 접촉에 응답해 사회적 조화를 보임
293|가구에 의지하기|의자·책상 모서리를 잡고 불안을 달램
294|달라붙는 행동|옷·물건을 움켜잡아 안정을 얻음
295|손으로 강조하기|손짓으로 메시지를 강조하고 신뢰를 보임
296|중지 들어 보여주기|몸짓 속에 무의식적으로 중지를 드러냄
297|손가락질하기|손가락으로 가리키는 것은 대부분 문화에서 무례
298|손가락으로 찌르기|손가락으로 찌르며 적대감을 드러냄
299|손가락을 지휘봉처럼|손가락으로 박자를 타며 말을 강조
300|양손으로 밀어내기|양 손바닥으로 밀어내는 듯한 거부 몸짓
301|손톱 깨물기|손톱을 깨물어 긴장·불안을 달램
302|손가락으로 두드리기|손가락으로 두드리며 시간을 보내고 초조를 누름
303|주머니에 손 넣기|주머니에 손을 넣어 편안함을 느낌
304|주먹 문지르기|주먹을 문지르며 큰 스트레스를 달램
305|주먹 쥐기|주먹을 쥐어 억압된 에너지·대기 상태를 보임
306|손바닥 문지르기|손바닥을 문지르며 진정을 시도
307|손가락 교차 문지르기|손가락을 교차해 문지르며 극심한 스트레스를 보임
308|깍지 끼고 손바닥 위·아래|손바닥을 위·아래로 향한 극단적 깍지로 진정
309|손가락 관절 소리|손가락 관절 소리로 긴장·따분함을 달램
310|깍지에서 관절 소리|깍지 낀 손을 펴 관절 소리를 내며 이중으로 진정
311|다리 측면 두드리기|다리를 톡톡 두드리며 조급함을 가라앉힘
312|모양내기|옷·머리를 정돈해 호감을 얻으려 함
313|모양내기(무시)|말하는 중에 보푸라기를 떼는 무례한 행동
314|팔꿈치 벌리고 손을 다리에|팔꿈치를 벌린 자세로 자신감·영역을 표시
315|손톱 튕기기|손톱을 튕기는 소리로 초조를 달램
316|악수하기|악수의 세기·시간·눈맞춤이 첫인상을 만듦
317|소중히 다루어지는 악수|아래팔을 받친 손으로 존경을 표현
318|나마스테|합장과 목례·미소로 인사
319|손잡기|손잡기의 빈도와 방식이 친밀도를 보여 줌
320|오케이 신호(정확성)|검지와 엄지로 원을 만들어 정확성을 강조
321|정치인의 엄지|엄지를 동그랗게 만 채 팔을 뻗어 확신을 강조
322|반지 만지기|반지를 돌리며 신경을 안정·시간 보내기
323|거리 두기|싫은 물건·사람을 무의식적으로 멀리 밀어 둠
324|손바닥으로 만지기 꺼리기|손바닥 접촉을 피하면 관계의 거리·문제를 암시
325|이상한 팔·손 움직임|주변과 어울리지 않는 팔·손 움직임은 도움이 필요한 신호
326|가슴 들썩 빠른 호흡|가슴이 들썩이는 빠른 호흡으로 스트레스·두려움을 보임
327|얕고 빠른 호흡|얕고 빠른 호흡이 두려움·공황을 암시
328|가슴 누르기|가슴을 눌러 스트레스를 풀려 함
329|쇄골 문지르기|반대쪽 쇄골을 문지르며 안정을 얻음
330|가슴 반복 긁기|갈고리 손으로 가슴을 긁으면 불안·공황 신호
331|가슴에 손바닥 얹기|가슴에 손을 얹어 진심을 전하려 함(중립적)
332|옷 잡아당겨 통풍하기|깃을 잡아당겨 목을 식히며 스트레스를 보임
333|지퍼 만지기|지퍼를 만지며 초조·긴장을 달램
334|몸 멀리 기울이기|불쾌한 상대에게서 몸을 기울여 멀어짐
335|뒤로 기대앉기|뒤로 기대어 거리를 두고 심사숙고
336|앞으로 기대앉기|앞으로 기대어 타협·진전 의사를 보임
337|돌아서기(복부 부정)|복부를 돌려 상대·말에 대한 거부를 보임
338|복부를 상대 쪽으로|복부를 향하며 관심·편안함을 보임
339|복부 가리기|물건으로 배를 가려 불편·취약함을 보임
340|자세 모방하기|상대 자세를 따라 하며 동의·친밀을 보임
341|앉아서 움직이지 않기|뻣뻣하게 얼어붙은 정지 반응
342|사출좌석 효과|의자 팔걸이를 꽉 잡는 극심한 위협 반응
343|의자 멀리 이동시키기|의자를 뒤로 옮겨 거리를 두는 회피
344|몸 구부정하게 만들기|구부정한 자세로 무관심·휴식을 표현
345|몸 구부리기|허리를 숙이고 배를 감싸 충격·혼란을 보임
346|태아 자세|무릎 세우고 웅크려 극심한 스트레스를 버팀
347|추위 느끼기|스트레스로 혈액이 몰려 추위를 느낌
348|옷 입기|옷차림이 신분·직업·성향의 메시지를 전함
349|임신 중 배 가리기|불안하면 손이 배로 내려가 태아를 가림
350|배 문지르기|배를 문지르는 것은 진정·자기 위안
351|골반·엉덩이 움직이기|골반 움직임으로 매력·관심을 표현
352|골반 문지르기|골반을 문지르며 편안함·긴장을 표현
353|골반-몸통 흔들기|골반과 몸통을 흔들어 리듬·긴장을 표현
354|골반 흔들기|골반을 흔들며 걷거나 춤추듯 관심을 끔
355|골반 밖으로 빼기|골반을 옆으로 빼고 서서 지배·편안을 보임
356|생식기 만지기|생식기를 만지는 것은 성적 관심·습관 신호
357|가랑이 움켜잡기|가랑이를 움켜잡아 위협·보호 반응을 보임
358|생식기 틀 만들기|손으로 생식기 앞을 가려 보호
359|생식기 가리기|물건·손으로 생식기를 가림
360|무릎 벌리고 앉기|무릎을 벌린 앉은 자세로 편안함·지배를 보임
361|공간적 거리 두기|사람과의 거리로 친밀·불편을 조절
362|영역권을 주장하는 자세|넓게 앉아 공간을 차지하며 영역을 주장
363|영역권 도전|타인의 영역에 다가가 도전
364|옆으로 비스듬히 서기|옆으로 비스듬히 서서 편안·관심을 표현
365|걷는 자세|걸음걸이로 자신감·상태를 드러냄
366|걸음걸이 속도 정하기|걸음 속도가 급함·느긋함을 보여 줌
367|앉는 자세|앉는 방식으로 지위·편안함을 드러냄
368|다리 붙이고 앉기|다리를 붙이고 앉아 격식·긴장을 보임
369|다리 벌리고 앉기|다리를 벌리고 앉아 편안·지배를 보임
370|발목 겹치기|발목을 겹쳐 앉아 긴장·자제를 보임
371|의자 다리에 발목 걸기|의자 다리에 발목을 걸어 편안·영역을 보임
372|무릎 움켜잡고 뒤로 기대기|무릎을 잡고 뒤로 기대어 방어·불편을 보임
373|무릎 움켜잡고 앞으로 숙이기|무릎을 잡고 앞으로 숙여 긴장·불안을 보임
374|앉아서 다리 꼬아 장벽|다리를 꼬아 장벽을 만들어 반감·거리 두기를 보임
375|다리 걸치기|다리를 걸쳐 앉아 지배·편안을 보임
376|다리 문지르기|다리를 문지르며 긴장을 달램
377|무릎 문지르기|무릎을 문질러 긴장·불편을 달램
378|발목 긁기|발목을 긁으며 불안을 달램
379|무릎 굽히기|무릎을 굽히고 웅크려 불안·회피를 보임
380|발 끌기|발을 끌며 걷는 것은 의욕 저하·불안을 암시
381|발목 떨기|발목을 떨며 초조·긴장을 드러냄
382|무릎 올리고 껴안기|무릎을 올리고 껴안아 스트레스를 버팀
383|서서 다리 교차하기|서서 다리를 교차해 편안함을 보임
384|앉아서 다리 차기|앉아서 다리를 차며 반발·조바심을 보임
385|뛰기(기쁨)|뛰어오르며 기쁨을 드러냄
386|발과 다리로 거부하기|발·다리로 밀어내며 거부를 표현
387|중심 잃기|몸의 중심을 잃고 휘청이며 불안정을 보임
388|얼어붙은 발|발이 얼어붙듯 멈춰 두려움·정지를 보임
389|발 뒤로 물리기|발을 뒤로 물리며 상대에게서 멀어지려 함
390|상대의 다리 건드리기|발·다리로 상대를 건드리며 관심을 표현
391|발 앞뒤로 왔다 갔다 하기|발을 앞뒤로 움직이며 떠날 준비·조바심을 보임
392|한쪽 발 바깥쪽으로 돌리기|한쪽 발을 바깥으로 돌려 다른 곳으로 향하려 함
393|양발 바깥쪽으로 돌리기|양발을 바깥으로 돌려 떠나고 싶음을 보임
394|발가락 안쪽으로 향하기|안짱다리 자세로 위축·조심스러움을 보임
395|발가락 위로 향하기|발가락을 위로 향해 들뜸·기대를 보임
396|발바닥 노출하기|발바닥을 드러내 편안함·친밀을 보임
397|발 들썩이기|발을 들썩이며 초조·기대를 드러냄
398|발 톡톡 두드리기|발을 톡톡 두드리며 조바심을 달램
399|발가락 꼼지락거리기|발가락을 꼼지락거리며 긴장·기쁨을 숨기려 함
400|안절부절못하는 발|가만두지 못하는 발이 조급함·불안을 보임
401|초조하게 서성거리기|서성거리며 초조·조바심을 드러냄
402|배꼽을 드러내는 다리|다리를 벌려 배를 드러내 편안·신뢰를 보임
403|성질부리는 다리|다리를 거칠게 움직여 성질·반항을 표현
404|발 구르기|발을 구르며 분노·조바심을 표현
405|양말 잡아당기기|양말을 잡아당기며 긴장을 달램
406|신발 대롱거리기|신발을 대롱거리며 편안·무관심을 보임
407|발과 다리 안절부절못하기|발과 다리가 함께 안절부절못하며 불안을 드러냄
""".strip()

for line in BODY.splitlines():
    n, title, summary = line.split("|")
    body(n, title, summary)

# ───────────────────────────── full-body (Xbot skeleton) recipes ─────────────────────────────
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body_recipes as BR

BR.check_all()

BONES = {
    "Hips", "Spine", "Spine1", "Spine2", "Neck", "Head",
    "LeftShoulder", "RightShoulder", "LeftArm", "RightArm", "LeftForeArm", "RightForeArm",
    "LeftHand", "RightHand", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg",
    "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase",
}
CAMS = {"upper", "neck", "hands_close", "hands", "head_touch", "full", "lower", "feet"}

def _swap_lr(n):
    if n.endswith("L"):
        return n[:-1] + "R"
    if n.endswith("R"):
        return n[:-1] + "L"
    return n

ANCHORS = set(BR.TOUCH.keys())
for a in list(ANCHORS):
    ANCHORS.add(_swap_lr(a))
ANCHORS |= {"crossL", "crossR", "behindHeadL"}

def validate_body_recipe(num, r):
    assert isinstance(r, dict), num
    assert r.get("cam") in CAMS, (num, r.get("cam"))
    assert 0.4 <= r["dur"] <= 4.0 and 0.05 <= r["atk"] <= 0.48 and 0.05 <= r["dec"] <= 0.48, num
    for k in r.get("b", {}):
        assert k in BONES, (num, k)
    for k in ("hL", "hR"):
        if k in r:
            h = r[k]
            assert h["a"] in ANCHORS, (num, k, h["a"])
            assert 0.0 <= h["curl"] <= 1.0, (num, k)
            assert "off" not in h or (len(h["off"]) == 3 and max(abs(v) for v in h["off"]) <= 0.5), (num, k)
    for o in r.get("o", []):
        k = o["k"]
        assert k in BONES or k in ("hips", "hL", "hR"), (num, k)
        assert o["n"] >= 1 and o["amp"] != 0 and o["w"] in ("sin", "abs", "cos"), (num, o)
    if "hips" in r:
        assert max(abs(v) for v in r["hips"]) <= 0.5, num

for it in items:
    num = it["num"]
    if num in BR.UPGRADES:
        up = BR.UPGRADES[num]
        it["status"] = up["status"]
        it["model"] = "body"
        if up.get("note"):
            it["note"] = up["note"]
        elif "note" in it:
            del it["note"]
        it["recipe"] = up["recipe"]
        validate_body_recipe(num, it["recipe"])
    elif int(num) > 205:
        sp = BR.BODY_SPEC[num]
        if sp["recipe"] is None:
            it["status"] = "needs_extra"
            it.pop("recipe", None)
            it.pop("model", None)
            it["note"] = sp["note"]
        else:
            it["status"] = sp["status"]
            it["model"] = "body"
            if sp.get("note"):
                it["note"] = sp["note"]
            else:
                it.pop("note", None)
            it["recipe"] = sp["recipe"]
            validate_body_recipe(num, it["recipe"])
    else:
        # 001~205 direct/partial keep their face recipes exactly as they were
        assert it["status"] in ("direct", "partial", "needs_extra"), (num, it["status"])
        if it["status"] in ("direct", "partial"):
            r = it["recipe"]
            assert r and (r.get("bs") or r.get("blinks") or r.get("gaze") or r.get("head")), num
            assert r.get("dur", 0) > 0.05, num
            it["model"] = "face"
            assert "note" not in it or it["status"] == "partial"
        else:
            assert it.get("note"), num

# ───────────────────────────── validate ─────────────────────────────
items.sort(key=lambda x: x["num"])
assert len(items) == 407, len(items)
seen = set()
body_recipe_sigs = set()
for i, it in enumerate(items):
    expect = f"{i+1:03d}"
    assert it["num"] == expect, (it["num"], expect)
    assert it["num"] not in seen
    seen.add(it["num"])
    if it["status"] in ("body_direct", "body_partial"):
        assert it.get("model") == "body" and it.get("recipe"), it["num"]
        sig = json.dumps(it["recipe"], sort_keys=True, ensure_ascii=False)
        assert sig not in body_recipe_sigs, ("duplicate body recipe", it["num"])
        body_recipe_sigs.add(sig)
        if it["status"] == "body_partial":
            assert it.get("note"), it["num"]
    elif it["status"] in ("direct", "partial"):
        assert it.get("model") == "face" and int(it["num"]) <= 205, it["num"]
    else:
        assert it["status"] == "needs_extra" and it.get("note"), it["num"]

from collections import Counter
counts = Counter(it["status"] for it in items)
part_counts = Counter(it["part"] for it in items)
total = len(items)
counts_out = {
    "face_direct": counts.get("direct", 0),
    "face_partial": counts.get("partial", 0),
    "body_direct": counts.get("body_direct", 0),
    "body_partial": counts.get("body_partial", 0),
    "needs_extra": counts.get("needs_extra", 0),
    "total": total,
}
assert sum(v for k, v in counts_out.items() if k != "total") == total

# ───────────────────────────── v2.0: hybrid clips · observation tips · confusable neighbour ─────────────────────────────
# 실사 클립(직접 생성한 다크 스튜디오 클로즈업, assets/clips/{num}.mp4) — 3D로 구별이 어려운 피부·목 신호 8개
CLIPS = ("079", "168", "187", "206", "209", "211", "212", "213")

# 추가 요소 필요(needs_extra) 46개: 왜 3D로 안 되는지(note) 옆에, 실제 사람에게서 어떻게 볼지 자체 작성한 1줄 관찰 팁
TIPS = {
    "001": "관찰 팁: 모자·배지·안전모로 직업·소속을 먼저 읽고, 착용이 단정한지 흐트러졌는지 함께 본다.",
    "002": "관찰 팁: 윤기·숱·손질 상태로 건강과 자기관리를 가늠하고, 최근에 다듬었는지 본다.",
    "018": "관찰 팁: 모자를 들거나 챙을 만지면 답답함·열의 신호 — 직후 한숨이나 시선 이탈을 함께 본다.",
    "021": "관찰 팁: 이마가 거의 안 움직이는데 눈·입은 움직이면 주름 대신 눈꼬리와 입가로 감정을 읽는다.",
    "022": "관찰 팁: 이마 가로주름의 깊이와 고정 여부로 잦은 표정·야외 활동을 짐작한다.",
    "029": "관찰 팁: 챙을 눌러 시선을 가리면 회피·부끄러움으로 보고 대화 거리를 존중한다.",
    "078": "관찰 팁: 진한 눈 화장은 눈을 커 보이게 하려는 의도일 수 있으니 화장이 아닌 시선·눈썹으로 읽는다.",
    "083": "관찰 팁: 귀걸이의 종류·개수로 소속·취향을 읽되, 맥락(스포츠·노동)에선 피어싱을 개인 선택으로 본다.",
    "084": "관찰 팁: 귓불 변형·흉터는 과거 부상의 단서로만 참고하고 의미를 단정하지 않는다.",
    "096": "관찰 팁: 코를 찡그리며 빠르게 들이마시면 불편·불쾌 — 코 주위 긴장과 직후 표정을 같이 본다.",
    "097": "관찰 팁: '하' 하고 짧게 내뱉으면 짜증·체념 — 어깨가 함께 떨어지는지 본다.",
    "099": "관찰 팁: 들이마시며 고개를 살짝 끄덕이면 동의·이해 — 입꼬리보다 들숨의 타이밍을 본다.",
    "103": "관찰 팁: 말할 때 입가에 침이 고이면 긴장·입 마름을 의심하고 삼키는 빈도를 함께 본다.",
    "105": "관찰 팁: 규칙 없이 반복되는 헛기침·소리는 틱일 수 있으니 한 번의 소리로 단정하지 않는다.",
    "109": "관찰 팁: 담배를 꺼내는 빈도와 손 위치로 긴장을 짐작하되, 건강·중독을 단정하지 않는다.",
    "110": "관찰 팁: 스트레스 상황에서 식사 속도와 양이 갑자기 늘는지 본다.",
    "121": "관찰 팁: 같은 말이라도 톤이 낮고 단단하면 확신, 흔들리면 불안으로 읽는다.",
    "122": "관찰 팁: 긴장하면 음조가 높아지거나 갈라진다 — 말끝의 떨림을 본다.",
    "123": "관찰 팁: 평서문 끝이 올라가면 확신 부족·동의를 구하는 태도로 본다.",
    "124": "관찰 팁: 음절 반복이 갑자기 늘면 불안·압박의 신호일 수 있으니 기다려 준다.",
    "129": "관찰 팁: '으—' 같은 긴 소리는 긴장 방출 — 직후 어깨·턱이 이완되는지 본다.",
    "130": "관찰 팁: 평소보다 말이 빨라지거나 느려지면 꺼림·긴장의 신호일 수 있다.",
    "131": "관찰 팁: 상대가 끼어들 틈 없이 이어 말하면 긴장·자기중심 — 호흡 간격을 본다.",
    "132": "관찰 팁: 갑작스러운 횡설수설은 충격·압박 직후의 반응으로 본다.",
    "133": "관찰 팁: 같은 문장을 이유 없이 되풀이하면 확신을 얻으려는 시도로 본다.",
    "134": "관찰 팁: 반응이 유난히 빠르거나 느리면 사전 준비 여부·처리 부하를 함께 생각한다.",
    "135": "관찰 팁: 사과·칭찬이 유난히 빨리 지나가면 형식적으로 들릴 수 있음을 본다.",
    "136": "관찰 팁: '아·음'이 늘면 생각을 정리 중이거나 불안 — 공백을 기다려 준다.",
    "139": "관찰 팁: 혀 차는 소리는 비동의·주의 환기 — 시선 방향을 함께 본다.",
    "216": "관찰 팁: 목 옆 굵은 정맥이 도드라지면 분노·강한 스트레스 — 턱 근육과 호흡을 함께 본다.",
    "217": "관찰 팁: 말하기 직전 큰 삼킴이 보이면 긴장·불안 — 목젖이 크게 오르내린다.",
    "219": "관찰 팁: 목부터 붉어지면 당황·불안 — 귀·목 순서로 번져 오르는지 본다.",
    "220": "관찰 팁: 목젖이 갑자기 위로 튀면 위협·불안 — 턱을 들어 목을 드러내는 자세와 같이 본다.",
    "250": "관찰 팁: 가까운 사람이 내 팔에 팔짱을 끼는 것은 친밀·신뢰 — 팔에 힘이 들어갔는지 본다.",
    "252": "관찰 팁: 팔뚝에 소름이 돋으면 추위·공포·강한 감정 — 팔을 문지르는 동작과 함께 본다.",
    "253": "관찰 팁: 목덜미 털이 서면 위험 감지 — 목을 움츠리는 자세를 함께 본다.",
    "254": "관찰 팁: 추위에도 이마·손에 땀이 나면 숨기는 긴장 신호일 수 있다.",
    "255": "관찰 팁: 팔에 상처가 보이면 판단 없이 안전을 먼저 생각하고 신뢰할 어른·전문가에게 알린다.",
    "256": "관찰 팁: 팔 안쪽 주사 자국은 위험의 신호 — 혼자 판단하지 말고 전문가에게 연결한다.",
    "257": "관찰 팁: 굳은살 위치로 직업·습관을 읽고, 떨림이 있으면 긴장·피로를 함께 본다.",
    "258": "관찰 팁: 손톱·피부 관리 상태로 자기 돌봄을 읽고, 손을 자주 감추는지도 본다.",
    "259": "관찰 팁: 상대를 자주 만질수록 관심이 크다 — 횟수와 맥락을 함께 센다.",
    "260": "관찰 팁: 어깨·팔·손 중 어디를, 얼마나 오래 만지는지로 애정·배려를 읽는다.",
    "261": "관찰 팁: 지위가 높은 쪽이 먼저·자주 만지는 경향 — 누가 먼저 손을 뻗는지 본다.",
    "292": "관찰 팁: 만짐에 기대어 응답하면 친화·조화 — 피하지 않고 받는지 본다.",
    "348": "관찰 팁: 옷차림의 격식·정돈 상태로 신분·직업·성향을 읽는다.",
}

# 서로 가장 헷갈리는 신호 묶음 (1:1 비교 모드 기본 추천 순서)
CONFUSE_GROUPS = [
    ["206", "211", "212", "213", "209"],
    ["207", "208", "209", "210", "214", "215"],
    ["168", "173", "169", "170", "174", "176", "205", "175"],
    ["187", "188", "189", "190", "191", "192", "171"],
    ["079", "052"],
    ["159", "160", "161", "162", "204"],
    ["318", "215", "207"],
    ["328", "329", "330", "228"],
    ["223", "224", "225", "226"],
    ["269", "270", "271"],
    ["300", "323", "324"],
    ["296", "297", "298", "299"],
    ["306", "304", "307"],
    ["263", "264"],
    ["397", "398", "399", "400"],
]

_items_by_num = {it["num"]: it for it in items}
_needs = {it["num"] for it in items if it["status"] == "needs_extra"}
assert set(TIPS) == _needs, set(TIPS) ^ _needs
for it in items:
    if it["status"] == "needs_extra":
        it["tip"] = TIPS[it["num"]]


def _playable(x):
    return x["status"] in ("direct", "partial", "body_direct", "body_partial")


for it in items:
    if it["num"] in CLIPS:
        assert it.get("model") == "body", it["num"]
        it["clip"] = "assets/clips/" + it["num"] + ".mp4"
    if not _playable(it):
        continue
    sim = []
    for g in CONFUSE_GROUPS:
        if it["num"] in g:
            for n in g:
                if n != it["num"] and _playable(_items_by_num[n]) and n not in sim:
                    sim.append(n)
    same = sorted([x for x in items if _playable(x) and x["part"] == it["part"] and x["num"] != it["num"] and x.get("model") == it.get("model")],
                  key=lambda x: abs(int(x["num"]) - int(it["num"])))
    for x in same:
        if len(sim) >= 6:
            break
        if x["num"] not in sim:
            sim.append(x["num"])
    it["similar"] = sim[:6]


out = {
    "schema": "fbi-observation-407/v2",
    "title": "《FBI 관찰의 기술》 407 신호 도감 — 3D 매핑 (얼굴 + 전신 뼈대)",
    "note": "항목 번호·짧은 신호명·부위·자체 요약·3D 구현 상태·얼굴(ARKit 블렌드셰이프)·전신(뼈대 각도/손 IK) 레시피만 수록. 책 원문 문장·스캔 이미지 없음.",
    "counts": counts_out,
    "clips": list(CLIPS),
    "parts": [p for p, _, _ in PART_RANGES],
    "items": items,
}
os.makedirs(os.path.join(os.path.dirname(__file__), "..", "data"), exist_ok=True)
path = os.path.join(os.path.dirname(__file__), "..", "data", "signals-407.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print("wrote", os.path.normpath(path), os.path.getsize(path), "bytes")
print("counts", counts_out)
print("parts", dict(part_counts))
print("body recipes", len(body_recipe_sigs), "unique")
