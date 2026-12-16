const video = document.getElementById("webcam");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");
const glyphs = document.querySelectorAll(".glyph");
const weightEl = document.getElementById("weightValue");
const widthEl = document.getElementById("widthValue");

let detector;

// trasforma un numero da un intervallo (a, b) a un altro (c, d), restando dentro c-d
function map(value, a, b, c, d) {
  const t = Math.min(Math.max((value - a) / (b - a), 0), 1);
  return c + t * (d - c);
}

// disegna lo scheletro (linee bianche), i punti in rosso e il centro delle spalle in verde
function drawBody(points, center) {
  ctx.strokeStyle = "white";
  ctx.lineWidth = 3;
  const pairs = poseDetection.util.getAdjacentPairs(poseDetection.SupportedModels.MoveNet);
  for (const [i, j] of pairs) {
    if (points[i].score < 0.3 || points[j].score < 0.3) continue;
    ctx.beginPath();
    ctx.moveTo(points[i].x, points[i].y);
    ctx.lineTo(points[j].x, points[j].y);
    ctx.stroke();
  }

  ctx.fillStyle = "red";
  for (const p of points) {
    if (p.score < 0.3) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "lime";
  ctx.beginPath();
  ctx.arc(center.x, center.y, 10, 0, Math.PI * 2);
  ctx.fill();
}

async function detect() {
  const poses = await detector.estimatePoses(video, { flipHorizontal: false });

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  weightEl.textContent = "Weight: no body";

  for (const pose of poses) {
    const points = pose.keypoints;

    // spalla sinistra (5) e destra (6)
    const leftShoulder = points[5];
    const rightShoulder = points[6];

    if (leftShoulder.score < 0.3 || rightShoulder.score < 0.3) {
      drawBody(points, { x: -100, y: -100 });
      continue;
    }

    // il centro del corpo: il punto a metà tra le due spalle
    const center = {
      x: (leftShoulder.x + rightShoulder.x) / 2,
      y: (leftShoulder.y + rightShoulder.y) / 2,
    };

    // la dimensione del corpo: larghezza delle spalle divisa per la larghezza del video.
    // più il corpo è vicino alla camera, più è grande
    const bodySize =
      Math.hypot(leftShoulder.x - rightShoulder.x, leftShoulder.y - rightShoulder.y) / canvas.width;

    // bodySize va da 0.15 (lontano) a 0.5 (vicino), il weight da 100 (sottile) a 900 (bold)
    const weight = map(bodySize, 0.15, 0.5, 900, 100);
    const fontSize = map(bodySize, 0.15, 0.5, 3.8, 0.5);

    const width = map(bodySize, 0.15, 0.5, 100, 62);

    const variation = `"wdth" ${width}, "wght" ${weight}`;
    for (const g of glyphs) {
      g.style.fontVariationSettings = variation;
      if (!g.classList.contains("asterisk")) {
        g.style.fontSize = fontSize + "vh";
        g.classList.toggle("epigr", fontSize > 2.15);
      }
    }

    weightEl.textContent = "Weight: " + Math.round(weight) + " (" + bodySize.toFixed(2) + ")";
    /* widthEl.textContent = "Width: " + Math.round(width) + " (" + bodySize.toFixed(2) + ")"; */

    drawBody(points, center);
  }

  requestAnimationFrame(detect);
}

async function start() {
  try {
    await tf.setBackend("webgl");
    await tf.ready();

    detector = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
      modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
    });

    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
    video.addEventListener("loadeddata", () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      detect();
    });
  } catch (error) {
    weightEl.textContent = "Error: " + error.message;
  }
}

start();