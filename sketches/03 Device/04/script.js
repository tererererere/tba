const sheet = document.getElementById("sheet");
const grid = document.getElementById("grid");
const info = document.getElementById("weightValue");
const speechInfo = document.getElementById("speechStatus");

// --- IMPOSTAZIONI PRINCIPALI ---
const MAX_WORDS = 0;           // 0 = tutta la frase; oppure un numero (es. 4) per limitare le parole
const SPELLING_SPEED = 28;     // ms tra una lettera e la successiva (più basso = meno delay)
const PHRASE_MERGE_GAP = 1200; // ms di pausa entro cui parole consecutive restano nella stessa frase
const KEEP_SPACES = true;      // true = lascia una cella vuota tra le parole

let audioCtx = null;
let currentWeight = 100;
let targetText = "X";
let displayedText = "X";

// stato della frase corrente
let sessionFinalChunks = [];
let lastSpeechTimestamp = 0;
let awaitingNewPhrase = false;

// trasforma un numero da un intervallo (a, b) a un altro (c, d), restando dentro c-d
function map(value, a, b, c, d) {
  const t = Math.min(Math.max((value - a) / (b - a), 0), 1);
  return c + t * (d - c);
}

// adatta colonne, righe e dimensione del font al numero di caratteri nel foglio 7:10
function updateGridLayout() {
  const count = Math.max(grid.children.length, 1);
  const cols = count <= 3 ? 1 : Math.max(2, Math.round(Math.sqrt(count * 0.7)));
  const rows = Math.ceil(count / cols);
  grid.style.setProperty("--rows", rows);


  grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

  const cellWidth = sheet.clientWidth / cols;
  const cellHeight = sheet.clientHeight / rows;
  const fontSize = Math.min(cellWidth * 0.85, cellHeight * 0.82);

  for (const glyph of grid.children) {
    glyph.style.fontSize = `${fontSize}px`;
    glyph.style.fontVariationSettings = `"ital" 0, "wdth" 0, "wght" ${currentWeight}`;
  }
}

// aggiorna il testo bersaglio preservando le lettere già scritte in comune
function setTargetPhrase(rawText) {
  let words = rawText.trim().split(/\s+/).filter(Boolean);
  if (MAX_WORDS > 0) {
    words = words.slice(-MAX_WORDS);
  }

  const separator = KEEP_SPACES ? " " : "";
  const cleanText = words
    .join(separator)
    .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, "")
    .toUpperCase();

  if (!cleanText || cleanText === targetText) return;

  let commonLen = 0;
  while (
    commonLen < displayedText.length &&
    commonLen < cleanText.length &&
    displayedText[commonLen] === cleanText[commonLen]
  ) {
    commonLen++;
  }

  while (grid.children.length > commonLen) {
    grid.removeChild(grid.lastChild);
  }
  displayedText = cleanText.slice(0, commonLen);
  targetText = cleanText;

  updateGridLayout();
}

// aggiunge una lettera alla volta fino a completare targetText
setInterval(() => {
  if (displayedText.length >= targetText.length) return;

  const nextChar = targetText[displayedText.length];
  displayedText += nextChar;

  const div = document.createElement("div");
  div.className = "glyph";
  div.textContent = nextChar === " " ? "\u00A0" : nextChar;
  grid.appendChild(div);

  updateGridLayout();
}, SPELLING_SPEED);

window.addEventListener("resize", updateGridLayout);
updateGridLayout();

function startSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    speechInfo.textContent = "Speech: non supportato dal browser";
    return;
  }

  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const recognition = new SpeechRecognition();
  recognition.lang = "it-IT";
  recognition.continuous = !isSafari;
  recognition.interimResults = true;

  let shouldRestart = true;
  let processedResultIndex = 0;

  recognition.onstart = () => {
    processedResultIndex = 0;
    speechInfo.textContent = "Speech: in ascolto...";
  };

  recognition.onresult = (event) => {
    const now = Date.now();

    // se la frase precedente era conclusa ed è passato abbastanza tempo, inizia una nuova frase
    if (awaitingNewPhrase) {
      if (now - lastSpeechTimestamp > PHRASE_MERGE_GAP) {
        sessionFinalChunks = [];
      }
      awaitingNewPhrase = false;
    }

    let interimChunk = "";
    for (let i = processedResultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0].transcript.trim();

      if (result.isFinal) {
        if (text) sessionFinalChunks.push(text);
        processedResultIndex = i + 1;
      } else if (text) {
        interimChunk += (interimChunk ? " " : "") + text;
      }
    }

    lastSpeechTimestamp = now;

    const fullPhrase = [...sessionFinalChunks, interimChunk].filter(Boolean).join(" ");
    if (fullPhrase) {
      speechInfo.textContent = "Speech: " + fullPhrase;
      setTargetPhrase(fullPhrase);
    }

    if (processedResultIndex === event.results.length) {
      awaitingNewPhrase = true;
    }
  };

  recognition.onerror = (event) => {
    if (event.error === "no-speech") return;

    speechInfo.textContent = "Speech error: " + event.error;

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed" ||
      event.error === "audio-capture"
    ) {
      shouldRestart = false;
    }
  };

  recognition.onend = () => {
    if (!shouldRestart) return;
    setTimeout(() => {
      try {
        recognition.start();
      } catch (_) {}
    }, 200);
  };

  try {
    recognition.start();
  } catch (err) {
    speechInfo.textContent = "Speech error: " + err.message;
  }
}

async function start() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const analyser = audioCtx.createAnalyser();
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);

    setTimeout(startSpeechRecognition, 400);

    function loop() {
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      analyser.getByteTimeDomainData(data);

      let sum = 0;
      for (const v of data) sum += Math.abs(v - 128) / 128;
      const volume = sum / data.length;

      currentWeight = map(volume, 0, 0.2, 100, 900);

      for (const glyph of grid.children) {
        glyph.style.fontVariationSettings = `"ital" 0, "wdth" 0, "wght" ${currentWeight}`;
      }
      info.textContent = "Volume: " + volume.toFixed(2) + " / Weight: " + Math.round(currentWeight);

      requestAnimationFrame(loop);
    }
    loop();
  } catch (error) {
    info.textContent = "Error: " + error.message;
  }
}

window.addEventListener("pointerdown", () => {
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
});

start();