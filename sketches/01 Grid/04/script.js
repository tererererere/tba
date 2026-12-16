const grid = document.querySelector(".grid");
const bianchi = Array.from(grid.querySelectorAll(".bianco"));
const divider = grid.querySelector(".divider");

// Posizioni della linea centrale: 50% -> 70% (giù del 20%) -> 30% (su del 20%)
const splitPositions = [50, 85, 15];
let currentSplitIndex = 0;

// Stato di ogni colonna: false = bianco in alto, true = bianco in basso
const isBottomList = bianchi.map((_, i) => i % 2 !== 0);

function render() {
  const split = splitPositions[currentSplitIndex];

  bianchi.forEach((bianco, i) => {
    if (isBottomList[i]) {
      bianco.style.top = `${split}%`;
      bianco.style.height = `${100 - split}%`;
    } else {
      bianco.style.top = "0%";
      bianco.style.height = `${split}%`;
    }
  });

  divider.style.top = `${split}%`;
}

// Click sul singolo tassello bianco: trasla nel lato opposto della colonna
bianchi.forEach((bianco, i) => {
  bianco.addEventListener("click", () => {
    isBottomList[i] = !isBottomList[i];
    render();
  });
});

// Click sulla linea centrale: sposta la divisione (50% -> 70% -> 30%)
divider.addEventListener("click", () => {
  currentSplitIndex = (currentSplitIndex + 1) % splitPositions.length;
  render();
});

// Imposta la scacchiera iniziale
render();