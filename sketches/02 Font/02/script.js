
const STEP = 90;

document.querySelectorAll(".cell").forEach((cell) => {
	const glyph = cell.querySelector(".glyph");
	let n = 0; 
	let dir = 1; 
	let timer = null; 
	let inside = false; 

	function show() {
		glyph.textContent = n;
		glyph.style.fontVariationSettings = '"wght" ' + Math.round(100 + (n * 800) / 9);
	}

	function stop() {
		clearInterval(timer);
		timer = null;
		cell.classList.remove("attiva");
	}

	function step() {
		n += dir;
		if (n === 9) dir = -1;
		if (n === 0) dir = 1;
		show();
		if (n === 0 && !inside) stop();
	}

	cell.addEventListener("mouseenter", () => {
		inside = true;
		cell.classList.add("attiva");
		if (!timer) timer = setInterval(step, STEP);
	});

	cell.addEventListener("mouseleave", () => {
		inside = false;
	});
});