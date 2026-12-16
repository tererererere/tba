// === PARAMETRI REGOLABILI ===
const ROWS = 32;
const COLS = 23;

// Escursione del peso del variable font in base all'apertura della mano
const WGHT_CLOSED = 900; // mano chiusa = bold/black
const WGHT_OPEN = 200;   // mano aperta = extra-light
const BASE_WDTH = 100;   // larghezza fissa

// Soglie di apertura della mano (rapporto tra lunghezza dita e grandezza palmo)
const FIST_CLOSED = 1.1;     // sotto questo valore = pugno chiuso (tutto nero)
const PALM_OPEN = 1.75;      // sopra questo valore = palmo completamente aperto

// Ritmo e geometria dell'onda vettoriale
const WAVE_SPEED = 3.4;      // velocità con cui gli anelli escono dal centro
const WAVE_FREQ = 11.5;      // numero di anelli visibili (più alto = onde più fitte)
const WAVE_THRESHOLD = 0.55; // spessore della fascia bianca (0.35 = larga, 0.7 = sottile)
const SMOOTHING = 0.14;      // reattività apertura/chiusura pugno

// Stile delle linee della mano sulla webcam
const HAND_LINE_COLOR = "aqua"; // blu nitido
const HAND_LINE_WIDTH = 2;       // molto fine (prova 1 per ancora più sottile, 1.8 per più marcata)

// === ELEMENTI DOM ===
const video = document.getElementById("webcam");
const valueEl = document.getElementById("value");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");

// Pre-calcoliamo distanza dal centro e angolo per ogni casella (.cell)
const MAX_DIST = Math.hypot(0.7, 1.0); // rispetta le proporzioni 7:10 del foglio
const cells = Array.from(document.querySelectorAll(".cell")).map((cellEl, index) => {
  const row = Math.floor(index / COLS);
  const col = index % COLS;

  const dx = ((col - (COLS - 1) / 2) / ((COLS - 1) / 2)) * 0.7;
  const dy = (row - (ROWS - 1) / 2) / ((ROWS - 1) / 2);
  const distFromCenter = Math.hypot(dx, dy);

  const glyphEl = cellEl.querySelector(".glyph");
  glyphEl.style.fontVariationSettings = `"wght" ${WGHT_CLOSED}, "wdth" ${BASE_WDTH}, "ital" 0`;

  return {
    cellEl,
    glyphEl,
    dist: distFromCenter,
    angle: Math.atan2(dy, dx),
    isOn: false,
  };
});

// === STATO ===
let detector = null;
let targetAmount = 0; // 0 = pugno chiuso, 1 = palmo aperto
let smoothAmount = 0;
let waveTime = 0;
let isBlack = true;
let lastFrameTime = performance.now();

// === FUNZIONI DI UTILITÀ ===
function map(v, a, b, c, d) {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return c + t * (d - c);
}

function dist(p, q) {
  return Math.hypot(p.x - q.x, p.y - q.y);
}

// Percorsi continui della mano (le 5 dita + l'arco del palmo)
const HAND_PATHS = [
  [0, 1, 2, 3, 4],     // pollice
  [0, 5, 6, 7, 8],     // indice
  [0, 9, 10, 11, 12],  // medio
  [0, 13, 14, 15, 16], // anulare
  [0, 17, 18, 19, 20], // mignolo
  [5, 9, 13, 17],      // arco morbido del palmo
];

const FINGERTIPS = [8, 12, 16, 20];

// Disegna una curva fluida e sinuosa passante per i punti intermedi del percorso
function drawSmoothPath(pts) {
  if (pts.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);

  for (let i = 1; i < pts.length - 2; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }

  const last = pts.length - 1;
  ctx.quadraticCurveTo(pts[last - 1].x, pts[last - 1].y, pts[last].x, pts[last].y);
  ctx.stroke();
}

// Disegna la mano sull'anteprima webcam: sole linee blu sottili e sinuose, senza punti
function drawHand(k) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = HAND_LINE_COLOR;
  ctx.lineWidth = HAND_LINE_WIDTH;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  HAND_PATHS.forEach((indices) => {
    const pts = indices.map((idx) => k[idx]);
    drawSmoothPath(pts);
  });
}

// === RILEVAMENTO WEBCAM (PALMO APERTO VS PUGNO) ===
async function detect() {
  const hands = await detector.estimateHands(video, { flipHorizontal: false });

  if (hands.length > 0) {
    const k = hands[0].keypoints;
    const wrist = k[0];
    const middleBase = k[9];
    const handSize = dist(wrist, middleBase);

    if (handSize > 0.001) {
      const avgTipDist =
        FINGERTIPS.reduce((sum, idx) => sum + dist(wrist, k[idx]), 0) / FINGERTIPS.length;
      const openness = avgTipDist / handSize;

      targetAmount = map(openness, FIST_CLOSED, PALM_OPEN, 0, 1);
      if (valueEl) {
        valueEl.textContent = `Palm: ${openness.toFixed(2)} (${Math.round(targetAmount * 100)}%)`;
      }
    }

    drawHand(k);
  } else {
    targetAmount = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (valueEl) {
      valueEl.textContent = "Palm: -";
    }
  }

  requestAnimationFrame(detect);
}

// === ANIMAZIONE VETTORIALE DELLE CASELLE BIANCHE + PESO ===
function resetGrid() {
  const defaultVariation = `"wght" ${WGHT_CLOSED}, "wdth" ${BASE_WDTH}, "ital" 0`;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (c.isOn) {
      c.cellEl.classList.remove("on");
      c.glyphEl.style.fontVariationSettings = defaultVariation;
      c.isOn = false;
    }
  }
  waveTime = 0;
}

function updateGrid(t, amount) {
  // Il raggio attivo si apre e si chiude radialmente dal centro
  const activeRadius = map(amount, 0, 1, -0.15, 1.2);

  // Calcola wght (900 a mano chiusa -> 200 a mano aperta) con wdth fisso a 100
  const wght = map(amount, 0, 1, WGHT_CLOSED, WGHT_OPEN).toFixed(0);
  const variation = `"wght" ${wght}, "wdth" ${BASE_WDTH}, "ital" 0`;

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];

    // 1. Deformazione sinuosa del profilo radiale
    const organicWarp =
      0.1 * Math.sin(c.angle * 3 + t * 1.1) +
      0.05 * Math.cos(c.angle * 5 - t * 0.7);

    const warpedDist = c.dist + organicWarp;
    const warpedNormDist = warpedDist / MAX_DIST;

    // 2. Onda in loop continuo dal centro verso l'esterno
    const phase = warpedDist * WAVE_FREQ - t * WAVE_SPEED;
    const wave = (Math.cos(phase) + 1) * 0.5;

    // 3. Accensione vettoriale netta della casella bianca e aggiornamento peso del font
    const shouldBeOn = warpedNormDist <= activeRadius && wave >= WAVE_THRESHOLD;

    if (shouldBeOn) {
      if (!c.isOn) {
        c.cellEl.classList.add("on");
        c.isOn = true;
      }
      c.glyphEl.style.fontVariationSettings = variation;
    } else if (c.isOn) {
      c.cellEl.classList.remove("on");
      c.isOn = false;
    }
  }
}

function animate(now) {
  const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;

  smoothAmount += (targetAmount - smoothAmount) * SMOOTHING;

  if (smoothAmount < 0.005) {
    smoothAmount = 0;
    if (!isBlack) {
      resetGrid();
      isBlack = true;
    }
  } else {
    isBlack = false;
    waveTime += dt;
    updateGrid(waveTime, smoothAmount);
  }

  requestAnimationFrame(animate);
}

// === AVVIO WEBCAM E MODELLO MEDIAPIPE ===
async function init() {
  try {
    await tf.setBackend("webgl");
    await tf.ready();
    detector = await handPoseDetection.createDetector(
      handPoseDetection.SupportedModels.MediaPipeHands,
      {
        runtime: "mediapipe",
        solutionPath: "https://cdn.jsdelivr.net/npm/@mediapipe/hands",
        modelType: "full",
        maxHands: 1,
      },
    );
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: "user" },
    });
    video.addEventListener("loadeddata", () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      detect();
    });
  } catch (e) {
    if (valueEl) {
      valueEl.textContent = "Error: " + e.message;
    }
    console.error(e);
  }
}

resetGrid();
requestAnimationFrame(animate);
init();