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
