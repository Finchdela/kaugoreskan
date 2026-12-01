const VISION_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export const TREND_CATALOG = [
  {
    id: 'thumbs_down_2',
    emoji: '👎👎',
    name: '2 Jempol ke Bawah',
    effectName: 'Awan & Hujan',
    desc: 'Arahkan kedua jempol ke bawah untuk memunculkan awan mendung & hujan deras.',
  },
  {
    id: 'point_up_2',
    emoji: '☝️☝️',
    name: '2 Telunjuk ke Atas',
    effectName: 'Hujan Reda',
    desc: 'Acungkan kedua jari telunjuk ke atas untuk menghentikan hujan.',
  },
  {
    id: 'hand_heart',
    emoji: '🫶',
    name: 'Hati Dua Tangan',
    effectName: 'Semburan Hati',
    desc: 'Satukan kedua tangan membentuk hati agar hati merah menyembur keluar.',
  },
  {
    id: 'rock_2',
    emoji: '🤘🤘',
    name: '2 Tangan Metal',
    effectName: 'Laser Disko RGB',
    desc: 'Bentuk pose metal di kedua tangan untuk menyalakan lampu disko & laser club.',
  },
  {
    id: 'pinch_2',
    emoji: '🤏🤏',
    name: '2 Tangan Cubit / Bebek',
    effectName: 'Laser Party Strobe',
    desc: 'Gerakkan jari & jempol membuka-menutup mengikuti beat untuk mode strobe cepat.',
  },
];

export const FREE_CATALOG = [
  {
    id: 'point',
    emoji: '☝️',
    name: '1 Jari (Telunjuk)',
    effectName: 'Sparkle Wand Trail',
    desc: 'Gerakkan jari telunjuk untuk menggambar jejak cahaya neon.',
  },
  {
    id: 'peace',
    emoji: '✌️',
    name: '2 Jari (Peace)',
    effectName: 'Magic Circle',
    desc: 'Memunculkan lingkaran sihir berputar di telapak tangan.',
  },
  {
    id: 'love',
    emoji: '🤟',
    name: '3 Jari ILY / Finger Heart',
    effectName: 'Heart Burst',
    desc: 'Bentuk 🤟 atau cubitan 🫰 untuk memunculkan hujan hati.',
  },
  {
    id: 'open_palm',
    emoji: '🖐️',
    name: '5 Jari (Telapak Terbuka)',
    effectName: 'Energy Shockwave',
    desc: 'Ledakan partikel galaksi & gelombang energi dari tangan.',
  },
  {
    id: 'fist',
    emoji: '✊',
    name: 'Kepalan Tangan',
    effectName: 'Gravity Black Hole',
    desc: 'Menyedot partikel bercahaya ke inti gravitasi di kepalan.',
  },
  {
    id: 'domain',
    emoji: '🤞',
    name: 'Jari Menyilang / 2 Tangan',
    effectName: 'Domain Expansion',
    desc: 'Silangkan telunjuk+tengah (atau satukan 2 tangan) untuk efek layar penuh.',
  },
];

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtended(lm, tipIdx, pipIdx, mcpIdx) {
  const wrist = lm[0];
  const tipDist = dist(wrist, lm[tipIdx]);
  const pipDist = dist(wrist, lm[pipIdx]);
  const mcpDist = dist(wrist, lm[mcpIdx]);
  return tipDist > pipDist * 1.06 && tipDist > mcpDist * 1.12;
}

function isThumbExtended(lm) {
  const pinkyMcp = lm[17];
  const indexMcp = lm[5];
  const handScale = Math.max(dist(lm[0], lm[9]), 0.05);
  const tipToPinky = dist(lm[4], pinkyMcp);
  const ipToPinky = dist(lm[3], pinkyMcp);
  const tipToIndex = dist(lm[4], indexMcp);
  return tipToPinky > ipToPinky * 1.07 && tipToIndex > handScale * 0.4;
}

export function getPalmCenter(lm) {
  const points = [lm[0], lm[5], lm[9], lm[13], lm[17]];
  const sum = points.reduce(
    (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
    { x: 0, y: 0 }
  );
  return {
    x: sum.x / points.length,
    y: sum.y / points.length,
  };
}

export function getHandScale(lm) {
  return Math.max(dist(lm[0], lm[9]), 0.06);
}

function isThumbDownHand(lm) {
  const scale = getHandScale(lm);
  const index = isFingerExtended(lm, 8, 6, 5);
  const middle = isFingerExtended(lm, 12, 10, 9);
  const ring = isFingerExtended(lm, 16, 14, 13);
  const pinky = isFingerExtended(lm, 20, 18, 17);
  if (index || middle || ring || pinky) return false;
  return lm[4].y > lm[3].y && lm[4].y > lm[2].y && lm[4].y > lm[5].y + scale * 0.14;
}

function isPointUpHand(lm) {
  const index = isFingerExtended(lm, 8, 6, 5);
  const middle = isFingerExtended(lm, 12, 10, 9);
  const ring = isFingerExtended(lm, 16, 14, 13);
  const pinky = isFingerExtended(lm, 20, 18, 17);
  return index && !middle && !ring && !pinky && lm[8].y < lm[6].y;
}

function isRockHand(lm) {
  const index = isFingerExtended(lm, 8, 6, 5);
  const middle = isFingerExtended(lm, 12, 10, 9);
  const ring = isFingerExtended(lm, 16, 14, 13);
  const pinky = isFingerExtended(lm, 20, 18, 17);
  return index && !middle && !ring && pinky;
}

function isPinchDuckHand(lm) {
  const scale = getHandScale(lm);
  if (isThumbDownHand(lm) || isPointUpHand(lm) || isRockHand(lm)) return false;
  const thumbToIndex = dist(lm[4], lm[8]);
  const thumbToMiddle = dist(lm[4], lm[12]);
  // Fingers bunched toward thumb (closed pinch or slightly open duck mouth)
  return thumbToIndex < scale * 0.78 && thumbToMiddle < scale * 0.92;
}

function isTwoHandHeart(handA, handB) {
  const avgScale = (getHandScale(handA) + getHandScale(handB)) / 2;
  const topDist = Math.min(dist(handA[8], handB[8]), dist(handA[12], handB[12]));
  const bottomDist = dist(handA[4], handB[4]);
  const avgTopY = (handA[8].y + handB[8].y) / 2;
  const avgBottomY = (handA[4].y + handB[4].y) / 2;

  return (
    topDist < avgScale * 1.15 &&
    bottomDist < avgScale * 1.15 &&
    avgBottomY > avgTopY + avgScale * 0.22
  );
}

export function classifyTrendHands(handsLandmarks) {
  if (!handsLandmarks || handsLandmarks.length === 0) {
    return { gesture: null, primaryHand: null, palm: null, scale: 0.15, pointer: null };
  }

  if (handsLandmarks.length >= 2) {
    const [a, b] = handsLandmarks;
    const palmA = getPalmCenter(a);
    const palmB = getPalmCenter(b);
    const center = { x: (palmA.x + palmB.x) / 2, y: (palmA.y + palmB.y) / 2 };
    const avgScale = (getHandScale(a) + getHandScale(b)) / 2;

    if (isTwoHandHeart(a, b)) {
      const heartCenter = {
        x: (a[8].x + b[8].x + a[4].x + b[4].x) / 4,
        y: (a[8].y + b[8].y + a[4].y + b[4].y) / 4,
      };
      return {
        gesture: 'hand_heart',
        primaryHand: a,
        palm: heartCenter,
        scale: avgScale * 1.3,
        pointer: heartCenter,
      };
    }

    if (isThumbDownHand(a) && isThumbDownHand(b)) {
      return { gesture: 'thumbs_down_2', primaryHand: a, palm: center, scale: avgScale, pointer: a[4] };
    }

    if (isPointUpHand(a) && isPointUpHand(b)) {
      return { gesture: 'point_up_2', primaryHand: a, palm: center, scale: avgScale, pointer: a[8] };
    }

    if (isRockHand(a) && isRockHand(b)) {
      return { gesture: 'rock_2', primaryHand: a, palm: center, scale: avgScale, pointer: a[8] };
    }

    if (isPinchDuckHand(a) && isPinchDuckHand(b)) {
      return { gesture: 'pinch_2', primaryHand: a, palm: center, scale: avgScale, pointer: a[8] };
    }
  }

  // Single-hand fallback if one hand temporarily leaves detection edge
  const primary = handsLandmarks[0];
  const palm = getPalmCenter(primary);
  const scale = getHandScale(primary);
  if (isRockHand(primary)) {
    return { gesture: 'rock_2', primaryHand: primary, palm, scale, pointer: primary[8] };
  }
  if (isThumbDownHand(primary)) {
    return { gesture: 'thumbs_down_2', primaryHand: primary, palm, scale, pointer: primary[4] };
  }
  if (isPointUpHand(primary)) {
    return { gesture: 'point_up_2', primaryHand: primary, palm, scale, pointer: primary[8] };
  }

  return { gesture: null, primaryHand: primary, palm, scale, pointer: primary[8] };
}

export function classifySingleHand(lm) {
  const thumb = isThumbExtended(lm);
  const index = isFingerExtended(lm, 8, 6, 5);
  const middle = isFingerExtended(lm, 12, 10, 9);
  const ring = isFingerExtended(lm, 16, 14, 13);
  const pinky = isFingerExtended(lm, 20, 18, 17);

  const scale = getHandScale(lm);
  const indexMiddleTipDist = dist(lm[8], lm[12]);
  const thumbIndexTipDist = dist(lm[4], lm[8]);

  if (!middle && !ring && !pinky && thumbIndexTipDist < scale * 0.34) {
    return 'love';
  }
  if (index && middle && !ring && !pinky && indexMiddleTipDist < scale * 0.28) {
    return 'domain';
  }
  if (thumb && index && !middle && !ring && pinky) {
    return 'love';
  }
  if (index && middle && !ring && !pinky) {
    return 'peace';
  }
  if (index && !middle && !ring && !pinky) {
    return 'point';
  }
  if (index && middle && ring && pinky) {
    return 'open_palm';
  }
  if (!index && !middle && !ring && !pinky) {
    return 'fist';
  }
  return null;
}

export function classifyFreeHands(handsLandmarks) {
  if (!handsLandmarks || handsLandmarks.length === 0) {
    return { gesture: null, primaryHand: null, palm: null, scale: 0.15, pointer: null };
  }

  if (handsLandmarks.length >= 2) {
    const palmA = getPalmCenter(handsLandmarks[0]);
    const palmB = getPalmCenter(handsLandmarks[1]);
    const avgScale = (getHandScale(handsLandmarks[0]) + getHandScale(handsLandmarks[1])) / 2;
    if (dist(palmA, palmB) < avgScale * 1.9) {
      return {
        gesture: 'domain',
        primaryHand: handsLandmarks[0],
        palm: { x: (palmA.x + palmB.x) / 2, y: (palmA.y + palmB.y) / 2 },
        scale: avgScale * 1.35,
        pointer: handsLandmarks[0][8],
      };
    }
  }

  const primary = handsLandmarks[0];
  return {
    gesture: classifySingleHand(primary),
    primaryHand: primary,
    palm: getPalmCenter(primary),
    scale: getHandScale(primary),
    pointer: primary[8],
  };
}

export function classifyHands(handsLandmarks, mode = 'trend') {
  return mode === 'trend'
    ? classifyTrendHands(handsLandmarks)
    : classifyFreeHands(handsLandmarks);
}

export class GestureStabilizer {
  constructor(requiredFrames = 2, holdFrames = 6) {
    this.requiredFrames = requiredFrames;
    this.holdFrames = holdFrames;
    this.candidate = null;
    this.candidateCount = 0;
    this.activeGesture = null;
    this.missCount = 0;
  }

  update(detected) {
    if (detected === this.activeGesture && detected !== null) {
      this.missCount = 0;
      this.candidate = detected;
      this.candidateCount = this.requiredFrames;
      return this.activeGesture;
    }

    if (detected === null) {
      this.missCount += 1;
      if (this.missCount >= this.holdFrames) {
        this.activeGesture = null;
        this.candidate = null;
        this.candidateCount = 0;
      }
      return this.activeGesture;
    }

    this.missCount = 0;
    if (detected === this.candidate) {
      this.candidateCount += 1;
    } else {
      this.candidate = detected;
      this.candidateCount = 1;
    }

    if (this.candidateCount >= this.requiredFrames) {
      this.activeGesture = detected;
    }

    return this.activeGesture;
  }

  reset() {
    this.candidate = null;
    this.candidateCount = 0;
    this.activeGesture = null;
    this.missCount = 0;
  }
}

export async function createHandDetector() {
  const vision = await import(`${VISION_CDN}/vision_bundle.mjs`);
  const { HandLandmarker, FilesetResolver } = vision;
  const filesetResolver = await FilesetResolver.forVisionTasks(`${VISION_CDN}/wasm`);

  try {
    return await HandLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  } catch {
    return await HandLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }
}

export function drawHandSkeleton(ctx, handsLandmarks, width, height, color = '#22d3ee') {
  if (!handsLandmarks || handsLandmarks.length === 0) return;

  ctx.save();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;

  for (const lm of handsLandmarks) {
    ctx.beginPath();
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = lm[startIdx];
      const b = lm[endIdx];
      ctx.moveTo(a.x * width, a.y * height);
      ctx.lineTo(b.x * width, b.y * height);
    }
    ctx.stroke();

    for (let i = 0; i < lm.length; i += 1) {
      const p = lm[i];
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.beginPath();
      ctx.fillStyle = isTip ? '#ffffff' : color;
      ctx.arc(p.x * width, p.y * height, isTip ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
