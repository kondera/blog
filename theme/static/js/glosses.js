let activeGloss;

function restoreGloss() {
  activeGloss?.removeAttribute("data-translated");
  activeGloss = undefined;
}

function translateGloss(word) {
  if (activeGloss === word) return;
  restoreGloss();
  activeGloss = word;
  word.setAttribute("data-translated", "");
}

document.querySelectorAll(".inline-gloss").forEach((word) => {
  const translation = document.createElement("span");
  translation.className = "gloss-translation";
  if (word.dataset.translationLanguage) {
    translation.lang = word.dataset.translationLanguage;
  }
  translation.textContent = word.dataset.translation;
  word.append(translation);

  let pointerType;

  word.addEventListener("pointerdown", (event) => {
    pointerType = event.pointerType;
  });
  word.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") translateGloss(word);
  });
  word.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && activeGloss === word && !word.matches(":focus-visible")) {
      restoreGloss();
    }
  });
  word.addEventListener("focus", () => {
    if (word.matches(":focus-visible")) translateGloss(word);
  });
  word.addEventListener("blur", () => {
    if (activeGloss === word) restoreGloss();
  });
  word.addEventListener("click", (event) => {
    const mouseClick = event.detail > 0 && (event.pointerType || pointerType) === "mouse";
    if (activeGloss === word && !mouseClick) {
      restoreGloss();
    } else {
      translateGloss(word);
    }
  });
});

document.addEventListener("pointerdown", (event) => {
  if (activeGloss && !activeGloss.contains(event.target)) restoreGloss();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") restoreGloss();
});
