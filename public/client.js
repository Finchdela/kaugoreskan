import {
  FREE_CATALOG,
  GestureStabilizer,
  TREND_CATALOG,
  classifyHands,
  createHandDetector,
  drawHandSkeleton,
} from './gestures.js';
import { EffectsEngine } from './effects.js';

const stageWrapper = document.getElementById('stageWrapper');
const stageCanvas = document.getElementById('stageCanvas');
const stageCtx = stageCanvas.getContext('2d');
const captureCanvas = document.getElementById('captureCanvas');
const captureCtx = captureCanvas.getContext('2d');

const webcamVideo = document.getElementById('webcamVideo');
const ipCamImg = document.getElementById('ipCamImg');
const bgMusicPlayer = document.getElementById('bgMusicPlayer');
const emptyState = document.getElementById('emptyState');
const modelStatusBadge = document.getElementById('modelStatusBadge');
const gestureEmoji = document.getElementById('gestureEmoji');
const gestureLabel = document.getElementById('gestureLabel');
const fpsBadge = document.getElementById('fpsBadge');
const cameraError = document.getElementById('cameraError');

const workspaceEl = document.querySelector('.workspace');
const togglePanelBtn = document.getElementById('togglePanelBtn');
const tabWebcam = document.getElementById('tabWebcam');
const tabIpCam = document.getElementById('tabIpCam');
const webcamPane = document.getElementById('webcamPane');
const ipCamPane = document.getElementById('ipCamPane');

const cameraSelect = document.getElementById('cameraSelect');
const refreshCamBtn = document.getElementById('refreshCamBtn');
const startWebcamBtn = document.getElementById('startWebcamBtn');
const flipCameraBtn = document.getElementById('flipCameraBtn');
const stopCamBtn = document.getElementById('stopCamBtn');
const quickStartCamBtn = document.getElementById('quickStartCamBtn');

const ipCamUrlInput = document.getElementById('ipCamUrl');
const useProxyCheckbox = document.getElementById('useProxyCheckbox');
const startIpCamBtn = document.getElementById('startIpCamBtn');
const stopIpCamBtn = document.getElementById('stopIpCamBtn');
const ipCamHttpsNotice = document.getElementById('ipCamHttpsNotice');

const musicBtn = document.getElementById('musicBtn');
const bannerBtn = document.getElementById('bannerBtn');
const ratioBtn = document.getElementById('ratioBtn');
const mirrorBtn = document.getElementById('mirrorBtn');
const skeletonBtn = document.getElementById('skeletonBtn');
const soundBtn = document.getElementById('soundBtn');
const recordBtn = document.getElementById('recordBtn');
const snapshotBtn = document.getElementById('snapshotBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const recordingIndicator = document.getElementById('recordingIndicator');
const recTimer = document.getElementById('recTimer');

const modeSelect = document.getElementById('modeSelect');
const freeModeOptions = document.getElementById('freeModeOptions');
const themeSelect = document.getElementById('themeSelect');
const customTextInput = document.getElementById('customTextInput');
const customAudioInput = document.getElementById('customAudioInput');
const resetAudioBtn = document.getElementById('resetAudioBtn');
const gestureListEl = document.getElementById('gestureList');

const effects = new EffectsEngine();
const stabilizer = new GestureStabilizer(2, 6);

const state = {
  detector: null,
  mode: 'trend',
  sourceType: null,
  facingMode: 'user',
  useFacingMode: false,
  mediaStream: null,
  ipSnapshotTimer: null,
  mirror: true,
  showSkeleton: false,
  showBanner: true,
  musicPlaying: false,
  customAudioUrl: null,
  audioCtx: null,
  audioSourceNode: null,
  audioDestNode: null,
  portrait: true,
  lastFrameTime: performance.now(),
  lastDetectTs: 0,
  fpsCounter: 0,
  fpsWindowStart: performance.now(),
  mediaRecorder: null,
  recordedChunks: [],
  recStartTime: 0,
  recTimerInterval: null,
};

function getCurrentCatalog() {
  return state.mode === 'trend' ? TREND_CATALOG : FREE_CATALOG;
}

function showError(message) {
  if (!message) {
    cameraError.classList.add('hidden');
    cameraError.textContent = '';
    return;
  }
  cameraError.textContent = message;
  cameraError.classList.remove('hidden');
}

function updateCanvasDimensions() {
  const width = state.portrait ? 720 : 1280;
  const height = state.portrait ? 1280 : 720;
  stageCanvas.width = width;
  stageCanvas.height = height;
  captureCanvas.width = width;
  captureCanvas.height = height;
  stageWrapper.classList.toggle('ratio-9-16', state.portrait);
  stageWrapper.classList.toggle('ratio-16-9', !state.portrait);
  ratioBtn.textContent = state.portrait ? 'Rasio: 9:16 (TikTok)' : 'Rasio: 16:9 (Wide)';
}

function buildGestureListUI() {
  const catalog = getCurrentCatalog();
  gestureListEl.innerHTML = '';
  for (const item of catalog) {
    const row = document.createElement('div');
    row.className = 'gesture-item';
    row.dataset.gestureId = item.id;
    const existingMedia = effects.customMedia.get(item.id);

    row.innerHTML = `
      <div class="gesture-head">
        <div class="gesture-name">
          <span>${item.emoji}</span>
          <span>${item.name}</span>
        </div>
        <span class="hud-mono">${item.effectName}</span>
      </div>
      <p class="gesture-desc">${item.desc}</p>
      <div class="gesture-actions">
        <label class="file-label">
          <span>+ Media Custom</span>
          <input type="file" accept="image/*,video/*" data-upload-for="${item.id}" />
        </label>
        <span class="media-tag" data-tag-for="${item.id}">${existingMedia ? existingMedia.name : 'Default efek'}</span>
        <button type="button" class="btn btn-ghost btn-mini ${existingMedia ? '' : 'hidden'}" data-clear-for="${item.id}">Hapus</button>
      </div>
    `;
    gestureListEl.appendChild(row);
  }
}

function bindGestureListEvents() {
  gestureListEl.addEventListener('change', (e) => {
    const input = e.target;
    if (!input.matches('input[data-upload-for]')) return;
    const gestureId = input.dataset.uploadFor;
    const file = input.files?.[0];
    if (!file) return;

    effects.setCustomMedia(gestureId, file);
    const tag = gestureListEl.querySelector(`[data-tag-for="${gestureId}"]`);
    const clearBtn = gestureListEl.querySelector(`[data-clear-for="${gestureId}"]`);
    if (tag) tag.textContent = file.name;
    if (clearBtn) clearBtn.classList.remove('hidden');
  });

  gestureListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-clear-for]');
    if (!btn) return;
    const gestureId = btn.dataset.clearFor;
    effects.clearCustomMedia(gestureId);
    const tag = gestureListEl.querySelector(`[data-tag-for="${gestureId}"]`);
    const input = gestureListEl.querySelector(`input[data-upload-for="${gestureId}"]`);
    if (tag) tag.textContent = 'Default efek';
    if (input) input.value = '';
    btn.classList.add('hidden');
  });
}

function highlightActiveGesture(gestureId) {
  const items = gestureListEl.querySelectorAll('.gesture-item');
  for (const el of items) {
    el.classList.toggle('active', el.dataset.gestureId === gestureId);
  }

  if (!gestureId) {
    gestureEmoji.textContent = state.mode === 'trend' ? '👎' : '✋';
    gestureLabel.textContent = state.sourceType
      ? state.mode === 'trend'
        ? 'Ikuti urutan emoji di layar'
        : 'Arahkan tangan ke kamera'
      : 'Siap mendeteksi tangan';
    return;
  }

  const info = getCurrentCatalog().find((g) => g.id === gestureId);
  if (info) {
    gestureEmoji.textContent = info.emoji;
    gestureLabel.textContent = `${info.effectName} aktif`;
  }
}

function drawTrendPromptBanner(ctx, width, height, activeGesture) {
  if (state.mode !== 'trend' || !state.showBanner) return;

  const steps = [
    { id: 'thumbs_down_2', label: '👎👎' },
    { id: 'point_up_2', label: '☝️☝️' },
    { id: 'hand_heart', label: '🫶' },
    { id: 'rock_2', label: '🤘🤘' },
    { id: 'pinch_2', label: '🤏🤏' },
  ];

  const boxW = Math.min(width * 0.78, 520);
  const boxH = 54;
  const x = (width - boxW) / 2;
  const y = Math.max(76, height * 0.14);

  ctx.save();
  // Red pill background matching TikTok prompt style
  ctx.fillStyle = 'rgba(220, 48, 48, 0.92)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 12);
  ctx.fill();
  ctx.shadowBlur = 0;

  const slotW = boxW / steps.length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  steps.forEach((step, idx) => {
    const cx = x + slotW * (idx + 0.5);
    const cy = y + boxH / 2 + 1;
    const isActive = activeGesture === step.id;

    if (isActive) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.roundRect(cx - slotW * 0.44, y + 5, slotW * 0.88, boxH - 10, 8);
      ctx.fill();
    }

    ctx.font = `${isActive ? 30 : 25}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(step.label, cx, cy);

    if (idx < steps.length - 1) {
      ctx.font = '700 22px "Space Grotesk", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillText(',', x + slotW * (idx + 1), cy + 3);
    }
  });

  ctx.restore();
}

function ensureAudioRouting() {
  if (!state.audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    state.audioCtx = new AudioCtx();
    state.audioSourceNode = state.audioCtx.createMediaElementSource(bgMusicPlayer);
    state.audioDestNode = state.audioCtx.createMediaStreamDestination();
    state.audioSourceNode.connect(state.audioCtx.destination);
    state.audioSourceNode.connect(state.audioDestNode);
  }
  if (state.audioCtx.state === 'suspended') {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioDestNode?.stream || null;
}

async function toggleMusic(forcePlay = null) {
  const shouldPlay = forcePlay !== null ? forcePlay : !state.musicPlaying;
  if (shouldPlay) {
    ensureAudioRouting();
    bgMusicPlayer.currentTime = 0;
    try {
      await bgMusicPlayer.play();
      state.musicPlaying = true;
    } catch (err) {
      showError(`Gagal memutar musik: ${err.message}`);
      state.musicPlaying = false;
    }
  } else {
    bgMusicPlayer.pause();
    state.musicPlaying = false;
  }
  musicBtn.classList.toggle('active', state.musicPlaying);
  musicBtn.textContent = `🎵 Lagu Trend: ${state.musicPlaying ? 'ON' : 'OFF'}`;
}

async function populateCameras() {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((d) => d.kind === 'videoinput');
    const prevValue = cameraSelect.value;
    cameraSelect.innerHTML = '';

    if (videoInputs.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Tidak ada kamera terdeteksi';
      cameraSelect.appendChild(opt);
      return;
    }

    videoInputs.forEach((dev, index) => {
      const opt = document.createElement('option');
      opt.value = dev.deviceId;
      opt.textContent = dev.label || `Kamera ${index + 1}`;
      cameraSelect.appendChild(opt);
    });

    if (prevValue && videoInputs.some((d) => d.deviceId === prevValue)) {
      cameraSelect.value = prevValue;
    }
  } catch {
    // Ignore enumerate error before permission granted
  }
}

function stopActiveCamera() {
  if (state.mediaStream) {
    state.mediaStream.getTracks().forEach((t) => t.stop());
    state.mediaStream = null;
  }
  webcamVideo.srcObject = null;

  if (state.ipSnapshotTimer) {
    clearTimeout(state.ipSnapshotTimer);
    state.ipSnapshotTimer = null;
  }
  ipCamImg.onload = null;
  ipCamImg.onerror = null;
  ipCamImg.removeAttribute('src');

  state.sourceType = null;
  stabilizer.reset();
  emptyState.classList.remove('hidden');
  highlightActiveGesture(null);
}

async function startWebcam() {
  showError('');
  stopActiveCamera();

  if (!navigator.mediaDevices?.getUserMedia) {
    showError('Browser tidak mendukung akses kamera (getUserMedia).');
    return;
  }

  try {
    const deviceId = cameraSelect.value;
    let videoConstraint;
    if (state.useFacingMode || !deviceId) {
      videoConstraint = { facingMode: state.facingMode, width: { ideal: 1280 }, height: { ideal: 720 } };
    } else {
      videoConstraint = { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } };
    }
    const constraints = { video: videoConstraint, audio: false };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    state.mediaStream = stream;
    webcamVideo.srcObject = stream;
    await webcamVideo.play();

    state.sourceType = 'webcam';
    emptyState.classList.add('hidden');
    effects.sound.ensureContext();
    await populateCameras();
  } catch (err) {
    showError(`Gagal membuka webcam: ${err.message}`);
  }
}

function buildIpCamSrc(rawUrl) {
  if (!useProxyCheckbox.checked) return rawUrl;
  return `/proxy?url=${encodeURIComponent(rawUrl)}`;
}

function startIpCamera() {
  showError('');
  const rawUrl = ipCamUrlInput.value.trim();
  if (!rawUrl) {
    showError('Masukkan URL stream kamera IP terlebih dahulu (misal: http://192.168.1.5:8080/video).');
    return;
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    showError('Format URL tidak valid. Pastikan diawali http:// atau https://');
    return;
  }

  stopActiveCamera();
  effects.sound.ensureContext();

  const isSnapshotUrl = /\.(jpg|jpeg|png)(\?.*)?$/i.test(parsed.pathname);
  const loadFrame = () => {
    const base = buildIpCamSrc(rawUrl);
    const sep = base.includes('?') ? '&' : '?';
    ipCamImg.src = isSnapshotUrl ? `${base}${sep}_ts=${Date.now()}` : base;
  };

  ipCamImg.onload = () => {
    if (state.sourceType !== 'ipcam') {
      state.sourceType = 'ipcam';
      emptyState.classList.add('hidden');
    }
    if (isSnapshotUrl && state.sourceType === 'ipcam') {
      state.ipSnapshotTimer = setTimeout(loadFrame, 45);
    }
  };

  ipCamImg.onerror = () => {
    if (state.sourceType === 'ipcam' && isSnapshotUrl) {
      state.ipSnapshotTimer = setTimeout(loadFrame, 400);
      return;
    }
    showError(
      'Gagal memuat stream Kamera IP. Cek apakah HP & laptop di Wi-Fi yang sama, URL benar, dan server IP Webcam aktif.'
    );
    stopActiveCamera();
  };

  loadFrame();
}

function drawCoverSource(ctx, source, srcWidth, srcHeight, dstWidth, dstHeight, mirror) {
  if (!srcWidth || !srcHeight) return;

  const srcRatio = srcWidth / srcHeight;
  const dstRatio = dstWidth / dstHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = srcWidth;
  let sHeight = srcHeight;

  if (srcRatio > dstRatio) {
    sWidth = srcHeight * dstRatio;
    sx = (srcWidth - sWidth) / 2;
  } else {
    sHeight = srcWidth / dstRatio;
    sy = (srcHeight - sHeight) / 2;
  }

  ctx.save();
  if (mirror) {
    ctx.translate(dstWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sWidth, sHeight, 0, 0, dstWidth, dstHeight);
  ctx.restore();
}

function getActiveSourceFrame() {
  if (state.sourceType === 'webcam' && webcamVideo.readyState >= 2) {
    return {
      el: webcamVideo,
      width: webcamVideo.videoWidth,
      height: webcamVideo.videoHeight,
    };
  }
  if (state.sourceType === 'ipcam' && ipCamImg.complete && ipCamImg.naturalWidth > 0) {
    return {
      el: ipCamImg,
      width: ipCamImg.naturalWidth,
      height: ipCamImg.naturalHeight,
    };
  }
  return null;
}

function renderLoop(now) {
  const dtMs = now - state.lastFrameTime;
  state.lastFrameTime = now;

  state.fpsCounter += 1;
  if (now - state.fpsWindowStart >= 500) {
    const fps = Math.round((state.fpsCounter * 1000) / (now - state.fpsWindowStart));
    fpsBadge.textContent = `${fps} FPS`;
    state.fpsCounter = 0;
    state.fpsWindowStart = now;
  }

  const width = stageCanvas.width;
  const height = stageCanvas.height;
  const frame = getActiveSourceFrame();

  if (frame) {
    drawCoverSource(captureCtx, frame.el, frame.width, frame.height, width, height, state.mirror);
    stageCtx.drawImage(captureCanvas, 0, 0, width, height);

    let handsLandmarks = [];
    if (state.detector) {
      const ts = Math.max(state.lastDetectTs + 1, Math.floor(now));
      state.lastDetectTs = ts;
      try {
        const result = state.detector.detectForVideo(captureCanvas, ts);
        handsLandmarks = result?.landmarks || [];
      } catch {
        handsLandmarks = [];
      }
    }

    const rawDetection = classifyHands(handsLandmarks, state.mode);
    const stableGesture = stabilizer.update(rawDetection.gesture);
    highlightActiveGesture(stableGesture);

    effects.updateAndRender(
      stageCtx,
      width,
      height,
      { ...rawDetection, gesture: stableGesture },
      dtMs
    );

    if (state.showSkeleton && handsLandmarks.length > 0) {
      drawHandSkeleton(stageCtx, handsLandmarks, width, height, effects.getTheme().primary);
    }

    drawTrendPromptBanner(stageCtx, width, height, stableGesture);
  } else {
    stageCtx.fillStyle = '#05070c';
    stageCtx.fillRect(0, 0, width, height);
    drawTrendPromptBanner(stageCtx, width, height, null);
  }

  requestAnimationFrame(renderLoop);
}

function pickRecordingFormat() {
  if (typeof MediaRecorder?.isTypeSupported !== 'function') {
    return { mimeType: '', ext: 'mp4', label: 'MP4' };
  }

  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4' },
    { mimeType: 'video/mp4;codecs=h264,aac', ext: 'mp4', label: 'MP4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4', label: 'MP4' },
    { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4', label: 'MP4' },
    { mimeType: 'video/mp4', ext: 'mp4', label: 'MP4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WEBM' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WEBM' },
    { mimeType: 'video/webm', ext: 'webm', label: 'WEBM' },
  ];

  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) {
      return item;
    }
  }
  return { mimeType: '', ext: 'mp4', label: 'MP4' };
}

async function toggleRecording() {
  if (state.mediaRecorder && state.mediaRecorder.state === 'recording') {
    state.mediaRecorder.stop();
    if (state.musicPlaying) {
      await toggleMusic(false);
    }
    return;
  }

  if (!state.sourceType) {
    showError('Aktifkan kamera terlebih dahulu sebelum merekam video.');
    return;
  }

  if (typeof stageCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    showError('Browser perangkat ini belum mendukung perekaman video canvas langsung. Gunakan tombol 📸 Foto atau screen recorder HP.');
    return;
  }

  const canvasStream = stageCanvas.captureStream(30);
  const audioStream = ensureAudioRouting();
  if (state.mode === 'trend' && !state.musicPlaying) {
    await toggleMusic(true);
  }

  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...(audioStream ? audioStream.getAudioTracks() : []),
  ]);

  let format = pickRecordingFormat();
  let recorder;
  try {
    const options = { videoBitsPerSecond: 4_000_000 };
    if (format.mimeType) options.mimeType = format.mimeType;
    recorder = new MediaRecorder(combinedStream, options);
  } catch {
    format = { mimeType: '', ext: 'mp4', label: 'VIDEO' };
    recorder = new MediaRecorder(combinedStream);
  }

  const actualMime = recorder.mimeType || format.mimeType || 'video/mp4';
  const ext = actualMime.includes('mp4') ? 'mp4' : actualMime.includes('webm') ? 'webm' : format.ext;
  const label = ext.toUpperCase();

  state.recordedChunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      state.recordedChunks.push(e.data);
    }
  };

  recorder.onstop = () => {
    clearInterval(state.recTimerInterval);
    recordingIndicator.classList.add('hidden');
    recordBtn.classList.remove('recording');
    recordBtn.textContent = '● Rekam Video';

    const blob = new Blob(state.recordedChunks, { type: actualMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `kaugoreskan-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  state.mediaRecorder = recorder;
  recorder.start(250);
  state.recStartTime = Date.now();
  recordingIndicator.classList.remove('hidden');
  recordBtn.classList.add('recording');
  recordBtn.textContent = '■ Stop Rekam';

  state.recTimerInterval = setInterval(() => {
    const elapsedSec = Math.floor((Date.now() - state.recStartTime) / 1000);
    const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const ss = String(elapsedSec % 60).padStart(2, '0');
    recTimer.textContent = `REC ${label} ${mm}:${ss}`;
  }, 300);
}

function takeSnapshot() {
  if (!state.sourceType) {
    showError('Aktifkan kamera terlebih dahulu untuk mengambil foto.');
    return;
  }
  const a = document.createElement('a');
  a.href = stageCanvas.toDataURL('image/png');
  a.download = `kaugoreskan-${Date.now()}.png`;
  a.click();
}

function setupEventListeners() {
  togglePanelBtn.addEventListener('click', () => {
    workspaceEl.classList.toggle('panel-collapsed');
  });

  tabWebcam.addEventListener('click', () => {
    tabWebcam.classList.add('active');
    tabIpCam.classList.remove('active');
    webcamPane.classList.add('active');
    ipCamPane.classList.remove('active');
  });

  tabIpCam.addEventListener('click', () => {
    tabIpCam.classList.add('active');
    tabWebcam.classList.remove('active');
    ipCamPane.classList.add('active');
    webcamPane.classList.remove('active');
  });

  refreshCamBtn.addEventListener('click', populateCameras);
  cameraSelect.addEventListener('change', () => {
    state.useFacingMode = false;
  });
  startWebcamBtn.addEventListener('click', () => {
    state.useFacingMode = false;
    startWebcam();
  });
  flipCameraBtn.addEventListener('click', () => {
    state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
    state.useFacingMode = true;
    state.mirror = state.facingMode === 'user';
    mirrorBtn.classList.toggle('active', state.mirror);
    mirrorBtn.textContent = `Mirror: ${state.mirror ? 'ON' : 'OFF'}`;
    startWebcam();
  });
  quickStartCamBtn.addEventListener('click', startWebcam);
  stopCamBtn.addEventListener('click', stopActiveCamera);

  startIpCamBtn.addEventListener('click', startIpCamera);
  stopIpCamBtn.addEventListener('click', stopActiveCamera);

  musicBtn.addEventListener('click', () => toggleMusic());

  bannerBtn.addEventListener('click', () => {
    state.showBanner = !state.showBanner;
    bannerBtn.classList.toggle('active', state.showBanner);
    bannerBtn.textContent = `Banner Emoji: ${state.showBanner ? 'ON' : 'OFF'}`;
  });

  ratioBtn.addEventListener('click', () => {
    state.portrait = !state.portrait;
    updateCanvasDimensions();
  });

  mirrorBtn.addEventListener('click', () => {
    state.mirror = !state.mirror;
    mirrorBtn.classList.toggle('active', state.mirror);
    mirrorBtn.textContent = `Mirror: ${state.mirror ? 'ON' : 'OFF'}`;
  });

  skeletonBtn.addEventListener('click', () => {
    state.showSkeleton = !state.showSkeleton;
    skeletonBtn.classList.toggle('active', state.showSkeleton);
    skeletonBtn.textContent = `Kerangka Jari: ${state.showSkeleton ? 'ON' : 'OFF'}`;
  });

  soundBtn.addEventListener('click', () => {
    effects.sound.enabled = !effects.sound.enabled;
    soundBtn.classList.toggle('active', effects.sound.enabled);
    soundBtn.textContent = `Suara Efek: ${effects.sound.enabled ? 'ON' : 'OFF'}`;
  });

  recordBtn.addEventListener('click', toggleRecording);
  snapshotBtn.addEventListener('click', takeSnapshot);

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      stageWrapper.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  modeSelect.addEventListener('change', (e) => {
    state.mode = e.target.value;
    stabilizer.reset();
    freeModeOptions.classList.toggle('hidden', state.mode !== 'free');
    bannerBtn.classList.toggle('hidden', state.mode !== 'trend');
    buildGestureListUI();
    highlightActiveGesture(null);
  });

  themeSelect.addEventListener('change', (e) => {
    effects.setTheme(e.target.value);
  });

  customTextInput.addEventListener('input', (e) => {
    effects.setCustomText(e.target.value);
  });

  customAudioInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (state.customAudioUrl) {
      URL.revokeObjectURL(state.customAudioUrl);
    }
    state.customAudioUrl = URL.createObjectURL(file);
    bgMusicPlayer.src = state.customAudioUrl;
    if (state.musicPlaying) {
      toggleMusic(true);
    }
  });

  resetAudioBtn.addEventListener('click', () => {
    if (state.customAudioUrl) {
      URL.revokeObjectURL(state.customAudioUrl);
      state.customAudioUrl = null;
    }
    bgMusicPlayer.src = './media/kaugoreskan.mp4';
    if (state.musicPlaying) {
      toggleMusic(true);
    }
  });
}

async function init() {
  if (window.location.protocol === 'https:' && window.location.hostname !== 'localhost') {
    ipCamHttpsNotice?.classList.remove('hidden');
  }
  updateCanvasDimensions();
  buildGestureListUI();
  bindGestureListEvents();
  setupEventListeners();
  await populateCameras();
  requestAnimationFrame(renderLoop);

  try {
    state.detector = await createHandDetector();
    modelStatusBadge.textContent = 'AI Tangan Siap';
    modelStatusBadge.className = 'status-pill status-ready';
  } catch (err) {
    modelStatusBadge.textContent = 'Gagal Memuat AI';
    modelStatusBadge.className = 'status-pill status-error';
    showError(`Gagal memuat model deteksi tangan MediaPipe: ${err.message}`);
  }
}

init();
