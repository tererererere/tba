// ogni quanti millisecondi cambia numero (deve essere uguale alla transition nel CSS)
const STEP = 90;

document.querySelectorAll(".cell").forEach((cell) => {
	const glyph = cell.querySelector(".glyph");
	let n = 0; // il numero mostrato adesso
	let dir = 1; // 1 = sale, -1 = scende
	let timer = null; // il conto in corso (null = la cella è ferma)
	let inside = false; // il mouse è sopra la cella?

	// mostra il numero e imposta il peso: 0 = 100 (light), 9 = 900 (black)
	function show() {
		glyph.textContent = n;
		glyph.style.fontVariationSettings = '"wght" ' + Math.round(100 + (n * 800) / 9);
	}

	// ferma il conto e spegne la cella
	function stop() {
		clearInterval(timer);
		timer = null;
		cell.classList.remove("attiva");
	}

	// un passo del conto: arrivato a 9 inverte, arrivato a 0 inverte di nuovo.
	// se il mouse non è più sopra la cella, tornato a 0 il conto finisce
	function step() {
		n += dir;
		if (n === 9) dir = -1;
		if (n === 0) dir = 1;
		show();
		if (n === 0 && !inside) stop();
	}

	// entra il mouse: se il conto non è già in corso, parte
	cell.addEventListener("mouseenter", () => {
		inside = true;
		cell.classList.add("attiva");
		if (!timer) timer = setInterval(step, STEP);
	});

	// esce il mouse: il conto non si ferma, finisce il giro da solo
	cell.addEventListener("mouseleave", () => {
		inside = false;
	});
});