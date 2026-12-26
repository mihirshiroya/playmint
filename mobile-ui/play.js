// Local two-player tables in the browser gallery.
const seats = [...document.querySelectorAll(".players .line")];
const names = seats.map((el) =>
  el.querySelector("small").parentElement.firstChild.textContent.trim(),
);
const scores = [0, 0];
const colors = seats.map((el) => el.style.getPropertyValue("--seat"));
const hint = document.querySelector(".hint");
let turn = 0;
function update(message, unit) {
  seats.forEach((seat, i) => {
    seat.classList.toggle("active", turn === i);
    seat.querySelector("small").textContent =
      (turn === i ? "Turn · " : "") +
      scores[i] +
      " " +
      (scores[i] === 1 ? unit : unit === "box" ? "boxes" : "pairs");
  });
  hint.textContent = message;
}
function finish() {
  const winner =
    scores[0] === scores[1]
      ? "Draw"
      : names[scores[0] > scores[1] ? 0 : 1] + " wins!";
  document.querySelector("#result h2").textContent = winner;
  document.querySelector("#result h3").textContent = scores.join(" – ");
  hint.textContent = winner;
  location.hash = "result";
}
function memory(deck) {
  const faces = Array.from("🍓🚀🌈🐙🥑⚡🦋🍉").flatMap((face) => [face, face]);
  for (let i = 15; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  let first = null,
    waiting = false;
  function hide(card) {
    card.textContent = "?";
    card.classList.remove("open");
    card.disabled = false;
    card.setAttribute(
      "aria-label",
      "Card " + (card.dataset.index * 1 + 1) + ", hidden",
    );
  }
  faces.forEach((face, i) => {
    const card = document.createElement("button");
    card.dataset.index = i;
    hide(card);
    deck.append(card);
    card.onclick = () => {
      if (waiting || card.disabled) return;
      card.disabled = true;
      card.textContent = face;
      card.classList.add("open");
      card.setAttribute("aria-label", "Card " + (i + 1) + ", " + face);
      if (!first) {
        first = card;
        update("Find the matching card", "pair");
        return;
      }
      const other = first;
      first = null;
      if (other.textContent === face) {
        for (const el of [other, card])
          el.style.setProperty("--owner", colors[turn]);
        scores[turn]++;
        update("Pair found! Play again", "pair");
        if (scores[0] + scores[1] === 8) finish();
      } else {
        waiting = true;
        update("No match", "pair");
        setTimeout(() => {
          hide(other);
          hide(card);
          waiting = false;
          turn = 1 - turn;
          update(names[turn] + " to play", "pair");
        }, 950);
      }
    };
  });
  update("Flip two cards to find a pair", "pair");
}
const deck = document.querySelector(".deck");
if (deck) memory(deck);

function dots(board) {
  const cells = [];
  const edges = new Set();
  function draw(i) {
    if (edges.has(i)) return;
    const edge = cells[i];
    edges.add(i);
    edge.disabled = true;
    edge.style.setProperty("--stroke", colors[turn]);
    let claimed = 0;
    const horizontal = (i % 9) % 2 === 1;
    for (const offset of horizontal ? [-9, 9] : [-1, 1]) {
      const center = i + offset;
      if (!cells[center]?.classList.contains("box")) continue;
      if ([-9, 9, -1, 1].every((d) => edges.has(center + d))) {
        const star = document.createElement("span");
        star.className = "stone";
        star.style.setProperty("--piece", colors[turn]);
        cells[center].append(star);
        scores[turn]++;
        claimed++;
      }
    }
    if (!claimed) turn = 1 - turn;
    update(
      claimed
        ? "Claimed " + claimed + " · Play again"
        : names[turn] + " to play",
      "box",
    );
    if (edges.size === 40) finish();
  }
  for (let i = 0; i < 81; i++) {
    const x = i % 9,
      y = Math.floor(i / 9);
    const cell = document.createElement(i % 2 ? "button" : "span");
    cell.className = "cell";
    if (i % 2) {
      cell.classList.add("edge");
      if (y % 2) cell.classList.add("vertical");
      const point = (x, y) => "ABCDE"[x / 2] + (1 + y / 2);
      const ends =
        y % 2
          ? [point(x, y - 1), point(x, y + 1)]
          : [point(x - 1, y), point(x + 1, y)];
      cell.setAttribute("aria-label", ends.join(" to "));
      cell.onclick = () => draw(i);
    } else if (x % 2) cell.classList.add("box");
    else cell.textContent = "●";
    cells.push(cell);
    board.append(cell);
  }
  update("Tap a line between two dots", "box");
}
const grid = document.querySelector(".match .skin-dots");
if (grid) dots(grid);
