#!/usr/bin/env python3
"""Full-body (Xbot / Mixamo skeleton) recipes for the 407-signal catalog.

Schema of a body recipe (stored in data/signals-407.json under "recipe"):
  b     : {bone: [rx, ry, rz]}  local Euler delta in degrees on top of the idle stance
  hips  : [dx, dy, dz]          Hips translation offset in metres
  hL/hR : hand IK spec {a: anchor, off:[x,y,z], pole:[x,y,z], dir:[x,y,z], curl, pt, pinch, tw}
  o     : [{k, ax, amp, n, w}]  oscillation channel (bone name, 'hips', 'hL', 'hR')
  dur, atk, dec : envelope seconds / attack fraction / decay fraction
  cam   : camera preset ('upper' | 'hands' | 'head_touch' | 'full' | 'lower' | 'feet')

All values are our own authored motion parameters — no book text.
"""


# ───────────────────────────── builders ─────────────────────────────
def H(a, off=(0, 0, 0), pole=None, dir=None, curl=0.3, pt=False, pinch=0.0, tw=0):
    h = {"a": a}
    if tuple(off) != (0, 0, 0):
        h["off"] = [round(v, 3) for v in off]
    if pole is not None:
        h["pole"] = [round(v, 3) for v in pole]
    if dir is not None:
        h["dir"] = [round(v, 3) for v in dir]
    h["curl"] = round(curl, 2)
    if pt:
        h["pt"] = 1
    if pinch:
        h["pinch"] = round(pinch, 2)
    if tw:
        h["tw"] = tw
    return h


def _swap_lr(name):
    if name.endswith("L"):
        return name[:-1] + "R"
    if name.endswith("R"):
        return name[:-1] + "L"
    return name


def mir(h):
    """Mirror a left-hand spec to the right hand."""
    m = dict(h)
    m["a"] = _swap_lr(h["a"])
    for k in ("off", "pole", "dir"):
        if k in h:
            m[k] = [-h[k][0], h[k][1], h[k][2]]
    if "tw" in m:
        m["tw"] = -m["tw"]
    return m


def O(k, ax, amp, n, w="sin"):
    return {"k": k, "ax": [round(v, 3) for v in ax], "amp": amp, "n": n, "w": w}


def R(b=None, hips=None, hL=None, hR=None, o=None, dur=1.4, atk=0.3, dec=0.35, cam="upper"):
    r = {}
    if b:
        r["b"] = {k: [round(x, 1) for x in v] for k, v in b.items()}
    if hips:
        r["hips"] = [round(v, 3) for v in hips]
    if hL:
        r["hL"] = hL
    if hR:
        r["hR"] = hR
    if o:
        r["o"] = o
    r["dur"] = dur
    r["atk"] = atk
    r["dec"] = dec
    r["cam"] = cam
    return r


# ───────────────────────────── hand touch presets (left hand) ─────────────────────────────
# wrist sits at anchor + off, fingers point along dir (rest-world vectors, rotated with anchor bone)
TOUCH = {
    "forehead": dict(off=(0.035, -0.075, 0.065), dir=(-0.15, 0.85, -0.45), curl=0.18, pole=(0.85, -0.9, 0.15)),
    "templeL": dict(off=(0.045, -0.075, 0.045), dir=(-0.35, 0.8, -0.4), curl=0.3, pole=(0.95, -0.7, 0.1)),
    "browL": dict(off=(0.03, -0.065, 0.06), dir=(-0.25, 0.85, -0.4), curl=0.25, pole=(0.85, -0.9, 0.15)),
    "eyeL": dict(off=(0.02, -0.06, 0.065), dir=(-0.2, 0.85, -0.4), curl=0.3, pole=(0.85, -0.9, 0.15)),
    "cheekL": dict(off=(0.03, -0.08, 0.055), dir=(-0.3, 0.85, -0.35), curl=0.35, pole=(0.8, -1.0, 0.15)),
    "nose": dict(off=(0.025, -0.07, 0.055), dir=(-0.3, 0.85, -0.35), curl=0.45, pt=True, pole=(0.8, -1.0, 0.2)),
    "philtrum": dict(off=(0.02, -0.065, 0.055), dir=(-0.25, 0.85, -0.4), curl=0.4, pt=True, pole=(0.8, -1.0, 0.2)),
    "mouth": dict(off=(0.02, -0.065, 0.055), dir=(-0.25, 0.85, -0.4), curl=0.4, pole=(0.8, -1.0, 0.2)),
    "lipL": dict(off=(0.025, -0.07, 0.055), dir=(-0.25, 0.85, -0.4), curl=0.4, pinch=0.5, pole=(0.8, -1.0, 0.2)),
    "chin": dict(off=(0.02, -0.09, 0.05), dir=(-0.25, 0.8, -0.45), curl=0.5, pole=(0.7, -1.0, 0.15)),
    "jawL": dict(off=(0.03, -0.085, 0.045), dir=(-0.3, 0.8, -0.4), curl=0.5, pole=(0.7, -1.0, 0.15)),
    "underChin": dict(off=(0.02, -0.085, 0.05), dir=(-0.25, 0.75, -0.5), curl=0.55, pole=(0.7, -1.0, 0.15)),
    "earL": dict(off=(0.06, -0.06, 0.03), dir=(-0.45, 0.8, -0.2), curl=0.55, pinch=0.4, pole=(1.0, -0.6, 0.05)),
    "backHead": dict(off=(0.085, -0.03, 0.0), dir=(-0.55, 0.75, 0.15), curl=0.45, pole=(1.0, -0.3, -0.2)),
    "headTop": dict(off=(0.05, -0.02, 0.02), dir=(-0.35, 0.85, -0.5), curl=0.45, pole=(1.0, -0.2, -0.1)),
    "crown": dict(off=(0.06, 0.0, -0.02), dir=(-0.4, 0.8, -0.35), curl=0.5, pole=(1.0, -0.2, 0.0)),
    "nape": dict(off=(0.07, -0.05, -0.01), dir=(-0.45, 0.8, -0.3), curl=0.5, pole=(1.0, -0.3, -0.1)),
    "neckSideL": dict(off=(0.055, -0.05, 0.02), dir=(-0.5, 0.8, -0.2), curl=0.5, pole=(1.0, -0.5, 0.05)),
    "neckFront": dict(off=(0.03, -0.06, 0.045), dir=(-0.4, 0.8, -0.35), curl=0.5, pole=(0.8, -1.0, 0.15)),
    "neckBack": dict(off=(0.07, -0.05, -0.01), dir=(-0.45, 0.8, -0.3), curl=0.55, pole=(1.0, -0.4, -0.05)),
    "throat": dict(off=(0.02, -0.06, 0.05), dir=(-0.4, 0.8, -0.35), curl=0.9, pole=(0.8, -1.0, 0.15)),
    "sternum": dict(off=(0.02, -0.02, 0.075), dir=(-0.5, 0.6, -0.2), curl=0.35, pole=(0.8, -1.0, 0.2)),
    "collarL": dict(off=(0.03, -0.03, 0.055), dir=(-0.55, 0.6, -0.1), curl=0.5, pole=(0.85, -0.9, 0.15)),
    "chest": dict(off=(0.02, 0.02, 0.07), dir=(-0.55, 0.65, -0.1), curl=0.3, pole=(0.8, -0.9, 0.2)),
    "chestL": dict(off=(0.02, 0.0, 0.075), dir=(-0.5, 0.6, -0.15), curl=0.35, pole=(0.8, -0.9, 0.2)),
    "oppShoulderR": dict(off=(0.0, -0.02, 0.05), dir=(-0.6, 0.5, -0.1), curl=0.5, pole=(0.5, -1.0, 0.15)),
    "oppArmR": dict(off=(0.07, -0.05, 0.05), dir=(-0.6, 0.5, -0.1), curl=0.6, pole=(0.5, -1.0, 0.15)),
    "crossR": dict(off=(0.0, 0.0, 0.02), dir=(-0.92, -0.05, 0.06), curl=0.6, pole=(0.62, -1.0, 0.12)),
    "belly": dict(off=(0.02, 0.0, 0.075), dir=(-0.55, 0.5, -0.15), curl=0.25, pole=(0.8, -0.9, 0.15)),
    "waistL": dict(off=(0.03, -0.01, 0.025), dir=(-0.45, -0.45, 0.65), curl=0.55, pole=(1.0, -0.2, -0.4), tw=15),
    "hipL": dict(off=(0.03, 0.02, 0.0), dir=(-0.25, -0.6, 0.75), curl=0.45, pole=(1.0, 0.0, -0.5), tw=20),
    "pocketL": dict(off=(0.0, 0.0, 0.0), dir=(-0.2, -0.7, 0.55), curl=0.7, pole=(1.0, -0.1, -0.3)),
    "groin": dict(off=(0.03, -0.02, 0.06), dir=(-0.55, -0.6, 0.35), curl=0.55, pole=(0.8, -0.6, 0.2)),
    "backR": dict(off=(0.03, 0.0, 0.0), dir=(0.75, 0.15, -0.6), curl=0.6, pole=(-0.6, -0.5, -1.0)),
    "behindHeadR": dict(off=(0.04, -0.06, 0.0), dir=(-0.2, 0.85, -0.25), curl=0.4, pole=(1.0, -0.1, -0.2)),
    "thighL": dict(off=(0.03, 0.02, 0.06), dir=(-0.4, -0.7, 0.5), curl=0.3, pole=(0.8, -0.4, -0.2)),
    "thighSideL": dict(off=(0.04, 0.02, 0.02), dir=(-0.2, -0.85, 0.45), curl=0.35, pole=(0.9, -0.1, -0.3)),
    "kneeL": dict(off=(0.02, 0.03, 0.06), dir=(-0.15, -0.6, 0.75), curl=0.4, pole=(0.8, 0.0, -0.3)),
    "shinL": dict(off=(0.03, 0.0, 0.04), dir=(-0.2, -0.9, 0.3), curl=0.45, pole=(0.8, 0.0, -0.4)),
    "ankleL": dict(off=(0.02, 0.02, 0.05), dir=(-0.2, -0.9, 0.3), curl=0.55, pole=(0.7, -0.2, -0.5)),
    "toeL": dict(off=(0.02, 0.0, 0.03), dir=(-0.2, -0.8, 0.5), curl=0.6, pole=(0.7, 0.0, -0.4)),
}


def touch(anchor, **kw):
    """Left-hand spec from the preset table with overrides.
    kwargs: off, dir, pole, curl, pt, pinch, tw (tw is added to preset tw)."""
    base = dict(TOUCH[anchor])
    for k in ("off", "dir", "pole"):
        if k in kw and kw[k] is not None:
            base[k] = kw[k]
    for k in ("curl", "pt", "pinch"):
        if k in kw and kw[k] is not None:
            base[k] = kw[k]
    if "tw" in kw and kw["tw"] is not None:
        base["tw"] = base.get("tw", 0) + kw["tw"]
    return H(anchor, **base)


def rtouch(anchor_r, **kw):
    """Right-hand preset: give the LEFT anchor name and mirror it."""
    return mir(touch(anchor_r, **kw))


def rx(anchor, **kw):
    """Right hand reaching a LEFT-side anchor (cross-body): keep the anchor name, mirror vectors."""
    if anchor in TOUCH:
        h = touch(anchor, **kw)
    else:
        h = mir(touch(_swap_lr(anchor), **kw))
    m = dict(h)
    m["a"] = anchor
    for k in ("off", "pole", "dir"):
        if k in m:
            m[k] = [-m[k][0], m[k][1], m[k][2]]
    if "tw" in m:
        m["tw"] = -m["tw"]
    return m


# ───────────────────────────── upgraded 001~205 needs_extra → body ─────────────────────────────
UPGRADES = {
    "003": dict(status="body_partial", note="머리카락이 없어 — 손으로 정수리 부근을 만지작거리는 동작만",
                recipe=R(b={"Head": [4, 0, 3], "Neck": [2, 0, 2], "Spine2": [2, 0, 0]},
                         hR=rtouch("headTop", curl=0.55, off=(-0.04, -0.02, 0.03), dir=(0.3, 0.85, -0.5)),
                         o=[O("hR", [0.025, 0.0, 0.02], 1, 3), O("Head", [0, 1, 0], 3, 2)], dur=2.2, atk=0.25, dec=0.3, cam="head_touch")),
    "004": dict(status="body_partial", note="머리카락이 없어 — 손바닥을 밖으로 향한 채 머리 옆에 댄 자세만",
                recipe=R(b={"Head": [2, 0, -5], "Neck": [1, 0, -3], "RightShoulder": [0, 0, -4]},
                         hR=rtouch("templeL", tw=-70, off=(-0.06, -0.05, 0.01), dir=(0.3, 0.9, -0.1), curl=0.2),
                         o=[O("hR", [0.0, 0.012, 0.0], 1, 2)], dur=2.0, atk=0.28, dec=0.32, cam="head_touch")),
    "005": dict(status="body_partial", note="머리카락이 없어 — 이마에서 정수리로 쓸어 넘기는 손 동작만",
                recipe=R(b={"Head": [8, -4, 2], "Neck": [4, -2, 1]},
                         hL=touch("forehead", curl=0.3),
                         o=[O("hL", [0.0, 0.075, -0.09], 1, 1, "abs"), O("Head", [1, 0, 0], 4, 2)],
                         dur=1.7, atk=0.22, dec=0.3, cam="head_touch")),
    "006": dict(status="body_partial", note="머리카락이 없어 — 목 뒤로 손을 가져가 들어 올리는 동작만",
                recipe=R(b={"Head": [-4, 6, 0], "Neck": [-3, 4, 0], "Spine2": [-2, 3, 0]},
                         hR=rtouch("nape", curl=0.4, pole=(-1, -0.2, -0.2)),
                         o=[O("hR", [0.0, 0.06, -0.02], 1, 1, "sin"), O("Head", [1, 0, 0], -4, 2)],
                         dur=1.9, atk=0.3, dec=0.3, cam="head_touch")),
    "007": dict(status="body_partial", note="머리카락이 없어 — 손으로 머리 위를 훑어 젖히는 동작만",
                recipe=R(b={"Head": [0, 10, -4], "Neck": [0, 5, -2], "Spine2": [0, 4, 0]},
                         hR=rtouch("headTop", off=(-0.05, -0.01, 0.04), dir=(0.35, 0.8, -0.45), curl=0.3),
                         o=[O("hR", [-0.1, 0.01, -0.02], 1, 1, "sin"), O("Head", [0, 1, 0], 9, 1, "sin")],
                         dur=1.3, atk=0.25, dec=0.35, cam="head_touch")),
    "008": dict(status="body_partial", note="머리카락이 없어 — 정수리 부분을 쥐어당기는 동작만",
                recipe=R(b={"Head": [6, 0, 6], "Neck": [3, 0, 3], "Spine2": [3, 0, 2]},
                         hR=rtouch("crown", curl=0.85, off=(-0.05, -0.01, -0.02), dir=(0.3, 0.9, -0.25)),
                         o=[O("hR", [0.0, 0.02, 0.0], 1, 2, "abs"), O("Head", [1, 0, 0], 3, 2)],
                         dur=1.8, atk=0.3, dec=0.35, cam="head_touch")),
    "011": dict(status="body_partial", note="머리카락이 없어 — 뒷머리 부분을 토닥이는 손 동작만",
                recipe=R(b={"Head": [3, -6, 0], "Neck": [2, -3, 0]},
                         hL=touch("backHead", pole=(1, -0.2, -0.25)),
                         o=[O("hL", [0.0, 0.03, 0.02], 1, 3, "abs"), O("Head", [1, 0, 0], 3, 3, "abs")],
                         dur=1.8, atk=0.25, dec=0.3, cam="head_touch")),
    "012": dict(status="body_partial", note="머리카락이 없어 — 머리를 긁는 손 동작만",
                recipe=R(b={"Head": [7, 3, -5], "Neck": [4, 2, -2]},
                         hL=touch("headTop", off=(0.04, -0.01, 0.03), dir=(-0.4, 0.8, -0.45), curl=0.55),
                         o=[O("hL", [0.02, -0.015, 0.03], 1, 4, "abs"), O("Head", [0, 1, 0], 4, 3, "abs")],
                         dur=2.0, atk=0.22, dec=0.3, cam="head_touch")),
    "013": dict(status="body_partial", note="머리카락이 없어 — 머리를 쓰다듬는 손 동작만",
                recipe=R(b={"Head": [5, -3, 4], "Neck": [3, -2, 2], "Spine2": [1, 0, 2]},
                         hL=touch("crown", off=(0.05, 0.0, 0.04), dir=(-0.35, 0.8, -0.5), curl=0.25),
                         o=[O("hL", [-0.02, 0.01, -0.07], 1, 2, "sin"), O("Head", [1, 0, 0], 2.5, 2)],
                         dur=2.1, atk=0.28, dec=0.32, cam="head_touch")),
    "014": dict(status="body_partial", note="머리카락·복부 촉감 없음 — 한 손 배 문지르기 + 다른 손 머리 긁기",
                recipe=R(b={"Head": [6, 2, -3], "Spine2": [2, 2, 0], "Spine1": [2, 1, 0]},
                         hL=touch("belly", curl=0.25), hR=rtouch("headTop", curl=0.55),
                         o=[O("hL", [0.04, 0.1, 0.0], 1, 2), O("hR", [0.02, 0.0, 0.02], 1, 4, "abs")],
                         dur=2.4, atk=0.28, dec=0.3, cam="head_touch")),
    "015": dict(status="body_direct", note="",
                recipe=R(b={"Head": [-6, 0, 0], "Neck": [-5, 0, 0], "Spine2": [-6, 0, 0], "Spine1": [-4, 0, 0],
                            "LeftShoulder": [0, 0, 8], "RightShoulder": [0, 0, -8]},
                         hL=touch("behindHeadR", pole=(1, 0.15, 0.05)), hR=rtouch("behindHeadR", pole=(-1, 0.15, 0.05)),
                         o=[O("Head", [1, 0, 0], 2, 2)], dur=2.2, atk=0.32, dec=0.32, cam="upper")),
    "016": dict(status="body_partial", note="머리카락 없음 — 멍한 표정 없이 손만 천천히 머리로 향함",
                recipe=R(b={"Head": [3, 0, 2], "Spine2": [1, 0, 0], "Neck": [4, 0, 0]},
                         hR=rtouch("crown", curl=0.35, off=(-0.02, 0.03, 0.02)),
                         o=[O("hR", [0.0, 0.02, 0.0], 1, 1, "sin")], dur=2.6, atk=0.42, dec=0.3, cam="head_touch")),
    "017": dict(status="body_direct", note="",
                recipe=R(b={"Head": [-8, 0, 0], "Neck": [-4, 0, 0], "Spine2": [-5, 0, 0], "Spine1": [-3, 0, 0]},
                         hL=H("headTop", off=(0.02, 0.11, -0.03), dir=(-0.75, 0.55, 0.0), curl=0.85, pole=(1, 0.25, 0.0)),
                         hR=H("headTop", off=(-0.02, 0.11, -0.03), dir=(0.75, 0.55, 0.0), curl=0.85, pole=(-1, 0.25, 0.0)),
                         o=[O("hips", [0, 1, 0], 0.006, 2)], dur=2.3, atk=0.34, dec=0.34, cam="upper")),
    "025": dict(status="body_direct", note="",
                recipe=R(b={"Head": [10, 0, 2], "Neck": [5, 0, 1], "Spine2": [3, 0, 0]},
                         hL=touch("forehead", curl=0.3),
                         o=[O("hL", [0.05, 0.0, 0.0], 1, 2), O("Head", [0, 0, 1], 3, 2)],
                         dur=1.9, atk=0.26, dec=0.32, cam="head_touch")),
    "026": dict(status="body_direct", note="",
                recipe=R(b={"Head": [6, -4, 0], "Neck": [3, -2, 0], "Spine2": [1, -1, 0]},
                         hL=touch("forehead", pt=True, curl=0.85, off=(0.03, -0.07, 0.06)),
                         o=[O("hL", [0.0, 0.02, 0.0], 1, 2, "abs")], dur=1.3, atk=0.25, dec=0.3, cam="head_touch")),
    "027": dict(status="body_direct", note="",
                recipe=R(b={"Head": [8, 0, -2], "Neck": [6, 0, 0], "Spine2": [3, 0, 0],
                            "LeftShoulder": [0, 0, 4]},
                         hL=touch("forehead", off=(0.02, -0.085, 0.07), dir=(-0.15, 0.55, -0.82), curl=0.12),
                         o=[O("hL", [0.0, 0.012, -0.01], 1, 2)], dur=2.0, atk=0.3, dec=0.35, cam="head_touch")),
    "052": dict(status="body_direct", note="",
                recipe=R(b={"Head": [9, 0, 0], "Neck": [5, 0, 0], "Spine2": [2, 0, 0]},
                         hR=rtouch("eyeL", off=(-0.035, -0.065, 0.075), dir=(0.35, 0.55, -0.75), curl=0.12, tw=10),
                         o=[O("Head", [1, 0, 0], 2, 2)], dur=1.6, atk=0.28, dec=0.32, cam="head_touch")),
    "053": dict(status="body_partial", note="눈 감음 표정은 없음 — 손으로 콧등을 문지르는 동작만",
                recipe=R(b={"Head": [7, 0, 2], "Neck": [4, 0, 1]},
                         hR=rtouch("nose", off=(-0.03, -0.04, 0.06), dir=(0.35, 0.8, -0.4), curl=0.2),
                         o=[O("hR", [0.05, 0.0, 0.01], 1, 3), O("Head", [0, 0, 1], 2.5, 3)],
                         dur=2.0, atk=0.26, dec=0.32, cam="head_touch")),
    "055": dict(status="body_partial", note="눈물·목걸이/옷감 소품 없음 — 가슴 앞을 움켜쥐고 고개 숙임",
                recipe=R(b={"Head": [14, 0, 3], "Neck": [8, 0, 0], "Spine2": [7, 0, 0], "Spine1": [5, 0, 0],
                            "LeftShoulder": [0, 0, 5], "RightShoulder": [0, 0, -5]},
                         hL=touch("chest", curl=0.95, off=(0.04, 0.02, 0.085)),
                         hR=rtouch("chest", curl=0.65, off=(-0.01, -0.04, 0.075)),
                         o=[O("Spine2", [1, 0, 0], 2.5, 3), O("hL", [0.0, 0.008, 0.0], 1, 4)],
                         dur=2.4, atk=0.3, dec=0.3, cam="head_touch")),
    "059": dict(status="body_direct", note="",
                recipe=R(b={"Head": [4, 6, -3], "Neck": [2, 3, -1]},
                         hL=touch("eyeL", pt=True, curl=0.85, off=(0.02, -0.055, 0.065)),
                         o=[O("hL", [0.0, 0.025, 0.0], 1, 2, "abs")], dur=1.4, atk=0.25, dec=0.3, cam="head_touch")),
    "060": dict(status="body_partial", note="눈썹·입술 표정 없음 — 검지로 눈 밑을 가리키며 고개를 당기는 자세만",
                recipe=R(b={"Head": [5, 5, -5], "Neck": [2, 3, -2], "Spine2": [-2, 2, 0]},
                         hL=touch("eyeL", pt=True, curl=0.85, off=(0.03, -0.065, 0.06)),
                         o=[O("hL", [0.0, 0.03, 0.0], 1, 2), O("Head", [0, 1, 0], 3, 2)],
                         dur=1.6, atk=0.24, dec=0.32, cam="head_touch")),
    "062": dict(status="body_partial", note="눈 감음 표정 없음 — 손으로 눈 부위를 만지는 동작만",
                recipe=R(b={"Head": [8, 0, -2], "Neck": [4, 0, 0]},
                         hL=touch("eyeL", off=(0.005, -0.055, 0.07), dir=(-0.15, 0.6, -0.65), curl=0.4),
                         o=[O("hL", [0.0, 0.0, 0.02], 1, 2), O("Head", [1, 0, 0], 2, 2)],
                         dur=1.8, atk=0.28, dec=0.32, cam="head_touch")),
    "079": dict(status="body_direct", note="",
                recipe=R(b={"Head": [2, -8, 6], "Neck": [1, -4, 3]},
                         hL=touch("earL", pinch=0.8, curl=0.6),
                         o=[O("hL", [0.02, -0.03, 0.01], 1, 2), O("Head", [0, 0, 1], 4, 2)],
                         dur=1.9, atk=0.26, dec=0.3, cam="head_touch")),
    "085": dict(status="body_direct", note="",
                recipe=R(b={"Head": [8, 0, 0], "Neck": [5, 0, 0], "Spine2": [2, 0, 0]},
                         hL=touch("nose", pt=False, curl=0.2, off=(0.045, -0.07, 0.065), dir=(-0.55, 0.75, -0.3)),
                         hR=rtouch("nose", pt=False, curl=0.2, off=(0.0, -0.07, 0.065), dir=(0.55, 0.75, -0.3)),
                         o=[O("Head", [1, 0, 0], 2, 2)], dur=1.5, atk=0.24, dec=0.32, cam="head_touch")),
    "089": dict(status="body_direct", note="",
                recipe=R(b={"Head": [7, 3, 0], "Neck": [4, 1, 0]},
                         hL=touch("nose", pt=True, curl=0.85, off=(0.02, -0.07, 0.055)),
                         o=[O("hL", [0.0, 0.01, 0.0], 1, 2)], dur=2.2, atk=0.3, dec=0.32, cam="head_touch")),
    "090": dict(status="body_direct", note="",
                recipe=R(b={"Head": [5, 0, 2], "Neck": [3, 0, 1]},
                         hL=touch("nose", pt=True, curl=0.85, off=(0.025, -0.075, 0.06)),
                         o=[O("hL", [0.04, 0.02, 0.0], 1, 3)],
                         dur=1.7, atk=0.22, dec=0.3, cam="head_touch")),
    "092": dict(status="body_direct", note="",
                recipe=R(b={"Head": [6, -2, 0], "Neck": [3, -1, 0]},
                         hL=touch("nose", pt=True, curl=0.85, off=(0.02, -0.062, 0.05)),
                         o=[O("hL", [0.0, 0.022, 0.0], 1, 4, "abs"), O("Head", [1, 0, 0], 2, 4, "abs")],
                         dur=1.6, atk=0.2, dec=0.3, cam="head_touch")),
    "094": dict(status="body_direct", note="",
                recipe=R(b={"Head": [4, 2, 0], "Neck": [2, 1, 0]},
                         hL=touch("philtrum", pt=True, curl=0.9, off=(0.02, -0.06, 0.05)),
                         o=[O("hL", [0.0, 0.015, 0.0], 1, 2, "abs")], dur=1.6, atk=0.26, dec=0.32, cam="head_touch")),
    "095": dict(status="body_direct", note="",
                recipe=R(b={"Head": [3, -3, 2], "Neck": [2, -2, 1]},
                         hL=touch("nose", pt=True, curl=0.9, off=(0.02, -0.06, 0.045)),
                         o=[O("hL", [0.0, 0.018, 0.0], 1, 2, "abs")], dur=1.0, atk=0.18, dec=0.28, cam="head_touch")),
    "118": dict(status="body_partial", note="치아·손톱 소리 없음 — 입 앞에서 손가락을 튕기는 동작만",
                recipe=R(b={"Head": [4, 0, -2], "Neck": [2, 0, 0], "Spine2": [3, 0, 0]},
                         hR=rtouch("mouth", pt=True, curl=0.55, off=(-0.03, -0.075, 0.065)),
                         o=[O("hR", [0.0, 0.022, 0.01], 1, 3, "abs")], dur=1.6, atk=0.22, dec=0.3, cam="head_touch")),
    "128": dict(status="body_partial", note="논의 맥락·소리 없음 — 크게 손을 흔들어 주의를 끄는 몸짓으로 근사",
                recipe=R(b={"Spine2": [4, -4, 0], "Head": [0, 8, 0], "LeftShoulder": [0, 0, 6]},
                         hL=H("headTop", off=(0.33, 0.28, 0.28), dir=(0.55, 0.85, 0.0), curl=0.2, pole=(1, -0.4, 0.1)),
                         o=[O("hL", [-0.16, 0.0, 0.0], 1, 3, "abs"), O("Head", [1, 0, 0], 3, 2)],
                         dur=1.5, atk=0.2, dec=0.3, cam="upper")),
    "142": dict(status="body_direct", note="",
                recipe=R(b={"Head": [5, 0, 0], "Neck": [3, 0, 0]},
                         hL=touch("lipL", pt=True, curl=0.85, off=(0.02, -0.065, 0.055)),
                         o=[O("hL", [0.0, 0.02, 0.0], 1, 2, "abs")], dur=1.7, atk=0.26, dec=0.32, cam="head_touch")),
    "143": dict(status="body_direct", note="",
                recipe=R(b={"Head": [7, -3, 2], "Neck": [4, -1, 1]},
                         hL=touch("lipL", pinch=0.9, curl=0.6, off=(0.03, -0.075, 0.06)),
                         o=[O("hL", [-0.035, -0.01, 0.0], 1, 3), O("hL", [0.0, 0.0, 0.02], 1, 2)],
                         dur=2.0, atk=0.26, dec=0.32, cam="head_touch")),
    "168": dict(status="body_direct", note="",
                recipe=R(b={"Head": [3, 4, -3], "Neck": [2, 2, -1]},
                         hL=touch("cheekL", pt=True, curl=0.8, off=(0.035, -0.08, 0.06)),
                         o=[O("hL", [0.0, 0.018, 0.0], 1, 3, "abs")], dur=1.6, atk=0.26, dec=0.32, cam="head_touch")),
    "169": dict(status="body_direct", note="",
                recipe=R(b={"Head": [4, 0, -4], "Neck": [2, 0, -2], "Spine2": [1, 0, -1]},
                         hL=touch("cheekL", curl=0.2, off=(0.04, -0.05, 0.08), dir=(-0.35, 0.9, -0.25)),
                         o=[O("hL", [0.0, 0.07, 0.0], 1, 2), O("hL", [0.03, 0.0, 0.0], 1, 2), O("Head", [0, 0, 1], 4, 2)],
                         dur=2.3, atk=0.28, dec=0.32, cam="head_touch")),
    "170": dict(status="body_direct", note="",
                recipe=R(b={"Head": [2, 6, -4], "Neck": [1, 3, -2]},
                         hR=rtouch("cheekL", curl=0.55, off=(-0.02, -0.08, 0.06), dir=(0.35, 0.8, -0.4)),
                         o=[O("hR", [0.0, 0.02, 0.0], 1, 5, "abs"), O("Head", [0, 0, 1], 2, 4, "abs")],
                         dur=1.7, atk=0.2, dec=0.28, cam="head_touch")),
    "171": dict(status="body_direct", note="",
                recipe=R(b={"Head": [5, -4, 3], "Neck": [3, -2, 1], "Spine2": [2, 0, 0]},
                         hL=H("underChin", off=(0.055, -0.075, 0.075), dir=(-0.55, 0.72, -0.3), curl=0.75, pinch=0.4, pole=(0.7, -1.0, 0.15)),
                         hR=rtouch("cheekL", pt=True, curl=0.85, off=(-0.01, -0.07, 0.065), dir=(0.3, 0.85, -0.35)),
                         o=[O("Head", [1, 0, 0], 2, 2)], dur=2.2, atk=0.32, dec=0.32, cam="head_touch")),
    "173": dict(status="body_direct", note="",
                recipe=R(b={"Head": [2, 3, -2], "Neck": [1, 2, -1]},
                         hL=touch("cheekL", pt=True, curl=0.9, off=(0.045, -0.075, 0.06)),
                         o=[O("hL", [0.0, 0.022, 0.0], 1, 3), O("hL", [0.018, 0.0, 0.0], 1, 2)],
                         dur=1.8, atk=0.24, dec=0.3, cam="head_touch")),
    "174": dict(status="body_direct", note="",
                recipe=R(b={"Head": [3, -3, 2], "Neck": [2, -2, 1]},
                         hL=touch("cheekL", pt=False, curl=0.35, off=(0.05, -0.085, 0.055), dir=(-0.35, 0.8, -0.4)),
                         o=[O("hL", [0.0, 0.045, 0.0], 1, 3, "abs")], dur=1.7, atk=0.22, dec=0.3, cam="head_touch")),
    "175": dict(status="body_direct", note="",
                recipe=R(b={"Head": [4, 2, -2], "Neck": [2, 1, -1]},
                         hL=touch("mouth", pinch=0.95, curl=0.65, off=(0.05, -0.07, 0.055), dir=(-0.5, 0.8, -0.35)),
                         o=[O("hL", [0.0, 0.012, 0.0], 1, 3, "abs")], dur=1.6, atk=0.3, dec=0.32, cam="head_touch")),
    "176": dict(status="body_direct", note="",
                recipe=R(b={"Head": [10, 0, 0], "Neck": [6, 0, 0], "Spine2": [3, 0, 0]},
                         hL=touch("forehead", curl=0.15, off=(0.03, -0.075, 0.07), dir=(-0.15, 0.86, -0.3)),
                         o=[O("hL", [0.0, -0.11, 0.0], 1, 1, "sin"), O("Head", [1, 0, 0], 4, 1)],
                         dur=1.6, atk=0.24, dec=0.32, cam="head_touch")),
    "186": dict(status="body_partial", note="아래턱 벌림 없음 — 어깨 처짐과 고개 숙임으로 근사",
                recipe=R(b={"LeftShoulder": [0, 0, -11], "RightShoulder": [0, 0, 11], "Spine2": [6, 0, 0],
                            "Spine1": [4, 0, 0], "Neck": [8, 0, 0], "Head": [12, 0, 0]},
                         o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.0, atk=0.34, dec=0.34, cam="upper")),
    "187": dict(status="body_direct", note="",
                recipe=R(b={"Head": [6, 3, 0], "Neck": [3, 1, 0], "Spine2": [1, 0, 0]},
                         hL=touch("underChin", curl=0.55, off=(0.03, -0.085, 0.055)),
                         o=[O("hL", [0.02, 0.0, 0.0], 1, 2, "abs")], dur=1.9, atk=0.28, dec=0.32, cam="head_touch")),
    "188": dict(status="body_direct", note="",
                recipe=R(b={"Head": [4, -2, -2], "Neck": [2, -1, -1]},
                         hR=rtouch("jawL", curl=0.35, off=(-0.05, -0.07, 0.075), dir=(0.4, 0.82, -0.35), tw=30),
                         o=[O("hR", [0.03, 0.0, 0.0], 1, 3), O("Head", [0, 1, 0], 3, 2)],
                         dur=1.8, atk=0.26, dec=0.32, cam="head_touch")),
    "189": dict(status="body_direct", note="",
                recipe=R(b={"Head": [8, 4, -3], "Neck": [4, 2, -1], "Spine2": [2, 0, 0]},
                         hL=H("underChin", off=(0.055, -0.085, 0.07), dir=(-0.6, 0.35, -0.6), curl=0.4, pole=(0.6, -1.0, 0.1), tw=-60),
                         o=[O("Head", [1, 0, 0], 2.5, 2)], dur=2.4, atk=0.34, dec=0.32, cam="head_touch")),
    "190": dict(status="body_direct", note="",
                recipe=R(b={"Head": [9, 0, 2], "Neck": [5, 0, 1], "Spine2": [4, 0, 0], "Spine1": [2, 0, 0]},
                         hL=H("underChin", off=(0.07, -0.1, 0.07), dir=(-0.85, 0.25, -0.35), curl=0.9, pole=(0.5, -1.0, 0.15)),
                         hR=rtouch("underChin", off=(-0.035, -0.1, 0.07), dir=(-0.85, 0.25, -0.35), curl=0.9, pole=(-0.5, -1.0, 0.15)),
                         o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.5, atk=0.36, dec=0.32, cam="head_touch")),
    "191": dict(status="body_direct", note="",
                recipe=R(b={"Head": [7, 0, 0], "Neck": [4, 0, 0], "Spine2": [2, 0, 0]},
                         hL=H("underChin", off=(0.055, -0.085, 0.07), dir=(-0.6, 0.35, -0.6), curl=0.4, pole=(0.6, -1.0, 0.1), tw=-60),
                         o=[O("Head", [0, 1, 0], 9, 2), O("Neck", [0, 1, 0], 5, 2), O("hL", [-0.03, 0.0, 0.0], 1, 2)],
                         dur=2.2, atk=0.28, dec=0.3, cam="head_touch")),
    "192": dict(status="body_partial", note="수염 없음 — 턱과 인중을 쓸어내리는 손 동작만",
                recipe=R(b={"Head": [5, 0, 0], "Neck": [2, 0, 0]},
                         hL=touch("chin", curl=0.3, off=(0.03, -0.08, 0.06)),
                         o=[O("hL", [0.0, 0.05, 0.0], 1, 2), O("Head", [1, 0, 0], 2, 2)],
                         dur=2.1, atk=0.28, dec=0.32, cam="head_touch")),
    "198": dict(status="body_partial", note="테이블 없음 — 손으로 얼굴을 가리고 팔꿈치를 대는 자세만",
                recipe=R(b={"Head": [10, 3, -4], "Neck": [5, 2, -2], "Spine2": [8, 0, 0], "Spine1": [5, 0, 0]},
                         hL=touch("eyeL", curl=0.3, off=(0.055, -0.075, 0.075), dir=(-0.75, 0.55, -0.3)),
                         o=[O("Head", [0, 0, 1], 2, 2)], dur=2.4, atk=0.32, dec=0.32, cam="head_touch")),
    "199": dict(status="body_direct", note="",
                recipe=R(b={"Head": [12, 0, 2], "Neck": [6, 0, 0], "Spine2": [5, 0, 0]},
                         hL=touch("eyeL", curl=0.3, off=(0.05, -0.07, 0.08), dir=(-0.7, 0.6, -0.35)),
                         hR=rtouch("eyeL", curl=0.3, off=(0.0, -0.07, 0.08), dir=(0.7, 0.6, -0.35)),
                         o=[O("Head", [1, 0, 0], 2, 2)], dur=1.8, atk=0.26, dec=0.32, cam="head_touch")),
    "205": dict(status="body_direct", note="",
                recipe=R(b={"Head": [2, 0, -5], "Neck": [1, 0, -2], "Spine2": [2, 0, 0]},
                         hL=touch("cheekL", curl=0.25, off=(0.04, -0.06, 0.075), dir=(-0.3, 0.9, -0.3)),
                         o=[O("hL", [0.025, -0.03, 0.0], 1, 2), O("Head", [0, 0, 1], 2, 2)],
                         dur=2.3, atk=0.34, dec=0.32, cam="head_touch")),
}

# ───────────────────────────── 206~407 body signals ─────────────────────────────
BODY_SPEC = {}

def B(num, status, note="", **kw):
    BODY_SPEC[num] = dict(status=status, note=note, recipe=R(**kw))

def X(num, note):
    BODY_SPEC[num] = dict(status="needs_extra", note=note, recipe=None)

# ── 목 206~222 ──
B("206", "body_direct", b={"Head": [3, 6, -3], "Neck": [4, 4, -2], "RightShoulder": [0, 0, -4]},
  hR=rtouch("neckSideL", curl=0.45, off=(-0.04, -0.05, 0.025)), o=[O("hR", [0.0, 0.03, 0.0], 1, 2)],
  dur=1.9, atk=0.28, dec=0.32, cam="upper")
B("207", "body_direct", b={"Head": [6, 0, 0], "Neck": [3, 0, 0], "Spine2": [1, 0, 0]},
  hR=rtouch("sternum", curl=0.3, off=(-0.01, -0.01, 0.075), dir=(0.5, 0.55, -0.2)),
  o=[O("hR", [0.0, 0.015, 0.0], 1, 2)], dur=1.8, atk=0.28, dec=0.32, cam="upper")
B("208", "body_partial", note="넥타이 없음 — 목 앞·깃 부근을 만지작거리는 손 동작만",
  b={"Head": [5, 0, 2], "Neck": [3, 0, 1]},
  hR=rtouch("collarL", curl=0.55, off=(-0.01, -0.05, 0.045)), o=[O("hR", [0.0, 0.02, 0.0], 1, 3, "abs")],
  dur=1.9, atk=0.26, dec=0.3, cam="upper")
B("209", "body_partial", note="목걸이 없음 — 목 앞·옆을 만지고 목을 감싸는 동작만",
  b={"Head": [4, -3, 1], "Neck": [2, -2, 0]},
  hR=rtouch("neckFront", curl=0.65, off=(-0.03, -0.05, 0.045)), o=[O("hR", [0.02, 0.02, 0.0], 1, 2)],
  dur=2.0, atk=0.3, dec=0.32, cam="upper")
B("210", "body_direct", b={"Head": [2, 0, 0], "Neck": [1, 0, 0], "LeftShoulder": [0, 0, 3], "RightShoulder": [0, 0, -3]},
  hL=touch("collarL", curl=0.6, off=(0.02, -0.04, 0.05)), hR=rtouch("collarL", curl=0.6, off=(-0.02, -0.04, 0.05)),
  o=[O("hL", [0.0, 0.02, 0.0], 1, 2), O("hR", [0.0, 0.02, 0.0], 1, 2, "abs")],
  dur=2.0, atk=0.28, dec=0.3, cam="upper")
B("211", "body_direct", b={"Head": [4, -8, 4], "Neck": [3, -4, 2]},
  hL=touch("neckSideL", curl=0.35, off=(0.05, -0.05, 0.03)),
  o=[O("hL", [0.015, 0.04, 0.0], 1, 3), O("Head", [0, 0, 1], 3, 3)],
  dur=2.1, atk=0.26, dec=0.32, cam="upper")
B("212", "body_direct", b={"Head": [2, 10, -5], "Neck": [1, 5, -3], "Spine2": [0, 3, 0]},
  hL=touch("neckSideL", curl=0.4, pt=True, off=(0.055, -0.06, 0.035), dir=(-0.55, 0.75, -0.25)),
  o=[O("hL", [0.0, 0.03, 0.0], 1, 4, "abs"), O("Head", [0, 0, 1], 2, 4, "abs")],
  dur=2.4, atk=0.3, dec=0.32, cam="upper")
B("213", "body_direct", b={"Head": [-6, 0, 0], "Neck": [-4, 0, 0], "Spine2": [-2, 0, 0]},
  hR=rtouch("underChin", pinch=0.8, curl=0.55, off=(-0.02, -0.075, 0.05)),
  o=[O("hR", [0.0, -0.045, 0.0], 1, 2), O("Head", [1, 0, 0], 3, 2)],
  dur=1.8, atk=0.28, dec=0.32, cam="upper")
B("214", "body_direct", b={"Head": [-10, 0, 0], "Neck": [-4, 0, 0], "Spine2": [-3, 0, 0], "LeftShoulder": [0, 0, 4], "RightShoulder": [0, 0, -4]},
  hL=touch("collarL", curl=0.75, off=(0.02, -0.035, 0.055)), hR=rtouch("collarL", curl=0.75, off=(-0.02, -0.035, 0.055)),
  o=[O("hL", [0.0, 0.02, -0.02], 1, 2), O("hR", [0.0, 0.02, -0.02], 1, 2)],
  dur=2.0, atk=0.28, dec=0.32, cam="upper")
B("215", "body_direct", b={"Head": [2, 0, 0], "Neck": [1, 0, 0], "Spine2": [2, 0, 0], "LeftShoulder": [0, 0, 4], "RightShoulder": [0, 0, -4]},
  hL=H("throat", off=(0.085, -0.075, 0.055), dir=(-0.85, 0.4, -0.2), curl=0.95, pole=(0.8, -1.0, 0.15)),
  hR=mir(H("throat", off=(0.085, -0.075, 0.055), dir=(-0.85, 0.4, -0.2), curl=0.95, pole=(0.8, -1.0, 0.15))),
  o=[O("Head", [1, 0, 0], 1.5, 2), O("hL", [0.0, 0.01, 0.0], 1, 2)], dur=2.0, atk=0.3, dec=0.32, cam="upper")
B("218", "body_direct", b={"Head": [4, 0, 14], "Neck": [2, 0, 8], "Spine2": [0, 0, 3], "LeftShoulder": [0, 0, -5], "RightShoulder": [0, 0, 5]},
  hR=rtouch("templeL", curl=0.3, off=(-0.03, -0.09, 0.02), dir=(0.55, 0.8, 0.0)),
  o=[O("Head", [0, 0, 1], 5, 1), O("Neck", [0, 0, 1], 3, 1)], dur=2.1, atk=0.3, dec=0.32, cam="upper")
B("221", "body_direct", b={"Head": [0, 0, 16], "Neck": [0, 0, 8], "Spine2": [0, 3, 2], "LeftShoulder": [0, 0, -6]},
  o=[O("Head", [0, 0, 1], 2, 2)], dur=2.2, atk=0.36, dec=0.34, cam="upper")
B("222", "body_direct", b={"Head": [-2, 0, 0], "Neck": [-3, 0, 0], "Spine2": [-2, 0, 0], "Spine1": [-1, 0, 0], "LeftShoulder": [0, 0, 5], "RightShoulder": [0, 0, -5]},
  o=[O("Head", [1, 0, 0], 1.2, 3)], dur=2.2, atk=0.3, dec=0.34, cam="upper")
X("216", "목 정맥의 꿈틀거림은 피부 아래 혈관 현상 — 뼈대 모션으로 표현 불가")
X("217", "목젖·인두의 삼킴 움직임은 모델에 없음 — 내부 기관·소리 필요")
X("219", "목·얼굴 홍조는 피부 재질·셰이더로 표현 불가")
X("220", "후두 융기가 튀는 움직임은 모델에 없음")

# ── 어깨 223~231 ──
B("223", "body_direct", b={"LeftShoulder": [0, 0, 20], "Head": [0, 0, -6], "Neck": [0, 0, -3], "Spine2": [0, 0, -3]},
  o=[O("LeftShoulder", [0, 0, 1], 3, 2)], dur=1.5, atk=0.22, dec=0.32, cam="upper")
B("224", "body_direct", b={"RightShoulder": [0, 0, -19], "Head": [0, 8, 10], "Neck": [0, 4, 5], "Spine2": [0, 4, 2]},
  o=[O("Head", [0, 0, 1], 2.5, 2), O("RightShoulder", [0, 0, 1], 2, 2)], dur=1.8, atk=0.28, dec=0.32, cam="upper")
B("225", "body_direct", b={"LeftShoulder": [0, 0, 18], "RightShoulder": [0, 0, -18], "Neck": [10, 0, 0], "Head": [6, 0, 0], "Spine2": [4, 0, 0]},
  o=[O("LeftShoulder", [0, 0, 1], 2, 3), O("RightShoulder", [0, 0, 1], 2, 3)], dur=2.2, atk=0.34, dec=0.32, cam="upper")
B("226", "body_direct", b={"LeftShoulder": [0, 0, 21], "RightShoulder": [0, 0, -21], "Head": [4, 0, 0], "Neck": [2, 0, 0]},
  o=[O("LeftShoulder", [0, 0, 1], 9, 2, "abs"), O("RightShoulder", [0, 0, 1], -9, 2, "abs")],
  dur=1.1, atk=0.18, dec=0.3, cam="upper")
B("227", "body_direct", b={"Spine": [10, 0, 0], "Spine1": [8, 0, 0], "Spine2": [6, 0, 0], "Neck": [8, 0, 0], "Head": [8, 0, 0], "LeftShoulder": [0, 0, 10], "RightShoulder": [0, 0, -10]},
  hips=[0, -0.085, 0.02], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.2, atk=0.4, dec=0.32, cam="upper")
B("228", "body_direct", b={"Head": [5, -8, 0], "Neck": [3, -4, 0], "Spine2": [3, -3, 0], "Spine1": [2, -2, 0]},
  hR=rx("oppShoulderL", curl=0.3, off=(-0.06, -0.02, 0.055)),
  o=[O("hR", [0.04, 0.0, 0.0], 1, 3), O("Spine2", [0, 1, 0], 2, 2)], dur=2.1, atk=0.28, dec=0.32, cam="upper")
B("229", "body_direct", b={"Spine2": [-8, 0, 0], "Spine1": [-5, 0, 0], "Spine": [-2, 0, 0], "Neck": [-3, 0, 0], "Head": [-5, 0, 0],
  "LeftShoulder": [0, 0, -8], "RightShoulder": [0, 0, 8], "LeftArm": [0, 0, 8], "RightArm": [0, 0, -8]},
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.0, atk=0.32, dec=0.34, cam="upper")
B("230", "body_direct", b={"LeftShoulder": [0, 0, 13], "RightShoulder": [0, 0, -13], "Head": [0, 0, -5], "Neck": [0, 0, -2], "Spine2": [-2, 0, 0]},
  hL=H("waistL", off=(0.1, 0.14, 0.22), dir=(0.3, 0.15, 0.95), curl=0.08, tw=-95, pole=(0.9, -0.8, 0.1)),
  hR=mir(H("waistL", off=(0.1, 0.14, 0.22), dir=(0.3, 0.15, 0.95), curl=0.08, tw=-95, pole=(0.9, -0.8, 0.1))),
  o=[O("hL", [0.0, 0.012, 0.0], 1, 2), O("hR", [0.0, 0.012, 0.0], 1, 2, "abs")], dur=1.9, atk=0.28, dec=0.32, cam="upper")
B("231", "body_direct", b={"Spine": [26, 0, 0], "Spine1": [20, 0, 0], "Spine2": [14, 0, 0], "Neck": [8, 0, 0], "Head": [6, 0, 0]},
  hips=[0, -0.02, -0.06], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.1, atk=0.34, dec=0.34, cam="full")

# ── 팔 232~256 ──
B("232", "body_partial", note="상대방 없음 — 팔을 몸 쪽으로 감아 자기 포옹 자세로 근사",
  b={"Spine2": [4, 0, 0], "Head": [4, 0, 4], "Neck": [2, 0, 2]},
  hL=touch("crossR", curl=0.35, off=(-0.02, 0.06, 0.03)),
  hR=H("crossL", off=(0.02, -0.05, 0.04), dir=(0.85, 0.2, -0.4), curl=0.35, pole=(-0.5, -1.0, 0.2)),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.4, atk=0.36, dec=0.34, cam="upper")
B("233", "body_direct", b={"Spine2": [2, -6, 0], "Head": [0, 6, 4]},
  hL=H("headTop", off=(0.34, 0.34, 0.24), dir=(0.45, 0.85, 0.1), curl=0.1, pole=(1, -0.5, 0.1)),
  hR=H("headTop", off=(-0.36, 0.1, 0.26), dir=(-0.5, 0.75, 0.1), curl=0.1, pole=(-1, -0.5, 0.1)),
  o=[O("hL", [0.03, 0.16, 0.0], 1, 2), O("hR", [-0.03, -0.14, 0.0], 1, 2), O("Spine2", [0, 1, 0], 4, 2)],
  dur=1.9, atk=0.24, dec=0.32, cam="upper")
B("234", "body_direct", b={"Spine2": [3, 5, 0], "Head": [2, -4, 2]},
  hR=rtouch("chestL", curl=0.15, off=(-0.08, 0.08, 0.2), dir=(0.45, 0.6, 0.55)),
  o=[O("hR", [0.05, 0.07, 0.02], 1, 3), O("Head", [1, 0, 0], 3, 3)], dur=1.8, atk=0.24, dec=0.3, cam="upper")
B("235", "body_direct", b={"Spine2": [-2, 0, 0], "Head": [-2, 0, 0]},
  hL=H("waistL", off=(0.12, 0.02, 0.08), dir=(-0.45, 0.35, 0.8), curl=0.55, tw=70, pole=(1, -0.6, 0.05)),
  hR=mir(H("waistL", off=(0.12, 0.02, 0.08), dir=(-0.45, 0.35, 0.8), curl=0.55, tw=70, pole=(1, -0.6, 0.05))),
  o=[O("hL", [0.0, 0.0, 0.02], 1, 3, "abs"), O("hR", [0.0, 0.0, 0.02], 1, 3, "abs")],
  dur=1.8, atk=0.24, dec=0.3, cam="upper")
B("236", "body_direct", b={"Spine2": [-6, 0, 0], "Head": [-8, 0, 0], "Neck": [-4, 0, 0],
  "LeftArm": [0, 0, 78], "RightArm": [0, 0, -78], "LeftForeArm": [0, -18, 0], "RightForeArm": [0, 18, 0]},
  o=[O("LeftArm", [0, 0, 1], 5, 2), O("RightArm", [0, 0, 1], -5, 2)], dur=2.0, atk=0.28, dec=0.32, cam="full")
B("237", "body_direct", b={"Spine2": [-5, 0, 0], "Spine1": [-3, 0, 0], "Head": [-3, 0, 0], "Neck": [-2, 0, 0]},
  hL=touch("backR", curl=0.5), hR=rtouch("backR", curl=0.5),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.3, atk=0.36, dec=0.32, cam="upper")
B("238", "body_direct", b={"LeftArm": [0, 4, 6], "RightArm": [0, -4, -6], "LeftForeArm": [0, 4, 0], "RightForeArm": [0, -4, 0],
  "LeftShoulder": [0, 0, 5], "RightShoulder": [0, 0, -5], "Spine2": [-2, 0, 0]},
  o=[O("LeftArm", [0, 0, 1], 1.5, 3)], dur=2.2, atk=0.32, dec=0.34, cam="upper")
B("239", "body_direct", b={"Head": [0, -4, 8], "Neck": [0, -2, 4], "Spine2": [0, -3, 2]},
  hL=touch("behindHeadR", curl=0.35, off=(0.04, -0.08, 0.0)),
  o=[O("hL", [0.0, 0.02, 0.0], 1, 2)], dur=2.2, atk=0.34, dec=0.32, cam="upper")
B("240", "body_direct", b={"Spine2": [5, 0, 0], "Spine1": [3, 0, 0], "Head": [6, 0, 4], "LeftShoulder": [0, 0, 7], "RightShoulder": [0, 0, -7]},
  hL=touch("oppArmR", curl=0.75, off=(0.0, 0.02, 0.04)), hR=rtouch("oppArmR", curl=0.75, off=(0.0, -0.05, 0.05)),
  o=[O("Spine2", [1, 0, 0], 2, 2)], dur=2.3, atk=0.34, dec=0.32, cam="upper")
B("241", "body_direct", b={"Spine2": [2, 0, 0], "Head": [2, 0, 0]},
  hL=touch("crossR", curl=0.6), hR=rtouch("crossR", curl=0.6),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.2, atk=0.32, dec=0.32, cam="upper")
B("242", "body_direct", b={"Spine2": [4, 0, 0], "Head": [5, 0, 0], "LeftShoulder": [0, 0, 6], "RightShoulder": [0, 0, -6]},
  hL=touch("crossR", curl=0.8, off=(0.0, 0.04, 0.03)), hR=rtouch("crossR", curl=0.8, off=(0.0, -0.04, 0.035)),
  o=[O("Spine2", [1, 0, 0], 1.2, 3)], dur=2.3, atk=0.34, dec=0.32, cam="upper")
B("243", "body_direct", b={"Spine2": [-5, 0, 0], "Spine1": [-3, 0, 0], "Head": [-3, 0, 3], "Neck": [-2, 0, 0]},
  hL=touch("crossR", curl=0.55), hR=rtouch("crossR", curl=0.55),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.2, atk=0.3, dec=0.32, cam="upper")
B("244", "body_direct", b={"Spine2": [3, 0, 0], "Head": [4, 0, -3]},
  hL=touch("crossR", curl=0.4), hR=rtouch("crossR", curl=0.4),
  o=[O("hL", [0.05, 0.03, 0.0], 1, 3), O("Spine2", [1, 0, 0], 1.5, 2)],
  dur=2.2, atk=0.28, dec=0.32, cam="upper")
B("245", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 2], "LeftShoulder": [0, 0, 7], "RightShoulder": [0, 0, -7]},
  hL=touch("crossR", curl=0.6, off=(0.05, 0.0, 0.03)), hR=rtouch("crossR", curl=0.85, off=(0.03, -0.02, 0.03), dir=(0.8, 0.35, -0.3)),
  o=[O("hR", [0.0, 0.01, 0.0], 1, 4, "abs")], dur=2.2, atk=0.3, dec=0.32, cam="upper")
B("246", "body_direct", b={"Spine2": [-3, 0, 0], "Head": [0, 0, 0], "LeftArm": [0, 0, 35], "RightArm": [0, 0, -35], "LeftForeArm": [0, 12, 0], "RightForeArm": [0, -12, 0]},
  hips=[0, -0.06, 0], o=[O("LeftArm", [0, 0, 1], 2.5, 2), O("RightArm", [0, 0, 1], -2.5, 2)],
  dur=2.2, atk=0.34, dec=0.32, cam="upper")
B("247", "body_direct", b={"Spine2": [-3, 0, 0], "LeftShoulder": [0, 0, 4], "RightShoulder": [0, 0, -4]},
  hL=touch("hipL", curl=0.4, pole=(1, 0.1, -0.15)), hR=rtouch("hipL", curl=0.4, pole=(1, 0.1, -0.15)),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.0, atk=0.32, dec=0.32, cam="upper")
B("248", "body_direct", b={"Spine2": [4, 0, 0], "Spine1": [2, 0, 0], "LeftShoulder": [0, 0, 6], "RightShoulder": [0, 0, -6], "Head": [3, 0, 0]},
  hL=H("crossR", off=(0.02, -0.02, 0.04), dir=(-0.8, 0.3, -0.35), curl=0.6, pole=(0.2, -1.0, 0.25)),
  hR=mir(H("crossR", off=(0.02, -0.02, 0.04), dir=(-0.8, 0.3, -0.35), curl=0.6, pole=(0.2, -1.0, 0.25))),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.0, atk=0.32, dec=0.32, cam="upper")
B("249", "body_direct", b={"Spine2": [2, 3, 0], "Head": [0, -3, 0]},
  hR=H("chestL", off=(-0.05, -0.06, 0.2), dir=(0.35, 0.9, 0.2), curl=0.35, pole=(-0.8, -1.0, 0.1)),
  o=[O("RightForeArm", [0, 1, 0], 14, 2, "abs")], dur=1.7, atk=0.24, dec=0.3, cam="upper")
B("251", "body_direct", b={"Spine2": [2, 0, 0], "Head": [2, 0, 0]},
  hL=H("waistL", off=(0.14, 0.05, 0.1), dir=(-0.2, -0.1, 0.95), curl=0.2, tw=-150, pole=(1, -0.7, -0.1)),
  hR=mir(H("waistL", off=(0.14, 0.05, 0.1), dir=(-0.2, -0.1, 0.95), curl=0.2, tw=-150, pole=(1, -0.7, -0.1))),
  o=[O("hL", [0.0, 0.02, 0.0], 1, 2), O("hR", [0.0, 0.02, 0.0], 1, 2)], dur=2.0, atk=0.3, dec=0.32, cam="upper")
X("250", "다른 사람이 내 팔에 팔짱을 끼는 동작 — 상대방이 필요함")
X("252", "닭살(피부 반응)은 재질·셰이더로 표현 불가")
X("253", "체모가 없어 곤두선 털은 표현 불가")
X("254", "땀·피부 광택은 표현 불가")
X("255", "상처·흉터(영구 특징)는 표현 불가")
X("256", "주사 자국(영구 특징)은 표현 불가")

# ── 손 257~325 ──
X("257", "굳은살·상처 등 손의 외형(영구 특징)은 표현 불가")
X("258", "관리된 손(피부·손톱 상태)은 외형 특징 — 모션 아님")
X("259", "상대와의 접촉 횟수 — 상호작용·시간 관찰이 필요함")
X("260", "상대를 만지는 방식 — 상대방이 필요함")
X("261", "관계·지위 맥락의 접촉 — 상호작용이 필요함")
B("262", "body_partial", note="상대·맥락 없음 — 두 손으로 크게 맞잡는 악수 자세만",
  b={"Spine2": [5, -5, 0], "Head": [2, 4, 0], "LeftShoulder": [0, 0, 4]},
  hR=H("chestL", off=(-0.1, 0.04, 0.32), dir=(0.1, 0.35, 0.92), curl=0.6, pinch=0.2, tw=-20, pole=(-0.9, -1.0, 0.05)),
  hL=rx("oppArmR", curl=0.55, off=(0.14, 0.02, 0.08), dir=(-0.55, 0.4, 0.7)),
  o=[O("hR", [0.0, 0.02, 0.06], 1, 2, "abs"), O("hL", [0.0, 0.02, 0.04], 1, 2, "abs")],
  dur=1.9, atk=0.26, dec=0.3, cam="upper")
B("263", "body_direct", b={"Spine2": [-3, 0, 0], "Spine1": [-2, 0, 0], "Head": [0, 0, 0]},
  hL=touch("hipL", curl=0.45, tw=25), hR=rtouch("hipL", curl=0.45, tw=25),
  o=[O("Spine2", [1, 0, 0], 1.2, 2), O("hL", [0.0, 0.006, 0.0], 1, 2)], dur=2.2, atk=0.32, dec=0.32, cam="upper")
B("264", "body_direct", b={"Spine2": [2, 0, 0], "Head": [0, 5, -2]},
  hL=touch("hipL", curl=0.5, tw=-35, off=(0.0, 0.0, 0.04), dir=(-0.4, -0.5, 0.75)), hR=rtouch("hipL", curl=0.5, tw=-35, off=(0.0, 0.0, 0.04), dir=(-0.4, -0.5, 0.75)),
  o=[O("Head", [0, 1, 0], 5, 2)], dur=2.1, atk=0.3, dec=0.32, cam="upper")
B("265", "body_partial", note="테이블 없음 — 손을 넓게 펴 손바닥을 아래로 누르는 자세만",
  b={"Spine2": [5, 0, 0], "Spine1": [3, 0, 0], "Head": [4, 0, 0]},
  hL=H("waistL", off=(0.1, -0.02, 0.22), dir=(-0.25, -0.1, 0.96), curl=0.05, tw=80, pole=(1, -0.5, 0.0)),
  hR=mir(H("waistL", off=(0.1, -0.02, 0.22), dir=(-0.25, -0.1, 0.96), curl=0.05, tw=80, pole=(1, -0.5, 0.0))),
  o=[O("hL", [0.0, 0.0, 0.02], 1, 2), O("hR", [0.0, 0.0, 0.02], 1, 2, "abs")], dur=2.2, atk=0.3, dec=0.32, cam="hands")
B("266", "body_partial", note="테이블 없음 — 팔을 갑자기 아래로 떨어뜨리는 동작만",
  b={"Spine2": [3, 0, 0], "Head": [2, 0, 0], "LeftArm": [0, 0, 10], "RightArm": [0, 0, -10]},
  o=[O("LeftArm", [0, 0, 1], -9, 1, "abs"), O("RightArm", [0, 0, 1], 9, 1, "abs")],
  dur=1.2, atk=0.18, dec=0.32, cam="upper")
B("267", "body_partial", note="물건 없음 — 양손을 비비거나 만지작거리는 동작만",
  b={"Spine2": [4, 0, 0], "Head": [6, 0, 0], "Neck": [3, 0, 0]},
  hL=H("waistL", off=(0.08, -0.02, 0.2), dir=(-0.8, 0.35, 0.45), curl=0.55, pole=(0.8, -1.0, 0.1)),
  hR=mir(H("waistL", off=(0.08, -0.02, 0.2), dir=(-0.8, 0.35, 0.45), curl=0.55, pole=(0.8, -1.0, 0.1))),
  o=[O("hL", [0.015, 0.0, 0.03], 1, 3), O("hR", [-0.015, 0.0, -0.03], 1, 3)], dur=2.0, atk=0.28, dec=0.32, cam="hands")
B("268", "body_partial", note="물건·테이블 없음 — 손으로 물건을 밀어 놓는 듯한 동작만",
  b={"Spine2": [3, -4, 0], "Head": [4, 3, 0]},
  hR=H("waistL", off=(-0.02, 0.02, 0.26), dir=(0.0, -0.15, 0.95), curl=0.25, tw=75, pole=(-0.8, -0.8, 0.1)),
  o=[O("hR", [(0.0), -0.14, 0.0], 1, 1, "sin"), O("Spine2", [0, 1, 0], 3, 1)], dur=1.8, atk=0.3, dec=0.32, cam="hands")
B("269", "body_direct", b={"Spine2": [4, 0, 0], "Head": [2, 0, 0], "Neck": [1, 0, 0]},
  hL=H("waistL", off=(0.06, 0.08, 0.2), dir=(-0.3, 0.55, 0.75), curl=0.15, pinch=0.75, pole=(1, -0.9, 0.05)),
  hR=mir(H("waistL", off=(0.06, 0.08, 0.2), dir=(-0.3, 0.55, 0.75), curl=0.15, pinch=0.75, pole=(1, -0.9, 0.05))),
  o=[O("hL", [0.0, 0.008, 0.0], 1, 2), O("hR", [0.0, 0.008, 0.0], 1, 2)], dur=2.3, atk=0.32, dec=0.32, cam="hands")
B("270", "body_direct", b={"Spine2": [5, 0, 0], "Head": [3, 0, -2]},
  hL=H("waistL", off=(0.1, 0.05, 0.18), dir=(-0.86, 0.45, 0.2), curl=0.75, pt=True, pole=(1, -0.9, 0.0)),
  hR=mir(H("waistL", off=(0.1, 0.05, 0.18), dir=(-0.86, 0.45, 0.2), curl=0.75, pt=True, pole=(1, -0.9, 0.0))),
  o=[O("hL", [0.0, 0.012, 0.0], 1, 3, "abs"), O("hR", [0.0, 0.012, 0.0], 1, 3, "abs")], dur=2.1, atk=0.3, dec=0.32, cam="hands")
B("271", "body_direct", b={"Spine2": [3, 0, 0], "Head": [2, 0, 0]},
  hL=H("waistL", off=(0.09, 0.04, 0.2), dir=(-0.75, -0.25, 0.6), curl=0.25, pole=(1, -0.8, 0.0)),
  hR=mir(H("waistL", off=(0.09, 0.04, 0.2), dir=(-0.75, -0.25, 0.6), curl=0.25, pole=(1, -0.8, 0.0))),
  o=[O("hL", [0.0, 0.01, 0.0], 1, 2), O("hR", [0.0, 0.01, 0.0], 1, 2, "abs")], dur=1.9, atk=0.28, dec=0.32, cam="hands")
B("272", "body_direct", b={"Spine2": [2, 0, 0], "Head": [3, 0, 0]},
  hL=H("waistL", off=(0.14, 0.06, 0.16), dir=(0.05, -0.15, 0.99), curl=0.1, tw=-85, pole=(1, -0.8, 0.05)),
  hR=mir(H("waistL", off=(0.14, 0.06, 0.16), dir=(0.05, -0.15, 0.99), curl=0.1, tw=-85, pole=(1, -0.8, 0.05))),
  o=[O("hL", [0.0, 0.015, 0.0], 1, 2), O("hR", [0.0, 0.015, 0.0], 1, 2)], dur=2.1, atk=0.3, dec=0.32, cam="hands")
B("273", "body_direct", b={"Spine2": [3, 0, 0], "Head": [2, 0, 0]},
  hL=H("waistL", off=(0.1, 0.04, 0.2), dir=(-0.2, -0.45, 0.87), curl=0.2, tw=80, pole=(1, -0.8, 0.0)),
  hR=mir(H("waistL", off=(0.1, 0.04, 0.2), dir=(-0.2, -0.45, 0.87), curl=0.2, tw=80, pole=(1, -0.8, 0.0))),
  o=[O("hL", [0.0, -0.012, 0.0], 1, 2), O("hR", [0.0, -0.012, 0.0], 1, 2, "abs")], dur=2.0, atk=0.3, dec=0.32, cam="hands")
B("274", "body_direct", b={"Spine2": [5, 0, 0], "Head": [4, 0, 0], "Neck": [2, 0, 0]},
  hR=H("waistL", off=(0.02, 0.04, 0.26), dir=(0.1, -0.6, 0.8), curl=0.02, tw=80, pole=(-0.9, -0.8, 0.05)),
  o=[O("hR", [0.0, -0.03, 0.0], 1, 2, "abs")], dur=1.7, atk=0.24, dec=0.3, cam="hands")
B("275", "body_partial", note="거짓말 단서로서의 해석은 불가 — 팔을 몸에 붙이고 손짓 없이 있는 자세만",
  b={"Spine2": [1, 0, 0], "LeftArm": [0, 3, 5], "RightArm": [0, -3, -5], "LeftForeArm": [0, 3, 0], "RightForeArm": [0, -3, 0]},
  o=[O("Spine2", [1, 0, 0], 1, 2)], dur=2.2, atk=0.34, dec=0.34, cam="upper")
B("276", "body_direct", b={"Spine2": [5, 0, 0], "Head": [7, 0, 0], "Neck": [3, 0, 0], "LeftShoulder": [0, 0, 6], "RightShoulder": [0, 0, -6]},
  hL=H("waistL", off=(0.04, 0.02, 0.22), dir=(-0.82, 0.45, 0.3), curl=0.95, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.04, 0.02, 0.22), dir=(-0.82, 0.45, 0.3), curl=0.95, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.0, 0.012, 0.0], 1, 4, "abs"), O("hR", [0.0, 0.012, 0.0], 1, 4, "abs")], dur=2.2, atk=0.3, dec=0.32, cam="hands")
B("277", "body_direct", b={"Spine2": [4, 0, 0], "Head": [6, 0, 3]},
  hL=H("waistL", off=(0.08, 0.0, 0.2), dir=(-0.8, 0.2, 0.45), curl=0.6, pole=(0.9, -0.9, 0.05)),
  hR=mir(H("waistL", off=(0.08, 0.0, 0.2), dir=(-0.8, 0.2, 0.45), curl=0.55, pole=(0.9, -0.9, 0.05))),
  o=[O("hR", [0.02, 0.02, 0.0], 1, 3, "abs"), O("hL", [0.0, 0.01, 0.0], 1, 3)], dur=2.0, atk=0.28, dec=0.32, cam="hands")
B("278", "body_direct", b={"Spine2": [3, 0, 0], "Head": [4, 0, 0], "LeftShoulder": [0, 0, 4], "RightShoulder": [0, 0, -4]},
  hL=H("waistL", off=(0.12, 0.03, 0.18), dir=(-0.3, -0.1, 0.95), curl=0.3, pole=(1, -0.8, 0.0)),
  hR=mir(H("waistL", off=(0.12, 0.03, 0.18), dir=(-0.3, -0.1, 0.95), curl=0.3, pole=(1, -0.8, 0.0))),
  o=[O("hL", [0.012, 0.006, 0.0], 1, 7), O("hR", [-0.012, 0.006, 0.0], 1, 7, "sin")], dur=2.0, atk=0.24, dec=0.3, cam="hands")
B("279", "body_partial", note="상대방 없음 — 손바닥을 앞으로 고정해 내미는 자세만",
  b={"Spine2": [4, 0, 0], "Head": [2, 0, 0]},
  hR=H("chestL", off=(-0.08, -0.02, 0.24), dir=(0.1, 0.75, 0.65), curl=0.1, tw=70, pole=(-0.8, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.04, 0.0], 1, 1, "sin")], dur=2.0, atk=0.3, dec=0.32, cam="hands")
B("280", "body_direct", b={"Spine2": [2, -3, 0], "Head": [0, 3, 0], "Neck": [0, 2, 0]},
  hR=H("eyeL", off=(-0.06, -0.26, 0.26), dir=(0.05, 0.45, 0.9), curl=0.05, tw=80, pole=(-0.8, -1.0, 0.1)),
  o=[O("hR", [0.0, 0.05, 0.02], 1, 1, "abs")], dur=1.4, atk=0.2, dec=0.3, cam="head_touch")
B("281", "body_direct", b={"Head": [6, 5, -2], "Neck": [3, 3, -1], "Spine2": [3, 2, 0]},
  hR=rtouch("neckSideL", curl=0.5, off=(-0.04, -0.05, 0.02)),
  o=[O("Head", [1, 0, 0], 4, 2), O("hR", [0.0, 0.02, 0.0], 1, 2, "abs")], dur=1.8, atk=0.28, dec=0.32, cam="upper")
B("282", "body_direct", b={"Spine2": [3, 0, 0], "Head": [2, 0, 0]},
  hL=H("waistL", off=(0.04, 0.06, 0.22), dir=(-0.85, 0.4, 0.3), curl=0.95, pt=False, pinch=0.0, pole=(0.9, -1.0, 0.05), tw=0),
  hR=mir(H("waistL", off=(0.04, 0.06, 0.22), dir=(-0.85, 0.4, 0.3), curl=0.95, pole=(0.9, -1.0, 0.05))),
  o=[O("hL", [0.0, 0.012, 0.0], 1, 2), O("hR", [0.0, 0.012, 0.0], 1, 2, "abs")],
  dur=1.8, atk=0.28, dec=0.32, cam="hands")
B("283", "body_direct", b={"Spine2": [5, 0, 0], "Head": [7, 0, 0], "Neck": [3, 0, 0]},
  hL=H("waistL", off=(0.04, 0.02, 0.22), dir=(-0.85, 0.35, 0.3), curl=0.9, pole=(0.9, -0.9, 0.05)),
  hR=mir(H("waistL", off=(0.04, 0.02, 0.22), dir=(-0.85, 0.35, 0.3), curl=0.9, pole=(0.9, -0.9, 0.05))),
  o=[O("hL", [0.0, -0.012, 0.0], 1, 3, "abs"), O("hR", [0.0, -0.012, 0.0], 1, 3, "abs")], dur=1.9, atk=0.3, dec=0.32, cam="hands")
B("284", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 0], "Neck": [3, 0, 0], "LeftShoulder": [0, 0, 5], "RightShoulder": [0, 0, -5]},
  hL=H("waistL", off=(0.05, 0.06, 0.2), dir=(-0.8, 0.35, 0.4), curl=0.75, pinch=0.4, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.05, 0.06, 0.2), dir=(-0.8, 0.35, 0.4), curl=0.75, pinch=0.4, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.02, 0.0, 0.02], 1, 4), O("hR", [-0.02, 0.0, 0.02], 1, 4)], dur=2.0, atk=0.28, dec=0.32, cam="hands")
B("285", "body_direct", b={"Spine2": [4, 0, 0], "Head": [5, 0, 2]},
  hL=H("waistL", off=(0.06, 0.05, 0.21), dir=(-0.8, 0.4, 0.35), curl=0.8, pinch=0.3, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.06, 0.05, 0.21), dir=(-0.8, 0.4, 0.35), curl=0.8, pinch=0.3, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.018, 0.018, 0.0], 1, 3), O("hR", [-0.018, 0.018, 0.0], 1, 3)], dur=2.1, atk=0.28, dec=0.32, cam="hands")
B("286", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 0], "Neck": [3, 0, 0]},
  hL=H("waistL", off=(0.035, 0.06, 0.21), dir=(-0.88, 0.4, 0.25), curl=0.45, pinch=0.6, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.035, 0.06, 0.21), dir=(-0.88, 0.4, 0.25), curl=0.45, pinch=0.6, pole=(0.8, -1.0, 0.05))),
  o=[O("Head", [1, 0, 0], 2.5, 2)], dur=2.3, atk=0.34, dec=0.32, cam="hands")
B("287", "body_direct", b={"Spine2": [2, 0, 0], "Head": [1, 0, 0]},
  hL=H("waistL", off=(0.13, 0.04, 0.19), dir=(-0.82, 0.35, 0.45), curl=0.5, pinch=0.2, pt=True, pole=(0.9, -0.9, 0.05)),
  hR=mir(H("waistL", off=(0.13, 0.04, 0.19), dir=(-0.82, 0.35, 0.45), curl=0.5, pinch=0.2, pt=True, pole=(0.9, -0.9, 0.05))),
  o=[O("hL", [0.02, 0.0, 0.0], 1, 2), O("hR", [-0.02, 0.0, 0.0], 1, 2, "abs")], dur=2.0, atk=0.3, dec=0.32, cam="hands")
B("288", "body_direct", b={"Spine2": [6, 0, 0], "Head": [8, 0, 0], "Neck": [4, 0, 0], "LeftShoulder": [0, 0, 6], "RightShoulder": [0, 0, -6]},
  hL=H("waistL", off=(0.04, 0.02, 0.2), dir=(-0.88, 0.3, 0.35), curl=0.98, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.04, 0.02, 0.2), dir=(-0.88, 0.3, 0.35), curl=0.98, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.0, -0.01, 0.0], 1, 3, "abs"), O("hR", [0.0, -0.01, 0.0], 1, 3, "abs")], dur=2.1, atk=0.3, dec=0.32, cam="hands")
B("289", "body_partial", note="옷깃·벨트 소품 없음 — 양 엄지를 세워 허리·옷깃 쪽에 걸치는 자세만",
  b={"Spine2": [-4, 0, 0], "Spine1": [-2, 0, 0], "Head": [-2, 0, 0]},
  hL=H("waistL", off=(0.02, 0.02, 0.04), dir=(-0.15, 0.72, 0.45), curl=0.9, pole=(1, -0.2, -0.5)),
  hR=mir(H("waistL", off=(0.02, 0.02, 0.04), dir=(-0.15, 0.72, 0.45), curl=0.9, pole=(1, -0.2, -0.5))),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.2, atk=0.32, dec=0.32, cam="upper")
B("290", "body_direct", b={"Spine2": [2, 0, 0], "Head": [1, 0, 0]},
  hR=H("waistL", off=(-0.02, 0.1, 0.24), dir=(0.15, 0.9, 0.3), curl=0.98, pole=(-0.9, -1.0, 0.05), tw=0),
  o=[O("hR", [0.0, 0.02, 0.0], 1, 2, "abs")], dur=1.6, atk=0.24, dec=0.3, cam="hands")
B("291", "body_direct", b={"Spine2": [2, 0, 0], "Head": [3, 0, 2]},
  hL=touch("oppArmR", curl=0.35, off=(0.05, -0.02, 0.03)),
  o=[O("hL", [0.0, 0.04, 0.0], 1, 3), O("Head", [1, 0, 0], 2, 2)], dur=2.0, atk=0.28, dec=0.32, cam="upper")
X("292", "상대의 접촉에 응답하는 것 — 상대방이 필요함")
B("293", "body_partial", note="의자·테이블 없음 — 손으로 허리 높이 가장자리를 짚고 기대는 자세만",
  b={"Spine2": [8, 4, 0], "Spine1": [4, 2, 0], "Head": [3, -3, 0], "Spine": [4, 0, 0]},
  hR=H("waistL", off=(-0.04, -0.06, 0.22), dir=(0.0, -0.75, 0.6), curl=0.4, pole=(-0.9, -0.6, -0.1)),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.3, atk=0.36, dec=0.32, cam="upper")
B("294", "body_partial", note="물건·옷감 없음 — 자기 팔을 움켜쥐는 동작만",
  b={"Spine2": [4, 0, 0], "Head": [5, 0, 0]},
  hL=touch("oppArmR", curl=0.95, off=(0.04, -0.01, 0.035)), hR=mir(touch("oppArmR", curl=0.3, off=(0.1, 0.06, 0.06))),
  o=[O("hL", [0.0, 0.008, 0.0], 1, 4, "abs")], dur=2.0, atk=0.28, dec=0.32, cam="upper")
B("295", "body_direct", b={"Spine2": [2, -4, 0], "Head": [0, 4, -2]},
  hR=H("chestL", off=(-0.08, 0.02, 0.22), dir=(0.4, 0.9, 0.1), curl=0.1, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.06, 0.0], 1, 3, "abs"), O("RightForeArm", [0, 1, 0], 8, 3, "abs")],
  dur=1.7, atk=0.22, dec=0.3, cam="upper")
B("296", "body_direct", b={"Spine2": [2, 0, 0], "Head": [1, 0, 0]},
  hR=H("waistL", off=(-0.02, 0.06, 0.24), dir=(0.1, 0.85, 0.4), curl=0.98, pt=True, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.015, 0.0], 1, 2, "abs")],
  dur=1.5, atk=0.24, dec=0.3, cam="hands")
B("297", "body_direct", b={"Spine2": [3, 3, 0], "Head": [0, -4, 0], "Neck": [0, -2, 0]},
  hR=H("chestL", off=(-0.06, 0.02, 0.26), dir=(0.2, 0.92, 0.25), curl=0.95, pt=True, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.02, 0.03], 1, 2, "abs")], dur=1.4, atk=0.22, dec=0.3, cam="upper")
B("298", "body_direct", b={"Spine2": [6, 4, 0], "Spine1": [3, 2, 0], "Head": [2, -4, 0]},
  hR=H("chestL", off=(-0.05, -0.02, 0.3), dir=(0.1, 0.85, 0.45), curl=0.95, pt=True, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.0, -0.09], 1, 2, "abs"), O("Spine2", [1, 0, 0], 2, 2, "abs")],
  dur=1.4, atk=0.2, dec=0.3, cam="upper")
B("299", "body_direct", b={"Spine2": [3, -3, 0], "Head": [0, 5, 0]},
  hR=H("chestL", off=(-0.1, 0.12, 0.24), dir=(0.3, 0.9, 0.2), curl=0.9, pt=True, pole=(-1.0, -0.8, 0.05)),
  o=[O("hR", [0.08, -0.1, 0.0], 1, 3), O("hR", [0.0, 0.02, 0.0], 1, 3, "abs")],
  dur=1.8, atk=0.22, dec=0.3, cam="upper")
B("300", "body_direct", b={"Spine2": [5, 0, 0], "Spine1": [3, 0, 0], "Head": [3, 0, 0]},
  hL=H("chestL", off=(0.0, -0.02, 0.3), dir=(-0.35, 0.8, 0.45), curl=0.05, tw=70, pole=(0.9, -1.0, 0.05)),
  hR=mir(H("chestL", off=(0.0, -0.02, 0.3), dir=(-0.35, 0.8, 0.45), curl=0.05, tw=70, pole=(0.9, -1.0, 0.05))),
  o=[O("hL", [0.0, 0.0, 0.11], 1, 1, "sin"), O("hR", [0.0, 0.0, 0.11], 1, 1, "sin"), O("Spine2", [1, 0, 0], 2, 1)],
  dur=1.4, atk=0.2, dec=0.3, cam="upper")
B("301", "body_partial", note="손톱 세부 없음 — 입 앞에 손을 대고 손가락을 오므리는 동작만",
  b={"Head": [5, 0, 0], "Neck": [2, 0, 0]},
  hR=rtouch("mouth", curl=0.95, pt=True, off=(-0.02, -0.075, 0.07)),
  o=[O("hR", [0.0, 0.018, 0.0], 1, 4, "abs"), O("Head", [1, 0, 0], 2, 3)], dur=2.0, atk=0.26, dec=0.3, cam="head_touch")
B("302", "body_direct", b={"Spine2": [5, 0, 0], "Head": [5, 0, 2], "Neck": [2, 0, 0]},
  hR=H("waistL", off=(0.02, 0.02, 0.24), dir=(0.15, -0.65, 0.75), curl=0.55, pt=True, pole=(-0.9, -0.9, 0.05)),
  o=[O("hR", [0.0, 0.035, 0.0], 1, 5, "abs"), O("hR", [0.0, 0.0, 0.02], 1, 5, "abs")],
  dur=1.8, atk=0.22, dec=0.3, cam="hands")
B("303", "body_direct", b={"Spine2": [1, 0, 0]},
  hL=touch("pocketL", curl=0.8, off=(0.01, 0.0, 0.0), dir=(-0.1, -0.85, 0.35)), hR=rtouch("pocketL", curl=0.8, off=(0.01, 0.0, 0.0), dir=(-0.1, -0.85, 0.35)),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.3, atk=0.36, dec=0.32, cam="upper")
B("304", "body_direct", b={"Spine2": [7, 0, 0], "Spine1": [4, 0, 0], "Head": [7, 0, 0], "Neck": [3, 0, 0]},
  hL=H("waistL", off=(0.04, 0.04, 0.21), dir=(-0.85, 0.4, 0.3), curl=0.98, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.04, 0.04, 0.21), dir=(-0.85, 0.4, 0.3), curl=0.98, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.03, 0.02, 0.0], 1, 4), O("hR", [-0.03, 0.02, 0.0], 1, 4)], dur=2.1, atk=0.26, dec=0.32, cam="hands")
B("305", "body_direct", b={"Spine2": [3, 0, 0], "Head": [3, 0, 0]},
  hL=H("waistL", off=(0.12, 0.02, 0.16), dir=(-0.35, -0.2, 0.9), curl=1.0, pole=(1, -0.8, 0.0)),
  hR=mir(H("waistL", off=(0.12, 0.02, 0.16), dir=(-0.35, -0.2, 0.9), curl=1.0, pole=(1, -0.8, 0.0))),
  o=[O("hL", [0.0, 0.0, 0.012], 1, 5, "abs"), O("hR", [0.0, 0.0, 0.012], 1, 5, "abs")], dur=1.7, atk=0.22, dec=0.3, cam="hands")
B("306", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 0], "Neck": [3, 0, 0]},
  hL=H("waistL", off=(0.05, 0.06, 0.22), dir=(-0.75, 0.15, -0.25), curl=0.2, pole=(0.8, -1.0, 0.1)),
  hR=mir(H("waistL", off=(0.05, 0.06, 0.22), dir=(-0.75, 0.15, -0.25), curl=0.2, pole=(0.8, -1.0, 0.1))),
  o=[O("hL", [0.03, 0.03, 0.0], 1, 6, "abs"), O("hR", [-0.03, 0.03, 0.0], 1, 6, "abs")], dur=2.2, atk=0.26, dec=0.32, cam="hands")
B("307", "body_direct", b={"Spine2": [6, 0, 0], "Head": [8, 0, 0], "Neck": [4, 0, 0]},
  hL=H("waistL", off=(0.03, 0.07, 0.21), dir=(-0.8, 0.45, 0.3), curl=0.55, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.03, 0.07, 0.21), dir=(-0.8, 0.45, 0.3), curl=0.55, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.015, 0.025, 0.0], 1, 5), O("hR", [-0.015, 0.025, 0.0], 1, 5)], dur=2.2, atk=0.26, dec=0.32, cam="hands")
B("308", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 0]},
  hL=H("waistL", off=(0.04, 0.07, 0.21), dir=(-0.85, 0.4, 0.3), curl=0.9, pinch=0.5, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.04, 0.07, 0.21), dir=(-0.85, 0.4, 0.3), curl=0.9, pinch=0.5, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.0, 0.015, 0.0], 1, 2, "sin"), O("hR", [0.0, 0.015, 0.0], 1, 2, "sin")],
  dur=2.0, atk=0.28, dec=0.32, cam="hands")
B("309", "body_partial", note="관절 소리 없음 — 깍지 낀 손가락을 꺾어 펴는 동작만",
  b={"Spine2": [4, 0, 0], "Head": [5, 0, 0]},
  hL=H("waistL", off=(0.05, 0.07, 0.21), dir=(-0.85, 0.4, 0.3), curl=0.85, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.05, 0.07, 0.21), dir=(-0.85, 0.4, 0.3), curl=0.85, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.0, 0.025, 0.02], 1, 3, "abs"), O("hR", [0.0, 0.025, 0.02], 1, 3, "abs")], dur=1.8, atk=0.24, dec=0.3, cam="hands")
B("310", "body_partial", note="관절 소리 없음 — 깍지 낀 손을 앞으로 펴 당기는 동작만",
  b={"Spine2": [5, 0, 0], "Head": [5, 0, 0]},
  hL=H("waistL", off=(0.03, 0.05, 0.22), dir=(-0.15, 0.2, 0.95), curl=0.85, pole=(0.8, -1.0, 0.0)),
  hR=mir(H("waistL", off=(0.03, 0.05, 0.22), dir=(-0.15, 0.2, 0.95), curl=0.85, pole=(0.8, -1.0, 0.0))),
  o=[O("hL", [0.0, 0.02, 0.06], 1, 2, "sin"), O("hR", [0.0, 0.02, 0.06], 1, 2, "sin")], dur=1.7, atk=0.24, dec=0.3, cam="hands")
B("311", "body_direct", b={"Spine2": [4, -4, 2], "Head": [4, 2, 0]},
  hR=rtouch("thighSideL", curl=0.35, off=(0.03, 0.0, 0.03)),
  o=[O("hR", [0.0, 0.035, 0.0], 1, 5, "abs"), O("Head", [1, 0, 0], 2, 4, "abs")],
  dur=1.8, atk=0.22, dec=0.3, cam="upper")
B("312", "body_partial", note="머리카락 없음 — 옷깃·어깨를 매만지는 동작만",
  b={"Spine2": [2, 0, 0], "Head": [2, 0, -4], "Neck": [1, 0, -2]},
  hL=touch("collarL", curl=0.4, off=(0.05, -0.02, 0.055)), hR=rx("oppShoulderL", curl=0.4, off=(-0.03, 0.02, 0.05)),
  o=[O("hL", [0.0, 0.04, 0.0], 1, 2), O("hR", [0.0, -0.03, 0.0], 1, 2)], dur=2.1, atk=0.28, dec=0.32, cam="upper")
B("313", "body_partial", note="보푸라기 없음 — 어깨·옷깃을 집어 떼는 듯한 동작만",
  b={"Spine2": [3, 4, 0], "Head": [8, -4, 0], "Neck": [4, -2, 0]},
  hR=rx("oppShoulderL", pinch=0.9, curl=0.6, off=(-0.02, 0.0, 0.055)),
  o=[O("hR", [0.0, 0.02, 0.05], 1, 3, "abs")], dur=1.9, atk=0.24, dec=0.3, cam="upper")
B("314", "body_direct", b={"Spine2": [-3, 0, 0], "LeftShoulder": [0, 0, 5], "RightShoulder": [0, 0, -5], "Head": [0, 0, 0]},
  hL=touch("thighL", curl=0.3, pole=(1, 0.05, -0.1)), hR=rtouch("thighL", curl=0.3, pole=(1, 0.05, -0.1)),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.3, atk=0.34, dec=0.32, cam="upper")
B("315", "body_partial", note="손톱 소리 없음 — 손가락으로 손톱을 튕기는 동작만",
  b={"Spine2": [3, 0, 0], "Head": [5, 0, 0]},
  hR=H("waistL", off=(-0.02, 0.05, 0.22), dir=(0.15, 0.7, 0.6), curl=0.45, pinch=0.4, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.025, 0.015, 0.0], 1, 4, "abs")], dur=1.6, atk=0.2, dec=0.3, cam="hands")
B("316", "body_partial", note="상대 손 없음 — 오른손을 내밀어 맞잡는 자세만",
  b={"Spine2": [4, -4, 0], "Head": [2, 3, 0]},
  hR=H("chestL", off=(-0.1, 0.05, 0.3), dir=(0.1, 0.35, 0.92), curl=0.55, pinch=0.2, tw=-20, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.02, 0.07], 1, 2, "abs")], dur=1.7, atk=0.24, dec=0.3, cam="upper")
B("317", "body_partial", note="상대 팔 없음 — 양손으로 아래팔을 감싸 쥐는 자세만",
  b={"Spine2": [6, -5, 0], "Head": [5, 3, 0], "Neck": [2, 2, 0]},
  hR=H("chestL", off=(-0.08, -0.02, 0.3), dir=(0.15, 0.55, 0.8), curl=0.7, pole=(-0.9, -1.0, 0.05)),
  hL=touch("oppArmR", curl=0.7, off=(0.09, 0.02, 0.05)),
  o=[O("hR", [0.0, 0.02, 0.0], 1, 2, "abs")], dur=1.9, atk=0.28, dec=0.32, cam="upper")
B("318", "body_direct", b={"Head": [8, 0, 0], "Neck": [3, 0, 0], "Spine2": [4, 0, 0]},
  hL=H("throat", off=(0.05, -0.17, 0.07), dir=(-0.55, 0.82, 0.1), curl=0.05, pole=(0.9, -0.8, 0.05)),
  hR=mir(H("throat", off=(0.05, -0.17, 0.07), dir=(-0.55, 0.82, 0.1), curl=0.05, pole=(0.9, -0.8, 0.05))),
  o=[O("Head", [1, 0, 0], 1.5, 2)], dur=2.1, atk=0.34, dec=0.32, cam="upper")
B("319", "body_partial", note="상대 손 없음 — 손을 내밀어 맞잡을 듯 뻗은 자세만",
  b={"Spine2": [3, 4, 0], "Head": [1, -3, 0]},
  hL=H("chestL", off=(0.12, -0.02, 0.32), dir=(-0.1, 0.25, 0.96), curl=0.4, pinch=0.3, tw=20, pole=(0.9, -1.0, 0.05)),
  o=[O("hL", [0.0, 0.03, 0.06], 1, 2, "abs")], dur=1.8, atk=0.26, dec=0.3, cam="upper")
B("320", "body_direct", b={"Spine2": [3, 0, 0], "Head": [2, 0, 0]},
  hR=H("chestL", off=(-0.1, 0.08, 0.26), dir=(0.2, 0.7, 0.5), curl=0.9, pinch=0.8, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.02, 0.02], 1, 2, "abs"), O("Head", [1, 0, 0], 2, 2)], dur=1.7, atk=0.24, dec=0.3, cam="upper")
B("321", "body_direct", b={"Spine2": [2, -3, 0], "Head": [0, 3, 0]},
  hR=H("chestL", off=(-0.14, 0.06, 0.36), dir=(0.25, 0.9, 0.2), curl=0.95, pinch=0.85, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.0, 0.03, 0.05], 1, 2, "abs")], dur=1.5, atk=0.22, dec=0.3, cam="upper")
B("322", "body_partial", note="반지 없음 — 손가락을 돌리는 동작만",
  b={"Spine2": [4, 0, 0], "Head": [5, 0, 0]},
  hL=H("waistL", off=(0.06, 0.02, 0.19), dir=(-0.78, 0.35, 0.5), curl=0.55, pinch=0.55, pole=(0.8, -1.0, 0.05)),
  hR=mir(H("waistL", off=(0.06, 0.02, 0.19), dir=(-0.78, 0.35, 0.5), curl=0.45, pinch=0.6, pole=(0.8, -1.0, 0.05))),
  o=[O("hL", [0.015, 0.012, 0.0], 1, 4), O("hR", [-0.015, 0.012, 0.0], 1, 4)], dur=2.1, atk=0.28, dec=0.32, cam="hands")
B("323", "body_partial", note="상대·물건 없음 — 손바닥으로 앞을 밀어내는 동작만",
  b={"Spine2": [5, 0, 0], "Head": [3, 0, 0]},
  hL=H("chestL", off=(0.1, -0.02, 0.3), dir=(-0.5, -0.25, 0.83), curl=0.15, tw=60, pole=(0.9, -1.0, 0.05)),
  hR=mir(H("chestL", off=(0.0, -0.04, 0.3), dir=(-0.5, -0.25, 0.83), curl=0.15, tw=60, pole=(0.9, -1.0, 0.05))),
  o=[O("hL", [0.0, 0.0, 0.08], 1, 1, "sin"), O("hR", [0.0, 0.0, 0.08], 1, 1, "sin")], dur=1.5, atk=0.22, dec=0.3, cam="upper")
B("324", "body_partial", note="상대 없음 — 내민 손을 거두며 손바닥 접촉을 피하는 동작만",
  b={"Spine2": [-2, 3, 0], "Head": [2, -3, 0]},
  hR=H("chestL", off=(-0.1, 0.04, 0.26), dir=(0.15, 0.5, 0.85), curl=0.55, tw=40, pole=(-0.9, -1.0, 0.05)),
  o=[O("hR", [0.05, -0.05, -0.08], 1, 1, "sin"), O("Spine2", [0, 1, 0], 2, 1)], dur=1.5, atk=0.22, dec=0.32, cam="upper")
B("325", "body_direct", b={"Head": [0, 0, 8], "Neck": [0, 0, 4], "Spine2": [2, 0, 5]},
  hL=H("headTop", off=(0.34, 0.2, 0.22), dir=(0.6, 0.7, 0.2), curl=0.6, pole=(1, -0.6, 0.1)),
  o=[O("hL", [0.02, 0.06, 0.0], 1, 5, "abs"), O("Head", [0, 0, 1], 5, 3)], dur=2.2, atk=0.22, dec=0.3, cam="upper")

# ── 가슴·몸통 326~350 ──
B("326", "body_direct", b={"Spine2": [2, 0, 0], "LeftShoulder": [0, 0, 8], "RightShoulder": [0, 0, -8], "Head": [3, 0, 0]},
  o=[O("Spine2", [1, 0, 0], 3.5, 5), O("LeftShoulder", [0, 0, 1], 3, 5), O("RightShoulder", [0, 0, 1], 3, 5)],
  dur=2.4, atk=0.26, dec=0.3, cam="upper")
B("327", "body_direct", b={"Spine2": [4, 0, 0], "LeftShoulder": [0, 0, 9], "RightShoulder": [0, 0, -9], "Neck": [3, 0, 0], "Head": [4, 0, 0]},
  o=[O("Spine2", [1, 0, 0], 2.2, 8), O("LeftShoulder", [0, 0, 1], 2, 8)], dur=2.3, atk=0.24, dec=0.3, cam="upper")
B("328", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 0], "Neck": [3, 0, 0]},
  hR=rtouch("chestL", curl=0.25, off=(-0.01, 0.01, 0.085)),
  o=[O("hR", [0.0, 0.0, 0.02], 1, 3, "abs"), O("Spine2", [1, 0, 0], 2, 3)], dur=2.1, atk=0.28, dec=0.32, cam="upper")
B("329", "body_direct", b={"Head": [4, 6, 0], "Neck": [2, 3, 0], "Spine2": [2, 3, 0]},
  hR=rtouch("collarL", curl=0.3, off=(-0.02, -0.02, 0.055)),
  o=[O("hR", [0.035, 0.0, 0.0], 1, 3), O("hR", [0.0, 0.02, 0.0], 1, 3, "abs")], dur=2.0, atk=0.26, dec=0.32, cam="upper")
B("330", "body_direct", b={"Spine2": [7, 0, 0], "Spine1": [4, 0, 0], "Head": [8, 0, 0], "Neck": [4, 0, 0]},
  hR=rtouch("chestL", curl=0.45, pt=False, off=(-0.01, 0.0, 0.075), dir=(0.45, 0.5, -0.55)),
  o=[O("hR", [0.0, 0.05, 0.0], 1, 4, "abs"), O("hR", [0.035, 0.0, 0.0], 1, 3, "abs")], dur=2.1, atk=0.24, dec=0.3, cam="upper")
B("331", "body_direct", b={"Spine2": [-2, 0, 0], "Head": [0, 0, 0]},
  hR=rtouch("chest", curl=0.15, off=(-0.01, 0.01, 0.08)),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.3, atk=0.34, dec=0.32, cam="upper")
B("332", "body_direct", b={"Head": [-4, 0, 0], "Neck": [-2, 0, 0], "Spine2": [-3, 0, 0], "LeftShoulder": [0, 0, 5], "RightShoulder": [0, 0, -5]},
  hR=rtouch("collarL", curl=0.8, off=(-0.02, -0.04, 0.06)),
  o=[O("hR", [0.0, 0.03, 0.0], 1, 3, "abs"), O("Spine2", [1, 0, 0], 2, 3)], dur=1.9, atk=0.24, dec=0.32, cam="upper")
B("333", "body_partial", note="지퍼 없음 — 가슴 앞 옷깃을 만지작거리는 동작만",
  b={"Spine2": [4, 0, 0], "Head": [7, 0, 0], "Neck": [3, 0, 0]},
  hR=rtouch("chest", curl=0.65, off=(-0.02, 0.0, 0.08)), hL=touch("chest", curl=0.65, off=(0.02, -0.04, 0.08)),
  o=[O("hR", [0.0, 0.02, 0.0], 1, 4, "abs"), O("hL", [0.0, 0.02, 0.0], 1, 4, "abs")], dur=2.0, atk=0.26, dec=0.32, cam="upper")
B("334", "body_direct", b={"Spine": [0, 0, -9], "Spine1": [0, 0, -7], "Spine2": [0, 0, -5], "Neck": [0, 0, 3], "Head": [0, -6, 4]},
  hips=[-0.04, -0.01, -0.02], o=[O("Spine2", [0, 0, 1], 2, 2)], dur=2.2, atk=0.32, dec=0.34, cam="upper")
B("335", "body_direct", b={"Spine2": [-12, 0, 0], "Spine1": [-8, 0, 0], "Spine": [-4, 0, 0], "Neck": [-3, 0, 0], "Head": [-4, 0, 0]},
  hips=[0, -0.04, -0.07], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.3, atk=0.36, dec=0.34, cam="upper")
B("336", "body_direct", b={"Spine2": [13, 0, 0], "Spine1": [9, 0, 0], "Spine": [5, 0, 0], "Neck": [-4, 0, 0], "Head": [-6, 0, 0]},
  hips=[0, -0.02, 0.05], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.2, atk=0.34, dec=0.32, cam="upper")
B("337", "body_direct", b={"Spine2": [0, -26, 0], "Spine1": [0, -16, 0], "Spine": [0, -8, 0], "Head": [0, 12, 0], "Neck": [0, 6, 0]},
  o=[O("Spine2", [0, 1, 0], 3, 2)], dur=2.2, atk=0.32, dec=0.34, cam="upper")
B("338", "body_direct", b={"Spine2": [-4, 3, 0], "Spine1": [-2, 2, 0], "Neck": [-1, 0, 0], "Head": [-2, 2, 0]},
  o=[O("Spine2", [1, 0, 0], 1.4, 2)], dur=2.2, atk=0.34, dec=0.32, cam="upper")
B("339", "body_direct", b={"Spine2": [8, 0, 0], "Spine1": [5, 0, 0], "Head": [6, 0, 0], "LeftShoulder": [0, 0, 6], "RightShoulder": [0, 0, -6]},
  hL=H("belly", off=(0.1, 0.03, 0.1), dir=(-0.85, 0.2, 0.4), curl=0.6, pole=(0.9, -0.9, 0.05)),
  hR=mir(H("belly", off=(0.1, 0.03, 0.1), dir=(-0.85, 0.2, 0.4), curl=0.6, pole=(0.9, -0.9, 0.05))),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.2, atk=0.32, dec=0.32, cam="upper")
B("340", "body_partial", note="상대 자세가 없어 — 한쪽으로 기울인 자세를 따라 하는 몸짓만",
  b={"Spine2": [2, 5, 6], "Spine1": [1, 3, 4], "Head": [0, -4, -8], "Neck": [0, -2, -4]},
  o=[O("Spine2", [0, 0, 1], 3, 2)], dur=2.2, atk=0.32, dec=0.34, cam="upper")
B("341", "body_direct", b={"Spine2": [-6, 0, 0], "Spine1": [-4, 0, 0], "Neck": [-2, 0, 0], "Head": [-2, 0, 0], "LeftShoulder": [0, 0, 10], "RightShoulder": [0, 0, -10]},
  hips=[0, -0.05, -0.03], o=[O("Spine2", [1, 0, 0], 0.8, 3)], dur=2.3, atk=0.34, dec=0.34, cam="upper")
B("342", "body_partial", note="의자 팔걸이 없음 — 양손으로 양옆을 꽉 쥐고 어깨를 올린 자세만",
  b={"LeftShoulder": [0, 0, 17], "RightShoulder": [0, 0, -17], "Spine2": [-5, 0, 0], "Head": [2, 0, 0]},
  hL=H("hipL", off=(0.04, 0.06, 0.06), dir=(-0.2, -0.6, 0.75), curl=0.95, pole=(1, 0.1, -0.3)),
  hR=mir(H("hipL", off=(0.04, 0.06, 0.06), dir=(-0.2, -0.6, 0.75), curl=0.95, pole=(1, 0.1, -0.3))),
  o=[O("Spine2", [1, 0, 0], 2, 4), O("hL", [0.0, 0.005, 0.0], 1, 4)], dur=2.3, atk=0.28, dec=0.32, cam="upper")
B("343", "body_partial", note="의자 없음 — 상체와 골반을 뒤로 밀어내듯 기울이는 자세만",
  b={"Spine2": [-9, 0, 0], "Spine1": [-5, 0, 0], "Head": [-3, 0, 0]},
  hips=[0, -0.02, -0.12], o=[O("hips", [0, 0, 1], 0.04, 1, "sin")], dur=1.9, atk=0.3, dec=0.32, cam="full")
B("344", "body_direct", b={"Spine": [13, 0, 0], "Spine1": [11, 0, 0], "Spine2": [9, 0, 0], "Neck": [9, 0, 0], "Head": [6, 0, 0], "LeftShoulder": [0, 0, 9], "RightShoulder": [0, 0, -9]},
  hips=[0, -0.05, -0.04], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.4, atk=0.38, dec=0.32, cam="upper")
B("345", "body_direct", b={"Spine": [22, 0, 0], "Spine1": [18, 0, 0], "Spine2": [14, 0, 0], "Neck": [10, 0, 0], "Head": [12, 0, 0]},
  hL=touch("belly", curl=0.5, off=(0.05, 0.02, 0.09)), hR=rtouch("belly", curl=0.5, off=(0.05, 0.02, 0.09)),
  o=[O("Spine2", [1, 0, 0], 2.5, 3)], dur=2.3, atk=0.32, dec=0.32, cam="upper")
B("346", "body_direct", b={"Spine": [24, 0, 0], "Spine1": [20, 0, 0], "Spine2": [16, 0, 0], "Neck": [12, 0, 0], "Head": [14, 0, 0],
  "LeftUpLeg": [-88, 0, 8], "RightUpLeg": [-88, 0, -8], "LeftLeg": [104, 0, 0], "RightLeg": [104, 0, 0]},
  hips=[0, -0.38, -0.06], hL=touch("kneeL", curl=0.4, off=(0.04, 0.05, 0.02)), hR=rtouch("kneeL", curl=0.4, off=(0.04, 0.05, 0.02)),
  o=[O("Spine2", [1, 0, 0], 2, 3)], dur=2.6, atk=0.36, dec=0.32, cam="full")
B("347", "body_direct", b={"LeftShoulder": [0, 0, 16], "RightShoulder": [0, 0, -16], "Spine2": [8, 0, 0], "Spine1": [4, 0, 0], "Head": [8, 0, 0], "Neck": [4, 0, 0]},
  hL=touch("oppArmR", curl=0.85, off=(0.01, 0.02, 0.045)), hR=rtouch("oppArmR", curl=0.85, off=(0.02, -0.05, 0.045)),
  o=[O("Spine2", [0, 0, 1], 1.5, 8), O("LeftShoulder", [0, 0, 1], 2.5, 8), O("RightShoulder", [0, 0, 1], -2.5, 8)],
  dur=2.4, atk=0.26, dec=0.3, cam="upper")
X("348", "옷차림(복식)이 전하는 메시지 — 의복 소품이 필요함")
B("349", "body_partial", note="임신 배 없음 — 배를 양손으로 감싸는 자세만",
  b={"Spine2": [6, 0, 0], "Head": [8, 0, 0], "Neck": [4, 0, 0]},
  hL=H("belly", off=(0.1, -0.05, 0.1), dir=(-0.8, -0.35, 0.45), curl=0.35, pole=(0.9, -0.9, 0.05)),
  hR=mir(H("belly", off=(0.1, -0.05, 0.1), dir=(-0.8, -0.35, 0.45), curl=0.35, pole=(0.9, -0.9, 0.05))),
  o=[O("hL", [0.0, 0.012, 0.0], 1, 2), O("hR", [0.0, 0.012, 0.0], 1, 2)], dur=2.4, atk=0.34, dec=0.32, cam="upper")
B("350", "body_direct", b={"Spine2": [5, 0, 0], "Head": [6, 0, 2], "Neck": [3, 0, 0]},
  hR=rtouch("belly", curl=0.25, off=(-0.01, 0.0, 0.08)),
  o=[O("hR", [0.045, 0.1, 0.0], 1, 3), O("Spine2", [1, 0, 0], 1.5, 3)], dur=2.3, atk=0.28, dec=0.32, cam="upper")

# ── 골반·엉덩이 351~360 ──
B("351", "body_direct", b={"Spine2": [0, 0, -5], "Spine1": [0, 0, -3], "Head": [0, 0, 6]},
  o=[O("hips", [1, 0, 0], 0.05, 2), O("Head", [0, 0, 1], 4, 2)], dur=2.0, atk=0.28, dec=0.32, cam="full")
B("352", "body_direct", b={"Spine2": [3, -4, 0], "Head": [4, 2, 0]},
  hL=touch("hipL", curl=0.35), o=[O("hL", [0.0, 0.03, 0.02], 1, 3), O("hips", [0, 1, 0], 0.02, 2)],
  dur=2.0, atk=0.28, dec=0.32, cam="upper")
B("353", "body_direct", b={"Spine2": [0, 6, 4], "Spine1": [0, 4, 2], "Head": [0, -6, -3]},
  o=[O("hips", [1, 0, 0], 0.06, 3), O("Spine2", [0, 1, 0], 5, 3), O("Head", [0, 1, 0], 4, 3)], dur=2.0, atk=0.26, dec=0.32, cam="full")
B("354", "body_direct", b={"Spine2": [0, -5, -4], "Head": [0, 5, 4], "Neck": [0, 3, 2]},
  o=[O("hips", [1, 0, 0], 0.085, 2), O("Spine2", [0, 0, 1], 4, 2), O("Head", [0, 0, 1], 3, 2)], dur=1.9, atk=0.26, dec=0.32, cam="full")
B("355", "body_direct", b={"Spine": [0, 0, 8], "Spine1": [0, 0, 5], "Spine2": [0, 0, 4], "Neck": [0, 0, -5], "Head": [0, 0, -7]},
  hips=[0.11, -0.03, 0.0], o=[O("hips", [0, 1, 0], 0.012, 2)], dur=2.2, atk=0.32, dec=0.32, cam="full")
B("356", "body_partial", note="성적 의미(맥락)는 표현 불가 — 한 손이 무릎 안쪽으로 내려가는 자세만",
  b={"Spine2": [8, 0, 0], "Spine1": [4, 0, 0], "Head": [6, 0, 0]},
  hR=rtouch("kneeL", curl=0.4, off=(0.05, 0.06, 0.03)), o=[O("hR", [0.0, 0.03, 0.0], 1, 2)],
  dur=1.9, atk=0.3, dec=0.32, cam="lower")
B("357", "body_direct", b={"Spine2": [10, 0, 0], "Spine1": [6, 0, 0], "Head": [8, 0, 0], "Neck": [5, 0, 0]},
  hL=H("groin", off=(0.02, -0.02, 0.04), dir=(-0.55, -0.6, 0.35), curl=0.6, pole=(0.8, -0.8, 0.1)),
  hR=mir(H("groin", off=(0.02, -0.02, 0.04), dir=(-0.55, -0.6, 0.35), curl=0.6, pole=(0.8, -0.8, 0.1))),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.0, atk=0.28, dec=0.32, cam="lower")
B("358", "body_direct", b={"Spine2": [8, 0, 0], "Head": [5, 0, 0]},
  hL=H("groin", off=(0.11, -0.02, 0.09), dir=(-0.9, -0.2, 0.25), curl=0.35, pole=(0.9, -0.8, 0.05)),
  hR=mir(H("groin", off=(0.11, -0.02, 0.09), dir=(-0.9, -0.2, 0.25), curl=0.35, pole=(0.9, -0.8, 0.05))),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.1, atk=0.3, dec=0.32, cam="lower")
B("359", "body_direct", b={"Spine2": [9, 0, 0], "Spine1": [5, 0, 0], "Head": [7, 0, 0]},
  hL=H("groin", off=(0.06, 0.0, 0.07), dir=(-0.7, -0.55, 0.3), curl=0.55, pole=(0.8, -0.8, 0.1)),
  hR=mir(H("groin", off=(0.03, -0.02, 0.06), dir=(-0.7, -0.55, 0.3), curl=0.55, pole=(0.8, -0.8, 0.1))),
  o=[O("hL", [0.0, 0.01, 0.0], 1, 2), O("hR", [0.0, 0.01, 0.0], 1, 2, "abs")], dur=2.0, atk=0.28, dec=0.32, cam="lower")
B("360", "body_direct", b={"Spine2": [-3, 0, 0], "Head": [0, 0, 0], "LeftUpLeg": [-6, 0, 16], "RightUpLeg": [-6, 0, -16], "LeftLeg": [10, 0, 0], "RightLeg": [10, 0, 0]},
  hips=[0, -0.07, 0], o=[O("LeftUpLeg", [0, 0, 1], 1.5, 2), O("RightUpLeg", [0, 0, 1], -1.5, 2)], dur=2.2, atk=0.34, dec=0.32, cam="lower")

# ── 다리 361~387 ──
B("361", "body_partial", note="상대와의 실제 거리 없음 — 몸을 뒤로 물리며 반보 물러서는 자세만",
  b={"Spine2": [-4, 0, 0], "Head": [2, 0, 0], "LeftUpLeg": [14, 0, 0], "RightUpLeg": [-10, 0, 0], "RightLeg": [14, 0, 0]},
  hips=[0, -0.02, -0.1], o=[O("hips", [0, 0, 1], 0.02, 1)], dur=2.0, atk=0.3, dec=0.32, cam="full")
B("362", "body_direct", b={"Spine2": [-5, 0, 0], "Head": [-2, 0, 0], "LeftUpLeg": [-4, 0, 22], "RightUpLeg": [-4, 0, -22]},
  hL=touch("thighL", curl=0.3, pole=(1, 0.1, -0.1)), hR=rtouch("thighL", curl=0.3, pole=(1, 0.1, -0.1)),
  hips=[0, -0.06, 0], o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.3, atk=0.34, dec=0.32, cam="full")
B("363", "body_partial", note="타인의 영역 없음 — 앞으로 다가가 다리를 벌리고 서는 자세만",
  b={"Spine2": [7, 0, 0], "Spine1": [4, 0, 0], "Head": [3, 0, 0], "LeftUpLeg": [-16, 0, 8], "LeftLeg": [14, 0, 0], "RightUpLeg": [6, 0, -6]},
  hips=[0, -0.04, 0.05], o=[O("Spine2", [1, 0, 0], 2, 2)], dur=2.0, atk=0.28, dec=0.32, cam="full")
B("364", "body_direct", b={"Spine2": [0, 0, 6], "Spine1": [0, 0, 4], "Head": [0, -8, -5], "Spine": [0, 0, 3]},
  hips=[0.07, -0.02, 0], o=[O("Spine2", [0, 0, 1], 1.5, 2)], dur=2.3, atk=0.34, dec=0.32, cam="full")
B("365", "body_direct", b={"Spine2": [-2, 4, 0], "Head": [0, -3, 0]},
  o=[O("LeftUpLeg", [1, 0, 0], 24, 2), O("RightUpLeg", [1, 0, 0], -24, 2), O("LeftLeg", [1, 0, 0], 16, 2, "abs"), O("RightLeg", [1, 0, 0], 16, 2, "abs"),
     O("LeftArm", [0, 1, 0], -14, 2), O("RightArm", [0, 1, 0], 14, 2)],
  hips=[0, 0.015, 0], dur=2.4, atk=0.2, dec=0.24, cam="full")
B("366", "body_direct", b={"Spine2": [4, 3, 0], "Head": [3, -2, 0]},
  o=[O("LeftUpLeg", [1, 0, 0], 32, 4), O("RightUpLeg", [1, 0, 0], -32, 4), O("LeftLeg", [1, 0, 0], 22, 4, "abs"), O("RightLeg", [1, 0, 0], 22, 4, "abs"),
     O("LeftArm", [0, 1, 0], -20, 4), O("RightArm", [0, 1, 0], 20, 4)],
  hips=[0, 0.02, 0], dur=2.2, atk=0.18, dec=0.22, cam="full")
B("367", "body_partial", note="의자 없음 — 앉은 자세만",
  b={"Spine2": [6, 0, 0], "Spine1": [4, 0, 0], "Head": [2, 0, 0], "LeftUpLeg": [-86, -6, 8], "RightUpLeg": [-86, 6, -8], "LeftLeg": [92, 0, 0], "RightLeg": [92, 0, 0], "LeftFoot": [-8, 0, 0], "RightFoot": [-8, 0, 0]},
  hips=[0, -0.36, -0.05], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.4, atk=0.36, dec=0.32, cam="full")
B("368", "body_direct", b={"Spine2": [4, 0, 0], "Head": [2, 0, 0], "LeftUpLeg": [-86, 0, -3], "RightUpLeg": [-86, 0, 3], "LeftLeg": [92, 0, 0], "RightLeg": [92, 0, 0]},
  hips=[0, -0.36, -0.05], o=[O("LeftUpLeg", [0, 0, 1], 1, 2)], dur=2.3, atk=0.34, dec=0.32, cam="full")
B("369", "body_direct", b={"Spine2": [-4, 0, 0], "Head": [0, 0, 0], "LeftUpLeg": [-84, -8, 17], "RightUpLeg": [-84, 8, -17], "LeftLeg": [90, 0, 0], "RightLeg": [90, 0, 0]},
  hips=[0, -0.37, -0.05], hL=touch("thighL", curl=0.2, pole=(1, 0.1, -0.1)), hR=rtouch("thighL", curl=0.2, pole=(1, 0.1, -0.1)),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.3, atk=0.34, dec=0.32, cam="full")
B("370", "body_direct", b={"Spine2": [3, 0, 0], "Head": [3, 0, 0], "LeftUpLeg": [-86, 0, -2], "RightUpLeg": [-86, 0, 2], "LeftLeg": [92, 0, 0], "RightLeg": [92, 0, 0], "LeftFoot": [14, 0, 0], "RightFoot": [14, 0, 0]},
  hips=[0, -0.36, -0.04], o=[O("LeftFoot", [1, 0, 0], 1.5, 2)], dur=2.3, atk=0.34, dec=0.32, cam="lower")
B("371", "body_partial", note="의자 없음 — 앉아서 한쪽 발목을 다른 쪽 다리 뒤로 거는 자세만",
  b={"Spine2": [-3, 0, 0], "Head": [0, 0, 0], "LeftUpLeg": [-86, 0, 6], "RightUpLeg": [-84, 0, -10], "LeftLeg": [92, 0, 0], "RightLeg": [64, 0, 0], "RightFoot": [22, 0, 0]},
  hips=[0, -0.36, -0.05], o=[O("RightLeg", [1, 0, 0], 2, 2)], dur=2.3, atk=0.34, dec=0.32, cam="lower")
B("372", "body_direct", b={"Spine2": [-9, 0, 0], "Spine1": [-6, 0, 0], "Head": [4, 0, 0], "LeftUpLeg": [-74, 0, 8], "RightUpLeg": [-74, 0, -8], "LeftLeg": [82, 0, 0], "RightLeg": [82, 0, 0]},
  hips=[0, -0.34, -0.06], hL=touch("kneeL", curl=0.55, off=(0.03, 0.05, 0.03)), hR=rtouch("kneeL", curl=0.55, off=(0.03, 0.05, 0.03)),
  o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.4, atk=0.34, dec=0.32, cam="lower")
B("373", "body_direct", b={"Spine2": [22, 0, 0], "Spine1": [16, 0, 0], "Head": [12, 0, 0], "Neck": [6, 0, 0], "LeftUpLeg": [-78, 0, 8], "RightUpLeg": [-78, 0, -8], "LeftLeg": [86, 0, 0], "RightLeg": [86, 0, 0]},
  hips=[0, -0.34, -0.02], hL=touch("kneeL", curl=0.55, off=(0.03, 0.04, 0.04)), hR=rtouch("kneeL", curl=0.55, off=(0.03, 0.04, 0.04)),
  o=[O("Spine2", [1, 0, 0], 2, 3)], dur=2.5, atk=0.34, dec=0.32, cam="lower")
B("374", "body_direct", b={"Spine2": [-4, 0, 0], "Head": [3, 6, 0], "LeftUpLeg": [-84, 0, 10], "RightUpLeg": [-84, 0, -10], "LeftLeg": [74, 0, 0], "RightLeg": [104, 0, 0], "RightUpLeg": [-84, -12, -22]},
  hips=[0, -0.36, -0.05], hL=touch("crossR", curl=0.5), hR=rtouch("crossR", curl=0.5),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.4, atk=0.34, dec=0.32, cam="full")
B("375", "body_direct", b={"Spine2": [-4, 0, 0], "Head": [0, 0, 0], "LeftUpLeg": [-88, 0, 4], "RightUpLeg": [-88, -18, -6], "LeftLeg": [96, 0, 0], "RightLeg": [52, 0, 0]},
  hips=[0, -0.37, -0.04], hL=touch("kneeL", curl=0.3, off=(0.02, 0.04, 0.03)), hR=rtouch("thighL", curl=0.3, off=(0.02, 0.06, 0.04)),
  o=[O("RightLeg", [1, 0, 0], 2, 2)], dur=2.4, atk=0.34, dec=0.32, cam="full")
B("376", "body_direct", b={"Spine2": [10, -5, 0], "Spine1": [6, -3, 0], "Head": [9, 0, 0]},
  hR=rtouch("thighL", curl=0.35, off=(0.04, 0.05, 0.04), dir=(0.5, -0.7, 0.4)),
  o=[O("hR", [0.045, 0.085, 0.0], 1, 3), O("Spine2", [1, 0, 0], 1.5, 3)], dur=2.2, atk=0.28, dec=0.32, cam="lower")
B("377", "body_direct", b={"Spine2": [26, 0, 0], "Spine1": [20, 0, 0], "Spine": [10, 0, 0], "Head": [12, 0, 0], "LeftLeg": [18, 0, 0], "RightLeg": [18, 0, 0], "LeftUpLeg": [-30, 0, 6], "RightUpLeg": [-30, 0, -6]},
  hips=[0, -0.14, -0.02], hR=rtouch("kneeL", curl=0.3, off=(0.03, 0.05, 0.05)), hL=touch("kneeL", curl=0.3, off=(0.03, 0.05, 0.05)),
  o=[O("hR", [0.04, 0.05, 0.0], 1, 3), O("hL", [0.04, 0.05, 0.0], 1, 3)], dur=2.2, atk=0.3, dec=0.32, cam="lower")
B("378", "body_direct", b={"Spine2": [40, 0, 6], "Spine1": [30, 0, 4], "Head": [18, 0, 0], "LeftUpLeg": [-52, 0, 10], "LeftLeg": [46, 0, 0]},
  hips=[0, -0.18, -0.04], hL=touch("ankleL", curl=0.45), o=[O("hL", [0.02, 0.05, 0.0], 1, 3), O("Spine2", [1, 0, 0], 2, 3)],
  dur=2.2, atk=0.3, dec=0.32, cam="lower")
B("379", "body_direct", b={"Spine": [18, 0, 0], "Spine1": [14, 0, 0], "Spine2": [10, 0, 0], "Head": [10, 0, 0], "Neck": [6, 0, 0], "LeftUpLeg": [-56, 0, 8], "RightUpLeg": [-56, 0, -8], "LeftLeg": [96, 0, 0], "RightLeg": [96, 0, 0]},
  hips=[0, -0.3, -0.03], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.3, atk=0.34, dec=0.32, cam="lower")
B("380", "body_direct", b={"Spine2": [9, 0, 4], "Spine1": [6, 0, 2], "Head": [8, 0, 0]},
  o=[O("LeftUpLeg", [1, 0, 0], 8, 2), O("LeftLeg", [1, 0, 0], 5, 2, "abs"), O("LeftFoot", [1, 0, 0], 8, 2, "abs")],
  hips=[-0.02, -0.03, 0], dur=2.3, atk=0.24, dec=0.3, cam="feet")
B("381", "body_direct", b={"Spine2": [3, 0, 0], "Head": [3, 0, 0], "RightLeg": [22, 0, 0], "RightFoot": [-10, 0, 0]},
  hips=[0.01, -0.01, 0], o=[O("RightFoot", [1, 0, 0], 12, 6), O("RightLeg", [1, 0, 0], 2.5, 6)], dur=2.0, atk=0.2, dec=0.28, cam="feet")
B("382", "body_direct", b={"Spine": [16, 0, 0], "Spine1": [14, 0, 0], "Spine2": [12, 0, 0], "Head": [12, 0, 0], "Neck": [6, 0, 0], "LeftUpLeg": [-94, 0, 7], "RightUpLeg": [-94, 0, -7], "LeftLeg": [112, 0, 0], "RightLeg": [112, 0, 0]},
  hips=[0, -0.4, -0.05], hL=touch("kneeL", curl=0.45, off=(0.04, 0.06, 0.02)), hR=rtouch("kneeL", curl=0.45, off=(0.04, 0.06, 0.02)),
  o=[O("Spine2", [1, 0, 0], 2, 3)], dur=2.5, atk=0.36, dec=0.32, cam="full")
B("383", "body_direct", b={"Spine2": [0, 0, 4], "Head": [0, 0, -4], "LeftUpLeg": [-20, 0, 4], "LeftLeg": [26, 0, 0], "RightUpLeg": [16, -10, -4]},
  hips=[0.02, -0.03, 0], hL=touch("hipL", curl=0.4), hR=rtouch("hipL", curl=0.4),
  o=[O("Spine2", [1, 0, 0], 1.2, 2)], dur=2.3, atk=0.34, dec=0.32, cam="full")
B("384", "body_direct", b={"Spine2": [-4, 0, 0], "Head": [2, 0, 0], "LeftUpLeg": [-84, 0, 8], "RightUpLeg": [-84, 0, -8], "LeftLeg": [92, 0, 0], "RightLeg": [92, 0, 0]},
  hips=[0, -0.36, -0.05], o=[O("RightLeg", [1, 0, 0], -26, 3, "abs"), O("RightUpLeg", [1, 0, 0], -8, 3, "abs")],
  dur=1.9, atk=0.22, dec=0.28, cam="lower")
B("385", "body_direct", b={"Spine2": [-5, 0, 0], "Head": [-6, 0, 0], "LeftArm": [0, 0, 55], "RightArm": [0, 0, -55]},
  o=[O("hips", [0, 1, 0], 0.1, 2, "abs"), O("LeftArm", [0, 0, 1], 10, 2, "abs"), O("RightArm", [0, 0, 1], -10, 2, "abs")],
  dur=1.8, atk=0.2, dec=0.28, cam="full")
B("386", "body_direct", b={"Spine2": [6, -4, 0], "Head": [0, 4, 0]},
  o=[O("RightUpLeg", [1, 0, 0], -28, 2, "abs"), O("RightLeg", [1, 0, 0], 20, 2, "abs"), O("RightFoot", [1, 0, 0], -14, 2, "abs"), O("Spine2", [1, 0, 0], 2, 2, "abs")],
  hips=[0, -0.02, 0.02], dur=1.8, atk=0.22, dec=0.3, cam="lower")
B("387", "body_direct", b={"Spine2": [0, 0, 12], "Spine1": [0, 0, 8], "Head": [4, 0, -8], "LeftUpLeg": [-10, 0, 8], "RightUpLeg": [8, 0, -4], "LeftLeg": [14, 0, 0]},
  hips=[0.09, -0.03, 0], o=[O("hips", [0, 0, 1], 0.05, 2), O("Spine2", [0, 0, 1], 6, 2)], dur=1.9, atk=0.24, dec=0.3, cam="full")

# ── 발 388~407 ──
B("388", "body_direct", b={"Spine2": [2, 0, 0], "Head": [2, 0, 0], "LeftFoot": [0, 0, 0], "RightFoot": [0, 0, 0]},
  o=[O("Spine2", [1, 0, 0], 0.5, 2)], dur=2.2, atk=0.34, dec=0.34, cam="feet")
B("389", "body_direct", b={"Spine2": [-4, 0, 0], "Head": [2, 0, 0], "LeftUpLeg": [16, 0, 0], "LeftLeg": [12, 0, 0], "RightUpLeg": [-8, 0, 0], "RightLeg": [8, 0, 0]},
  hips=[0, -0.02, -0.1], o=[O("LeftUpLeg", [1, 0, 0], 3, 1, "abs")], dur=1.8, atk=0.26, dec=0.32, cam="feet")
B("390", "body_partial", note="상대 다리 없음 — 한쪽 발을 앞으로 내밀어 건드리는 시늉만",
  b={"Spine2": [4, 3, 0], "Head": [2, 0, 0], "RightUpLeg": [-28, 0, -4], "RightLeg": [16, 0, 0]},
  o=[O("RightUpLeg", [1, 0, 0], 10, 2, "abs"), O("RightFoot", [1, 0, 0], 8, 2, "abs")], dur=1.9, atk=0.24, dec=0.3, cam="feet")
B("391", "body_direct", b={"Spine2": [2, 0, 0], "Head": [4, 0, 0], "RightUpLeg": [-6, 0, 0]},
  o=[O("RightUpLeg", [1, 0, 0], -14, 3), O("RightLeg", [1, 0, 0], 10, 3, "abs"), O("RightFoot", [1, 0, 0], 6, 3, "abs")],
  hips=[0.01, -0.01, 0.015], dur=2.0, atk=0.22, dec=0.28, cam="feet")
B("392", "body_direct", b={"Spine2": [2, -5, 0], "Head": [0, 6, 0], "RightUpLeg": [0, -26, -6], "RightFoot": [0, -8, 0]},
  o=[O("RightUpLeg", [0, 1, 0], 5, 2)], dur=2.0, atk=0.3, dec=0.32, cam="feet")
B("393", "body_direct", b={"Spine2": [-2, 0, 0], "Head": [0, 0, 0], "LeftUpLeg": [0, 20, 4], "LeftFoot": [0, 16, 0], "RightUpLeg": [0, -22, -4], "RightFoot": [0, -18, 0]},
  o=[O("LeftUpLeg", [0, 1, 0], 4, 2), O("RightUpLeg", [0, 1, 0], -4, 2)], dur=2.2, atk=0.32, dec=0.32, cam="feet")
B("394", "body_direct", b={"Spine2": [5, 0, 0], "Spine1": [3, 0, 0], "Head": [5, 0, 0], "LeftUpLeg": [-6, 16, -4], "LeftFoot": [0, 10, 0], "RightUpLeg": [-6, -16, 4], "RightFoot": [0, -10, 0]},
  hips=[0, -0.04, 0], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.2, atk=0.32, dec=0.32, cam="feet")
B("395", "body_direct", b={"Spine2": [-3, 0, 0], "Head": [-2, 0, 0], "LeftFoot": [-16, 0, 0], "RightFoot": [-16, 0, 0], "LeftToeBase": [-12, 0, 0], "RightToeBase": [-12, 0, 0]},
  hips=[0, 0.03, 0], o=[O("hips", [0, 1, 0], 0.025, 2, "abs")], dur=1.8, atk=0.22, dec=0.3, cam="feet")
B("396", "body_direct", b={"Spine2": [-5, 0, 0], "Head": [0, 0, 0], "LeftUpLeg": [-72, -8, 20], "LeftLeg": [78, 0, 0], "LeftFoot": [16, 0, 0]},
  hips=[-0.03, -0.34, -0.04], o=[O("LeftFoot", [1, 0, 0], 4, 2)], dur=2.3, atk=0.34, dec=0.32, cam="feet")
B("397", "body_direct", b={"Spine2": [2, 0, 0], "Head": [3, 0, 0], "LeftLeg": [14, 0, 0], "LeftFoot": [-8, 0, 0]},
  o=[O("LeftFoot", [1, 0, 0], 15, 4, "abs"), O("LeftLeg", [1, 0, 0], 3, 4, "abs")], hips=[0.01, 0, 0], dur=1.9, atk=0.2, dec=0.28, cam="feet")
B("398", "body_direct", b={"Spine2": [3, 0, 0], "Head": [3, 0, 0], "RightFoot": [-10, 0, 0], "RightToeBase": [-6, 0, 0]},
  o=[O("RightFoot", [1, 0, 0], 11, 6, "abs"), O("RightToeBase", [1, 0, 0], 5, 6, "abs")], dur=2.0, atk=0.2, dec=0.28, cam="feet")
B("399", "body_direct", b={"Spine2": [4, 0, 0], "Head": [5, 0, 0], "LeftToeBase": [0, 0, 0], "RightToeBase": [0, 0, 0]},
  o=[O("LeftToeBase", [1, 0, 0], 14, 5, "abs"), O("RightToeBase", [1, 0, 0], -14, 5, "abs"), O("LeftFoot", [0, 0, 1], 4, 5, "abs")],
  dur=2.0, atk=0.22, dec=0.3, cam="feet")
B("400", "body_direct", b={"Spine2": [3, 0, 2], "Head": [4, 2, 0], "LeftLeg": [8, 0, 0]},
  o=[O("RightFoot", [1, 0, 0], 13, 5, "abs"), O("LeftFoot", [0, 0, 1], 6, 4, "abs"), O("RightUpLeg", [0, 0, 1], 2, 5, "abs"), O("hips", [1, 0, 0], 0.012, 4)],
  dur=2.2, atk=0.2, dec=0.3, cam="feet")
B("401", "body_direct", b={"Spine2": [3, 0, 0], "Head": [0, 5, 0], "Spine": [0, 0, 0]},
  o=[O("LeftUpLeg", [1, 0, 0], 14, 3), O("RightUpLeg", [1, 0, 0], -14, 3), O("LeftLeg", [1, 0, 0], 12, 3, "abs"), O("RightLeg", [1, 0, 0], 12, 3, "abs"),
     O("hips", [0, 0, 1], 0.03, 3), O("Head", [0, 1, 0], 8, 2)],
  dur=2.4, atk=0.22, dec=0.28, cam="feet")
B("402", "body_direct", b={"Spine2": [-8, 0, 0], "Spine1": [-5, 0, 0], "Head": [-2, 0, 0], "LeftUpLeg": [-10, -8, 20], "RightUpLeg": [-10, 8, -20], "LeftLeg": [22, 0, 0], "RightLeg": [22, 0, 0]},
  hips=[0, -0.09, -0.04], o=[O("Spine2", [1, 0, 0], 1.5, 2)], dur=2.4, atk=0.34, dec=0.32, cam="full")
B("403", "body_direct", b={"Spine2": [6, -5, 0], "Head": [4, 3, -3]},
  o=[O("RightUpLeg", [1, 0, 0], -30, 4, "abs"), O("RightLeg", [1, 0, 0], 22, 4, "abs"), O("RightFoot", [1, 0, 0], 12, 4, "abs"), O("Spine2", [0, 1, 0], 4, 4, "abs")],
  hips=[0, -0.02, 0], dur=1.9, atk=0.2, dec=0.28, cam="lower")
B("404", "body_direct", b={"Spine2": [6, 0, 0], "Head": [5, 0, 0], "LeftShoulder": [0, 0, 8], "RightShoulder": [0, 0, -8]},
  o=[O("RightUpLeg", [1, 0, 0], -22, 3, "abs"), O("RightLeg", [1, 0, 0], 26, 3, "abs"), O("RightFoot", [1, 0, 0], 14, 3, "abs"), O("hips", [0, 1, 0], 0.02, 3, "abs")],
  dur=1.8, atk=0.2, dec=0.28, cam="feet")
B("405", "body_direct", b={"Spine2": [38, 0, 4], "Spine1": [28, 0, 2], "Head": [16, 0, 0], "LeftUpLeg": [-46, 0, 8], "LeftLeg": [40, 0, 0]},
  hips=[0, -0.17, -0.03], hL=touch("ankleL", curl=0.75, off=(0.0, 0.05, 0.03)),
  o=[O("hL", [0.0, 0.05, 0.0], 1, 3), O("Spine2", [1, 0, 0], 2, 2)], dur=2.2, atk=0.3, dec=0.32, cam="lower")
B("406", "body_partial", note="신발 없음 — 발목을 흔들어 신발을 대롱거리는 시늉만",
  b={"Spine2": [-2, 0, 0], "Head": [3, 0, 0], "LeftUpLeg": [-52, 0, 6], "LeftLeg": [70, 0, 0]},
  hips=[0.02, -0.03, 0], o=[O("LeftFoot", [1, 0, 0], 18, 4), O("LeftLeg", [1, 0, 0], 4, 4)], dur=2.1, atk=0.26, dec=0.3, cam="lower")
B("407", "body_direct", b={"Spine2": [4, 0, 2], "Head": [4, 3, 0], "LeftLeg": [10, 0, 0], "RightLeg": [12, 0, 0]},
  o=[O("LeftFoot", [1, 0, 0], 12, 5, "abs"), O("RightFoot", [1, 0, 0], -12, 5, "abs"), O("LeftLeg", [1, 0, 0], 4, 5, "abs"), O("RightLeg", [1, 0, 0], 4, 5, "abs"), O("hips", [0, 0, 1], 0.02, 3)],
  dur=2.3, atk=0.2, dec=0.3, cam="feet")


# ═════════════════════════════════════════════════════════════════════════════════════════════
# v2.0 구별력 업그레이드 — 목(206~215)·뺨/턱·귀·가슴 앞 손(318 등) 자세 재작성 + 새 카메라 프리셋
#   기준 좌표: 스탠스 자세에서 실측한 표면 월드 좌표(미터). 손목 W = 접촉점 C − dir·r.
#   · 잡아당기기(pinch)   : 엄지-검지 집기 + 바깥쪽 당김 궤적
#   · 만지기/쓸기(rub)    : 편 손바닥/손끝 + 수직·수평 왕복 궤적
#   · 누르기/받치기(press): 정지 접촉 + 누르는 방향 미세 유지
#   · 두드리기(tap)       : abs() 수직 탭 궤적
# ═════════════════════════════════════════════════════════════════════════════════════════════
import math as _math

_ST = {  # 스탠스 기준 anchor 월드 좌표 (디버그 실측값)
    "neckSideR": (-0.0526, 1.504, 0.0217), "neckSideL": (0.0554, 1.5045, 0.0217),
    "neckFront": (0.0014, 1.4954, 0.0651), "throat": (0.0015, 1.4703, 0.0648),
    "sternum": (0.0019, 1.401, 0.098), "collarL": (0.0567, 1.4287, 0.0535), "collarR": (-0.0533, 1.4282, 0.0535),
    "cheekL": (0.0561, 1.6205, 0.1138), "cheekR": (-0.0559, 1.619, 0.1132),
    "underChin": (0.0014, 1.5317, 0.0817), "jawL": (0.051, 1.5684, 0.0823), "jawR": (-0.049, 1.5671, 0.0818),
    "chin": (0.0011, 1.5459, 0.1087), "earL": (0.0973, 1.6405, 0.0311), "earR": (-0.0967, 1.638, 0.0301),
    "mouth": (0.0004, 1.5908, 0.1277), "lipL": (0.0204, 1.591, 0.1278), "nose": (-0.0003, 1.6352, 0.1536),
    "templeL": (0.0674, 1.6872, 0.0772), "templeR": (-0.0686, 1.6854, 0.0765), "forehead": (-0.0011, 1.7086, 0.1184),
    "chest": (0.0023, 1.3048, 0.1189), "chestL": (0.0774, 1.2959, 0.1043), "chestR": (-0.0726, 1.2952, 0.1044),
    "headTop": (-0.0017, 1.7803, 0.0499),
}


def _toward(anchor, C, d, r, **kw):
    """접촉점 C(월드)에 손끝이 닿도록 손목 W = C − dir·r 를 anchor 기준 off 로 환산해 H() 생성."""
    n = _math.sqrt(sum(x * x for x in d))
    du = [x / n for x in d]
    W = [C[i] - du[i] * r for i in range(3)]
    a = _ST[anchor]
    off = [W[i] - a[i] for i in range(3)]
    return H(anchor, off=tuple(off), dir=tuple(du), **kw)


V2_RECIPES = {
    # ── 목 206~215 ── (목은 가슴 앞면보다 ~8cm 안쪽에 있어 손은 옆·앞위에서 접근한다)
    # 206 목 만지기: 편 손바닥·손끝을 목 옆에 대고 위아래로 가볍게 2회 쓸기 (오른손)
    "206": R(b={"Head": [3, 5, -3], "Neck": [4, 3, -2], "RightShoulder": [0, 0, -4]},
             hR=_toward("neckSideR", (-0.043, 1.505, 0.022), (0.674, 0.436, -0.60), 0.120, curl=0.40, pole=(-0.75, -1.0, -0.15)),
             o=[O("hR", [0.0, 0.030, 0.0], 1, 2)], dur=1.9, atk=0.28, dec=0.32, cam="neck"),
    # 211 목 문지르기: 손바닥 전체로 목 옆을 크게 위아래로 3회 문지름 (왼손)
    "211": R(b={"Head": [4, -6, 4], "Neck": [3, -3, 2]},
             hL=_toward("neckSideL", (0.042, 1.512, 0.022), (-0.664, 0.456, -0.584), 0.125, curl=0.25, pole=(0.75, -1.0, -0.15)),
             o=[O("hL", [0.012, 0.045, 0.010], 1, 3), O("Head", [0, 0, 1], 3, 3)],
             dur=2.1, atk=0.26, dec=0.32, cam="neck"),
    # 212 미주신경 문지르기: 검지 끝으로 목 옆(경동맥 부위)을 작은 원형으로 3회 (왼손)
    "212": R(b={"Head": [2, 8, -4], "Neck": [1, 4, -2], "Spine2": [0, 3, 0]},
             hL=_toward("neckSideL", (0.042, 1.545, 0.010), (-0.66, 0.42, -0.62), 0.145, curl=0.55, pt=True, pole=(0.85, -1.0, 0.15)),
             o=[O("hL", [0.0, 0.011, 0.0], 1, 3, "sin"), O("hL", [0.0, 0.0, 0.011], 1, 3, "cos")],
             dur=2.4, atk=0.30, dec=0.32, cam="neck"),
    # 213 피부 잡아당기기: 엄지-검지로 턱 밑 목살을 집어 바깥쪽으로 2회 당김 (오른손)
    "213": R(b={"Head": [-4, -2, 4], "Neck": [-3, -1, 2], "Spine2": [-2, 0, 0]},
             hR=_toward("neckSideR", (-0.040, 1.512, 0.024), (0.55, 0.55, -0.63), 0.095, curl=0.50, pinch=0.85, pole=(-0.70, -1.0, 0.10)),
             o=[O("hR", [-0.040, 0.0, 0.025], 1, 2), O("Head", [1, 0, 0], 2, 2)],
             dur=1.8, atk=0.28, dec=0.32, cam="neck"),
    # 209 목걸이 만지기: 손끝으로 목 앞을 쓸어 내렸다 올리기 2회 (왼손)
    "209": R(b={"Head": [4, -3, 1], "Neck": [2, -2, 0]},
             hL=_toward("neckFront", (0.004, 1.487, 0.042), (0.05, 0.50, -0.86), 0.120, curl=0.60, pole=(0.8, -1.0, 0.2)),
             o=[O("hL", [0.0, -0.040, 0.035], 1, 2)], dur=2.0, atk=0.30, dec=0.32, cam="neck"),
    # 207 흉골상절흔 가리기: 편 손을 앞에 대고 목 아래 오목을 가린 채 누름 2회 (오른손)
    "207": R(b={"Head": [6, 0, 0], "Neck": [3, 0, 0], "Spine2": [1, 0, 0]},
             hR=_toward("sternum", (-0.005, 1.440, 0.095), (0.03, 0.72, -0.69), 0.135, curl=0.25, pole=(-0.8, -1.0, 0.15)),
             o=[O("hR", [0.0, 0.0, -0.012], 1, 2)], dur=1.8, atk=0.28, dec=0.32, cam="neck"),
    # 208 넥타이 매듭 만지기: 엄지-검지로 깃 앞(매듭 자리)을 3회 만지작 (오른손)
    "208": R(b={"Head": [5, 0, 2], "Neck": [3, 0, 1]},
             hR=_toward("collarR", (-0.020, 1.435, 0.095), (0.10, 0.45, -0.89), 0.100, curl=0.60, pinch=0.75, pole=(-0.8, -1.0, 0.15)),
             o=[O("hR", [0.012, 0.010, 0.0], 1, 3, "abs")], dur=1.9, atk=0.26, dec=0.3, cam="neck"),
    # 210 셔츠 깃 만지기: 양손으로 깃 양쪽을 집어 2회 당기기
    "210": R(b={"Head": [2, 0, 0], "Neck": [1, 0, 0], "LeftShoulder": [0, 0, 3], "RightShoulder": [0, 0, -3]},
             hL=_toward("collarL", (0.050, 1.437, 0.091), (-0.06, 0.50, -0.86), 0.105, curl=0.70, pinch=0.55, pole=(0.8, -1.0, 0.15)),
             hR=_toward("collarR", (-0.050, 1.437, 0.091), (0.06, 0.50, -0.86), 0.105, curl=0.70, pinch=0.55, pole=(-0.8, -1.0, 0.15)),
             o=[O("hL", [0.0, 0.015, 0.012], 1, 2, "abs"), O("hR", [0.0, 0.015, 0.012], 1, 2, "abs")],
             dur=2.0, atk=0.28, dec=0.3, cam="neck"),
    # 214 목 통풍시키기: 양손으로 깃을 잡고 바깥·앞으로 2회 열며 고개 젖힘
    "214": R(b={"Head": [-10, 0, 0], "Neck": [-4, 0, 0], "Spine2": [-3, 0, 0], "LeftShoulder": [0, 0, 4], "RightShoulder": [0, 0, -4]},
             hL=_toward("collarL", (0.062, 1.442, 0.088), (-0.10, 0.45, -0.888), 0.100, curl=0.80, pinch=0.80, pole=(0.8, -1.0, 0.15)),
             hR=_toward("collarR", (-0.062, 1.442, 0.088), (0.10, 0.45, -0.888), 0.100, curl=0.80, pinch=0.80, pole=(-0.8, -1.0, 0.15)),
             o=[O("hL", [0.018, 0.0, 0.022], 1, 2), O("hR", [-0.018, 0.0, 0.022], 1, 2)],
             dur=2.0, atk=0.28, dec=0.32, cam="neck"),
    # 215 목 앞에서 주먹 잡기: 양 주먹을 목 앞에 모아 대고 2회 살짝 누름
    "215": R(b={"Head": [2, 0, 0], "Neck": [1, 0, 0], "Spine2": [2, 0, 0], "LeftShoulder": [0, 0, 4], "RightShoulder": [0, 0, -4]},
             hL=_toward("throat", (0.018, 1.470, 0.055), (0.05, 0.55, -0.83), 0.085, curl=0.95, pole=(0.75, -1.0, 0.15)),
             hR=_toward("throat", (-0.018, 1.470, 0.055), (-0.05, 0.55, -0.83), 0.085, curl=0.95, pole=(-0.75, -1.0, 0.15)),
             o=[O("Head", [1, 0, 0], 1.5, 2), O("hL", [0.0, 0.008, 0.0], 1, 2)],
             dur=2.0, atk=0.3, dec=0.32, cam="neck"),

    # ── 318 나마스테: 합장한 두 손바닥을 가슴 앞에 모아 2회 목례 ──
    "318": R(b={"Head": [8, 0, 0], "Neck": [3, 0, 0], "Spine2": [4, 0, 0]},
             hL=H("chest", off=(0.033, 0.030, 0.045), dir=(-0.22, 0.96, 0.06), curl=0.12, pole=(0.9, -0.6, 0.25), tw=-55),
             hR=H("chest", off=(-0.037, 0.030, 0.045), dir=(0.22, 0.96, 0.06), curl=0.12, pole=(-0.9, -0.6, 0.25), tw=55),
             o=[O("hL", [0.0, 0.012, 0.0], 1, 2), O("hR", [0.0, 0.012, 0.0], 1, 2)],
             dur=2.2, atk=0.3, dec=0.32, cam="hands_close"),
}


def _apply_v2():
    for num, r in V2_RECIPES.items():
        if num in UPGRADES:
            UPGRADES[num]["recipe"] = r
        else:
            BODY_SPEC[num]["recipe"] = r
    # 새 카메라 프리셋 배정 — 목·턱·뺨·귀 접촉은 목 클로즈업, 가슴 앞 손은 손 클로즈업
    NECKISH = {"throat", "sternum", "neckFront", "neckSideL", "neckSideR", "collarL", "collarR",
               "underChin", "chin", "jawL", "jawR", "cheekL", "cheekR", "earL", "earR"}
    CHESTISH = {"sternum", "collarL", "collarR", "chest", "chestL", "chestR"}
    def _all_reps():
        for num, up in UPGRADES.items():
            yield num, up["recipe"]
        for num, sp in BODY_SPEC.items():
            if sp["recipe"] is not None:
                yield num, sp["recipe"]
    FACE_NECK = {"cheekL", "cheekR", "jawL", "jawR", "underChin", "chin", "earL", "earR"}
    for num, r in _all_reps():
        anchors = [r[k]["a"] for k in ("hL", "hR") if k in r]
        cam0 = r.get("cam")
        if cam0 == "head_touch" and any(a in FACE_NECK for a in anchors):
            r["cam"] = "neck"
            continue
        if cam0 != "upper":
            continue
        if not anchors:
            # 손 없는 목 동작(221·222 등)
            if 206 <= int(num) <= 222:
                r["cam"] = "neck"
            continue
        if 206 <= int(num) <= 222:
            r["cam"] = "neck"
        elif any(a in NECKISH for a in anchors):
            r["cam"] = "neck"
        elif any(a in CHESTISH for a in anchors):
            r["cam"] = "hands_close"

_apply_v2()


def check_all():
    missing = [f"{n:03d}" for n in range(206, 408) if f"{n:03d}" not in BODY_SPEC]
    assert not missing, missing
