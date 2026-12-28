let settleSpring = springTiming(0.47, 0.79);
let exitSpring = springTiming(0.41, 1);
deck.style.setProperty("--palette-spring", settleSpring.easing);
deck.style.setProperty("--palette-ease", exitSpring.easing);
let playback = $("#palette-playback");
let pageField = $("#palette-page");
let pageTotal = $("#palette-total");
let jumpLabels = {
  en: ["Go to palette page", (n) => "Enter a page from 1 to " + n + " and press Return."],
  "zh-Hans": ["跳转到色卡页", (n) => "输入 1 到 " + n + " 的页码，按回车跳转。"],
  "zh-Hant": ["跳轉到色卡頁", (n) => "輸入 1 到 " + n + " 的頁碼，按 Return 跳轉。"],
};
function syncPageField() {
  if (selected !== "Color") return;
  const total = matches.length,
    label2 = jumpLabels[libraryLanguage];
  pageTotal.textContent = String(total);
  pageField.value = String(position + 1);
  pageField.style.setProperty("--page-width", String(total).length + "ch");
  pageField.setCustomValidity("");
  pageField.setAttribute("aria-label", label2[0]);
  pageField.parentElement.title = label2[1](total);
  $("#palette-page-help").textContent = pageField.parentElement.title;
}
pageField.addEventListener("focus", () => pageField.select());
pageField.addEventListener("input", () => pageField.setCustomValidity(""));
pageField.addEventListener("blur", syncPageField);
pageField.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.isComposing) {
    event.preventDefault();
    pageField.blur();
  }
});
pageField.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = pageField.value.normalize("NFKC").trim(),
    page = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(page) || page < 1 || page > matches.length) {
    pageField.setCustomValidity(jumpLabels[libraryLanguage][1](matches.length));
    pageField.reportValidity();
    pageField.select();
    return;
  }
  const offset = page - 1 - position;
  if (offset) turnPalette(offset);
  pageField.blur();
});
let previousPalette = $("#palette-prev");
let nextPalette = $("#palette-next");
let playbackText = {
  en: [
    "Play slideshow",
    "Pause slideshow",
    "Use the arrow keys to browse the palettes.",
    "Previous palette",
    "Next palette",
  ],
  "zh-Hans": ["播放轮播", "暂停轮播", "使用左右方向键浏览色卡。", "上一张色卡", "下一张色卡"],
  "zh-Hant": ["播放輪播", "暫停輪播", "使用左右方向鍵瀏覽色卡。", "上一張色卡", "下一張色卡"],
};
let cardDwell = 6e3;
let rotationEnabled = !reduce.matches;
let paletteVisible = false;
let rotationTimer = 0;
function canRotate() {
  return (
    selected === "Color" &&
    matches.length > 1 &&
    rotationEnabled &&
    paletteVisible &&
    !document.hidden &&
    !$("#about").hidden &&
    !paletteDrag &&
    !detailIntent &&
    !detailBusy &&
    !front.querySelector(":focus-visible") &&
    !deck.matches(":focus-visible") &&
    document.activeElement !== $("#search") &&
    document.activeElement !== pageField
  );
}
function syncCarousel() {
  clearTimeout(rotationTimer);
  if (canRotate())
    rotationTimer = setTimeout(() => {
      if (canRotate()) turnPalette(1, true);
    }, cardDwell);
}
function updatePlayback() {
  const labels2 = playbackText[libraryLanguage];
  playback.dataset.paused = String(!rotationEnabled);
  playback.title = labels2[rotationEnabled ? 1 : 0];
  playback.setAttribute("aria-label", playback.title);
  $("#palette-instructions").textContent = labels2[2];
  previousPalette.title = labels2[3];
  nextPalette.title = labels2[4];
  previousPalette.setAttribute("aria-label", previousPalette.title);
  nextPalette.setAttribute("aria-label", nextPalette.title);
  syncCarousel();
}
previousPalette.addEventListener("click", () => turnPalette(-1));
nextPalette.addEventListener("click", () => turnPalette(1));
playback.addEventListener("click", () => {
  rotationEnabled = !rotationEnabled;
  updatePlayback();
});
new IntersectionObserver(
  ([entry]) => {
    paletteVisible = entry.isIntersecting && entry.intersectionRatio >= 0.45;
    syncCarousel();
  },
  { threshold: [0, 0.45] },
).observe(front);
document.addEventListener("visibilitychange", syncCarousel);
document.addEventListener("focusin", syncCarousel);
document.addEventListener("focusout", () => queueMicrotask(syncCarousel));
reduce.addEventListener("change", () => {
  rotationEnabled = !reduce.matches;
  updatePlayback();
});
function turnPalette(offset, automatic = false) {
  if (selected !== "Color" || matches.length < 2 || !offset) return;
  const direction = Math.sign(offset);
  const before = front;
  const nextLayer = paletteLeaves[0];
  const incoming = getComputedStyle(nextLayer).transform;
  const start = getComputedStyle(before).transform;
  const outgoingCard = reduce.matches ? null : before.cloneNode(true);
  const detailScroll = front.querySelector(".colors").scrollTop;
  position = wrapped(offset);
  render(automatic);
  if (!outgoingCard) return;
  outgoingCard.removeAttribute("id");
  outgoingCard.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  outgoingCard.className = "back-card departing";
  outgoingCard.inert = true;
  outgoingCard.setAttribute("aria-hidden", "true");
  const top = front;
  top.after(outgoingCard);
  outgoing = outgoingCard;
  outgoingCard.querySelector(".colors").scrollTop = detailScroll;
  const sweep = "translate(-16%,-112%) rotate(-46deg)";
  const tucked = incoming;
  const exitTiming = { ...exitSpring, fill: "both" };
  const entranceTiming = { ...settleSpring, fill: "none" };
  if (direction > 0) {
    turnAnimation = outgoingCard.animate(
      [
        { transform: start, opacity: 1 },
        { transform: sweep, opacity: 0 },
      ],
      exitTiming,
    );
    settleAnimation = top.animate(
      [
        { transform: incoming, transformOrigin: "center" },
        { transform: "none", transformOrigin: "center" },
      ],
      entranceTiming,
    );
  } else {
    outgoingCard.style.zIndex = "2";
    turnAnimation = outgoingCard.animate(
      [
        { transform: start, transformOrigin: "center", opacity: 1 },
        { transform: tucked, transformOrigin: "center", opacity: 0 },
      ],
      exitTiming,
    );
    settleAnimation = top.animate(
      [
        { transform: sweep, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      entranceTiming,
    );
  }
  turnAnimation.onfinish = () => {
    outgoingCard.remove();
    if (outgoing === outgoingCard) {
      outgoing = null;
      turnAnimation = null;
    }
  };
}
stage.addEventListener("keydown", (event) => {
  if (
    selected !== "Color" ||
    event.target === pageField ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    matches.length < 2
  )
    return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  deck.focus({ preventScroll: true });
  turnPalette(event.key === "ArrowLeft" ? -1 : 1);
});
stage.addEventListener("pointerdown", (event) => {
  if (
    selected !== "Color" ||
    !event.isPrimary ||
    event.button !== 0 ||
    matches.length < 2 ||
    !event.target.closest("#entry")
  )
    return;
  if (event.target.closest("button,a,input,select,.spec")) return;
  paletteDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, moving: false };
  syncCarousel();
});
stage.addEventListener("pointermove", (event) => {
  if (!paletteDrag || event.pointerId !== paletteDrag.id) return;
  const dx = event.clientX - paletteDrag.x,
    dy = event.clientY - paletteDrag.y;
  if (!paletteDrag.moving) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
    if (Math.abs(dx) < Math.abs(dy)) {
      releaseDrag();
      return;
    }
    paletteDrag.moving = true;
    settleAnimation?.cancel();
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("grabbing");
  }
  paletteDrag.dx = dx;
  const top = front,
    distance = Math.max(-0.4, Math.min(0.4, dx / top.offsetWidth));
  const lift = distance < 0 ? distance * 28 : -distance * 5;
  top.style.transform = "translate(" + distance * 50 + "%," + lift + "%) rotate(" + distance * 37 + "deg)";
});
function finishDrag(event) {
  if (!paletteDrag || event.pointerId !== paletteDrag.id) return;
  const { moving, dx } = paletteDrag;
  const top = front,
    start = top.style.transform;
  releaseDrag();
  if (event.type === "pointerup" && moving && Math.abs(dx) > Math.min(75, top.offsetWidth * 0.13)) {
    turnPalette(dx < 0 ? 1 : -1);
    return;
  }
  top.style.transform = "";
  if (start && !reduce.matches)
    settleAnimation = top.animate([{ transform: start }, { transform: "none" }], settleSpring);
}
for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
  stage.addEventListener(type, finishDrag);
stage.addEventListener("pointerleave", (event) => {
  if (paletteDrag && !paletteDrag.moving && paletteDrag.id === event.pointerId) releaseDrag();
});
let wheelTravel = 0;
let wheelLocked = false;
let wheelTimer = 0;
stage.addEventListener(
  "wheel",
  (event) => {
    if (selected !== "Color" || event.target.closest(".palette-jump") || event.ctrlKey || matches.length < 2)
      return;
    const vertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX);
    let delta = event.deltaX;
    if (vertical) {
      if (!event.target.closest("#entry") || event.target.closest(".colors")) return;
      const bounds = front.getBoundingClientRect();
      const middle = bounds.top + bounds.height / 2;
      if (middle < innerHeight * 0.2 || middle > innerHeight * 0.8) return;
      delta = event.deltaY;
      if (!wheelLocked && ((position === 0 && delta < 0) || (position === matches.length - 1 && delta > 0)))
        return;
    }
    if (!delta) return;
    event.preventDefault();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      wheelTravel = 0;
      wheelLocked = false;
    }, 210);
    if (wheelLocked) return;
    if (Math.sign(delta) !== Math.sign(wheelTravel)) wheelTravel = 0;
    wheelTravel += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1);
    if (Math.abs(wheelTravel) >= 44) {
      wheelLocked = true;
      turnPalette(wheelTravel > 0 ? 1 : -1);
    }
  },
  { passive: false },
);
