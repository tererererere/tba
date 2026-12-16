const video = document.getElementById("webcam");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");

const tendinaSx = document.querySelector(".tendina.sinistra");
const tendinaDx = document.querySelector(".tendina.destra");
const glyphs = document.querySelectorAll(".glyph");

const distanceEl = document.getElementById("distanceValue");
const aperturaEl = document.getElementById("aperturaValue");
const typeEl = document.getElementById("typeValue");

// soglie zona alta (distanza tra i due indici rispetto alla larghezza della webcam)
const DIST_TENDINE_CHIUSE = 0.08;
const DIST_TENDINE_APERTE = 0.65;

// soglie zona bassa - mano destra (rapporto distanza pollice-indice / lunghezza palmo)
const PINCH_FONT_VICINI = 0.25;
const PINCH_FONT_LONTANI = 1.15;

// soglie zona bassa - mano sinistra (isteresi per evitare doppi tap)
const TAP_CHIUDI = 0.28; // sotto questa soglia scatta il tap
const TAP_APRI = 0.45;   // devi riaprire oltre questa soglia prima del tap successivo

// valori di riposo del carattere
const BASE_WGHT = 900;
const BASE_WDTH = 100;
const BASE_ITAL = 0;

let detector;

// stati correnti
let aperturaCorrente = 0; // 0 = chiuse, 100 = aperte
let unlockedCount = 0;    // quante lettere sono sbloccate in diretta (0..9)
let isLeftPinched = false;

// stato smorzato indipendente per ogni lettera
const glyphStates = Array.from(glyphs, () => ({
	wght: BASE_WGHT,
	wdth: BASE_WDTH,
	ital: BASE_ITAL,
}));

function distance(a, b) {
	return Math.hypot(a.x - b.x, a.y - b.y);
}

function map(value, a, b, c, d) {
	const t = Math.min(Math.max((value - a) / (b - a), 0), 1);
	return c + t * (d - c);
}

// rapporto tra distanza pollice-indice e lunghezza del palmo (indipendente dalla distanza dalla webcam)
function getPinchRatio(keypoints) {
	const thumbTip = keypoints[4];
	const indexTip = keypoints[8];
	const wrist = keypoints[0];
	const middleMcp = keypoints[9];

	const palmSize = Math.max(distance(wrist, middleMcp), 1);
	return distance(thumbTip, indexTip) / palmSize;
}

// sblocca una lettera in più; al tap che arriva al "!" azzera tutto
function triggerUnlockTap() {
	if (unlockedCount < glyphs.length - 1) {
		unlockedCount++;
	} else {
		unlockedCount = 0;
	}
}

function drawAxis(a, b, color) {
	ctx.strokeStyle = color;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(a.x, a.y);
	ctx.lineTo(b.x, b.y);
	ctx.stroke();
}

async function detect() {
	const hands = await detector.estimateHands(video, { flipHorizontal: false });

	ctx.clearRect(0, 0, canvas.width, canvas.height);

	const midY = canvas.height / 2;
	const midX = canvas.width / 2;

	const topIndices = [];
	let bottomRightHand = null; // destra nell'anteprima specchiata -> controllo peso font
	let bottomLeftHand = null;  // sinistra nell'anteprima specchiata -> tap di sblocco

	for (const hand of hands) {
		const keypoints = hand.keypoints;
		const indexTip = keypoints[8];

		if (indexTip.y < midY) {
			topIndices.push(indexTip);
		} else {
			// l'anteprima #cam è specchiata con scaleX(-1):
			// x < midX = lato destro visivo (mano destra) | x >= midX = lato sinistro visivo (mano sinistra)
			if (indexTip.x < midX) {
				if (!bottomRightHand) bottomRightHand = keypoints;
			} else {
				if (!bottomLeftHand) bottomLeftHand = keypoints;
			}
		}
	}

	// --- 1. TENDINE (zona alta: 2 indici) ---
	let aperturaTarget = 0;

	if (topIndices.length >= 2) {
		drawAxis(topIndices[0], topIndices[1], "lime");
		const normDistTop = distance(topIndices[0], topIndices[1]) / canvas.width;
		aperturaTarget = map(normDistTop, DIST_TENDINE_CHIUSE, DIST_TENDINE_APERTE, 0, 100);
		if (distanceEl) distanceEl.textContent = "Distanza tendine: " + normDistTop.toFixed(2);
	} else {
		if (distanceEl) distanceEl.textContent = "Distanza tendine: - (2 mani in alto)";
	}

	aperturaCorrente += (aperturaTarget - aperturaCorrente) * 0.2;
	if (aperturaCorrente < 0.1) aperturaCorrente = 0;

	tendinaSx.style.transform = `translateX(${-aperturaCorrente}%)`;
	tendinaDx.style.transform = `translateX(${aperturaCorrente}%)`;
	if (aperturaEl) aperturaEl.textContent = "Apertura: " + Math.round(aperturaCorrente) + "%";

	// --- 2. TAP DI SBLOCCO (zona bassa sinistra: pollice + indice) ---
	if (bottomLeftHand) {
		const pinchTap = getPinchRatio(bottomLeftHand);

		if (!isLeftPinched && pinchTap < TAP_CHIUDI) {
			isLeftPinched = true;
			triggerUnlockTap();
		} else if (isLeftPinched && pinchTap > TAP_APRI) {
			isLeftPinched = false;
		}

		drawAxis(bottomLeftHand[4], bottomLeftHand[8], isLeftPinched ? "magenta" : "yellow");
	} else {
		isLeftPinched = false;
	}

	// --- 3. FONT IN DIRETTA SULLE LETTERE SBLOCCATE (zona bassa destra: pollice + indice) ---
	let wghtTarget = BASE_WGHT;
	let wdthTarget = BASE_WDTH;
	let italTarget = BASE_ITAL;

	if (bottomRightHand) {
		drawAxis(bottomRightHand[4], bottomRightHand[8], "cyan");
		const pinchFont = getPinchRatio(bottomRightHand);

		// vicini -> wght 80, wdth 62, ital 1 | lontani -> wght 900, wdth 100, ital 0
		wghtTarget = map(pinchFont, PINCH_FONT_VICINI, PINCH_FONT_LONTANI, 80, BASE_WGHT);
		wdthTarget = map(pinchFont, PINCH_FONT_VICINI, PINCH_FONT_LONTANI, 62, BASE_WDTH);
		italTarget = map(pinchFont, PINCH_FONT_VICINI, PINCH_FONT_LONTANI, 1, BASE_ITAL);
	}

	for (let i = 0; i < glyphs.length; i++) {
		const isUnlocked = i < unlockedCount;
		const tWght = isUnlocked ? wghtTarget : BASE_WGHT;
		const tWdth = isUnlocked ? wdthTarget : BASE_WDTH;
		const tItal = isUnlocked ? italTarget : BASE_ITAL;

		const st = glyphStates[i];
		st.wght += (tWght - st.wght) * 0.2;
		st.wdth += (tWdth - st.wdth) * 0.2;
		st.ital += (tItal - st.ital) * 0.2;

		if (Math.abs(st.wght - BASE_WGHT) < 0.5 && tWght === BASE_WGHT) st.wght = BASE_WGHT;
		if (Math.abs(st.wdth - BASE_WDTH) < 0.1 && tWdth === BASE_WDTH) st.wdth = BASE_WDTH;
		if (st.ital < 0.005 && tItal === BASE_ITAL) st.ital = BASE_ITAL;

		glyphs[i].style.fontVariationSettings = `"wght" ${st.wght.toFixed(1)}, "wdth" ${st.wdth.toFixed(1)}, "ital" ${st.ital.toFixed(2)}`;
	}

	if (typeEl) {
		typeEl.textContent = `Sbloccate: ${unlockedCount}/${glyphs.length - 1} | wght ${Math.round(wghtTarget)} | wdth ${Math.round(wdthTarget)} | ital ${italTarget.toFixed(2)}`;
	}

	requestAnimationFrame(detect);
}

async function start() {
	try {
		await tf.setBackend("webgl");
		await tf.ready();

		detector = await handPoseDetection.createDetector(
			handPoseDetection.SupportedModels.MediaPipeHands,
			{
				runtime: "mediapipe",
				solutionPath: "https://cdn.jsdelivr.net/npm/@mediapipe/hands",
				modelType: "full",
				maxHands: 4,
			},
		);

		video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
		video.addEventListener("loadeddata", () => {
			canvas.width = video.videoWidth;
			canvas.height = video.videoHeight;
			detect();
		});
	} catch (error) {
		if (distanceEl) distanceEl.textContent = "Error: " + error.message;
	}
}

start();