const grid = document.querySelector(".grid");
const bianchi = Array.from(grid.querySelectorAll(".bianco"));
const divider = grid.querySelector(".divider");


const splitPositions = [50, 85, 15];
let currentSplitIndex = 0;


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


bianchi.forEach((bianco, i) => {
  bianco.addEventListener("click", () => {
    isBottomList[i] = !isBottomList[i];
    render();
  });
});


divider.addEventListener("click", () => {
  currentSplitIndex = (currentSplitIndex + 1) % splitPositions.length;
  render();
});

render();