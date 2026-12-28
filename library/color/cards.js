function displayReferences(list, hex) {
  for (const [system, match] of Object.entries(nearestReferences[hex] || {})) {
    const { label: label2, book: book2 } = referenceBooks[system];
    const pair = document.createElement("div");
    const term = document.createElement("dt");
    const value = document.createElement("dd");
    term.textContent = label2;
    value.textContent = match.code;
    const details = [book2, match.reference, "ΔE₀₀ " + match.deltaE.toFixed(2)].filter(Boolean).join(" · ");
    pair.title = details;
    value.setAttribute("aria-label", match.code + " · " + details);
    pair.append(term, value);
    list.append(pair);
  }
}
function digitalValues(hex) {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((pair) => parseInt(pair, 16));
  const [r, g, b] = rgb.map((value) => value / 255);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    delta = max - min;
  const light = (min + max) / 2;
  let hue = 0;
  if (delta) {
    if (max === r) hue = (g - b) / delta;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  const sat = delta ? delta / (1 - Math.abs(2 * light - 1)) : 0;
  return {
    rgb: rgb.join(" / "),
    hsl:
      Math.round((hue * 60 + 360) % 360) +
      "° / " +
      Math.round(sat * 100) +
      "% / " +
      Math.round(light * 100) +
      "%",
  };
}
let detailSequence = 0;
let detailIntent = null;
let detailBusy = false;
let detailReturnTop = 0;
function resetDetailMotion() {
  ++detailSequence;
  detailIntent = null;
  detailBusy = false;
  front.querySelector(".colors").style.removeProperty("--detail-space");
}
function setDetailExpanded(row, open2) {
  row.classList.toggle("open", open2);
  row.querySelector(".summary").setAttribute("aria-expanded", String(open2));
  row.querySelector(".action").textContent = open2 ? text("collapse") : text("details");
  row.querySelector(".drawer").setAttribute("aria-hidden", String(!open2));
}
function positionDetail(list, destination, duration, sequence) {
  if (!duration) {
    list.scrollTop = destination();
    return Promise.resolve();
  }
  const start = list.scrollTop,
    began = performance.now();
  return new Promise((resolve) => {
    function advance(now) {
      if (sequence !== detailSequence) {
        resolve();
        return;
      }
      const t = Math.min(1, (now - began) / duration);
      const progress = (1 - (1 + 8 * t) * Math.exp(-8 * t)) / (1 - 9 * Math.exp(-8));
      list.scrollTop = start + (destination() - start) * progress;
      if (t < 1) requestAnimationFrame(advance);
      else resolve();
    }
    requestAnimationFrame(advance);
  });
}
async function toggleColor(index2, forceOpen = false) {
  const list = front.querySelector(".colors"),
    rows = Array.from(list.children),
    row = rows[index2];
  if (forceOpen && detailIntent === row) return;
  const opening = detailIntent !== row,
    sequence = ++detailSequence;
  if (!detailIntent && !detailBusy) detailReturnTop = list.scrollTop;
  detailIntent = opening ? row : null;
  detailBusy = true;
  syncCarousel();
  list.style.setProperty("--detail-space", list.scrollTop + list.clientHeight + "px");
  rows.forEach((item) => setDetailExpanded(item, false));
  const drawers = rows.map((item) => item.querySelector(".drawer"));
  const closing = drawers
    .flatMap((drawer) => drawer.getAnimations())
    .filter((a) => a.transitionProperty === "grid-template-rows");
  const heading = row.querySelector(".summary-head");
  const destination = () =>
    opening
      ? Math.max(0, row.offsetTop + heading.offsetHeight / 2 - list.clientHeight * 0.45)
      : detailReturnTop;
  const distance = Math.abs(list.scrollTop - destination());
  let duration = distance > 1 ? Math.min(340, 180 + distance * 0.7) : 0;
  if (closing.length) duration = Math.max(duration, 360);
  await Promise.all([
    positionDetail(list, destination, reduce.matches ? 0 : duration, sequence),
    Promise.allSettled(closing.map((anim) => anim.finished)),
  ]);
  if (sequence !== detailSequence) return;
  list.scrollTop = destination();
  if (opening) {
    setDetailExpanded(row, true);
    const drawer = row.querySelector(".drawer");
    await Promise.allSettled(drawer.getAnimations().map((anim) => anim.finished));
    if (sequence !== detailSequence) return;
  }
  const last = rows[rows.length - 1];
  const space = Math.max(
    0,
    Math.ceil(list.scrollTop + list.clientHeight - last.offsetTop - last.offsetHeight),
  );
  if (opening && space) list.style.setProperty("--detail-space", space + "px");
  else list.style.removeProperty("--detail-space");
  detailBusy = false;
  syncCarousel();
}
function renderColors(card, colors) {
  const list = card.querySelector(".colors"),
    strip = card.querySelector(".strip");
  list.replaceChildren();
  list.scrollTop = 0;
  strip.replaceChildren();
  colors.forEach(({ role, hex, share }, i) => {
    const bar = document.createElement("button");
    bar.style.setProperty("--swatch", hex);
    bar.setAttribute("aria-label", "View " + role + " color details");
    bar.setAttribute("aria-controls", "detail-" + i);
    bar.addEventListener("click", () => {
      toggleColor(i, true);
      $("#summary-" + i).focus({ preventScroll: true });
    });
    strip.append(bar);
    const row = document.createElement("section");
    row.className = "color";
    row.style.setProperty("--swatch", hex);
    const { rgb, hsl } = digitalValues(hex);
    row.innerHTML = `<div class="summary-head">
    <button class="summary" id="summary-${i}" aria-label="${role} color details" aria-expanded="false" aria-controls="detail-${i}"></button>
    <div class="summary-layout"><span class="role">${text(role)}</span><div class="swatch-row">
      <span class="identity"><span class="chip"></span><span><span class="hex-line"><span class="hex">${hex}</span>
      <button class="copy-hex" aria-label="${copyLabel(hex)}" title="${copyLabel(hex)}">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16">
          <g class="copy-pages"><path d="M8.115 4.750L8.639 4.751L9.199 4.769L9.797 4.867L10.331 5.169L10.633 5.703L10.731 6.301L10.749 6.861L10.750 7.385L10.750 11.115L10.749 11.639L10.731 12.199L10.633 12.797L10.331 13.331L9.797 13.633L9.199 13.731L8.639 13.749L8.115 13.750L4.885 13.750L4.361 13.749L3.801 13.731L3.203 13.633L2.669 13.331L2.367 12.797L2.269 12.199L2.251 11.639L2.250 11.115L2.250 7.385L2.251 6.861L2.269 6.301L2.367 5.703L2.669 5.169L3.203 4.867L3.801 4.769L4.361 4.751L4.885 4.750Z"/><path d="M5.5 2.75h5.75a2 2 0 0 1 2 2v6"/></g>
          <path class="copy-check" d="m3 8 3.1 3.1L13 4.4"/>
        </svg></button></span>
      <span class="hint"><span class="action">${text("details")}</span><i class="chevron" aria-hidden="true"></i></span></span></span>
      <span class="share">${share}%</span></div></div></div>
    <div class="drawer" id="detail-${i}" aria-hidden="true"><div><div class="spec">
      <dl><dt>HEX · sRGB</dt><dd>${hex}</dd><dt>RGB</dt><dd>${rgb}</dd><dt>HSL</dt><dd>${hsl}</dd></dl>
      <div class="standards"><h4 title="Closest reference in each collection by CIEDE2000">${text("references")}</h4><dl></dl></div>
    </div></div></div>`;
    displayReferences(row.querySelector(".standards dl"), hex);
    row.querySelector(".summary").addEventListener("click", () => toggleColor(i));
    row.querySelector(".copy-hex").addEventListener("click", (event) => copyHex(hex, event.currentTarget));
    list.append(row);
  });
}
function fillCard(card, entry) {
  const field = (key) => card.querySelector("#" + key);
  const heading = field("title");
  heading.replaceChildren();
  entry.titleLines.forEach((line, index2) => {
    if (index2) heading.append(document.createElement("br"));
    heading.append(line);
  });
  field("date").dateTime = entry.date;
  field("date").textContent = entry.date.replaceAll("-", ".");
  field("credit").textContent = entry.credit;
  field("catalog-id").textContent = entry.id;
  field("catalog-mood").textContent = entry.moods.join(" / ");
  field("catalog-tags").textContent = entry.tags.join(" / ");
  field("photo").src = entry.photo;
  field("photo").alt = entry.alt;
  card.querySelector(".palette h3").textContent = text("palette");
  card.querySelectorAll(".meta dt").forEach((dt, i) => (dt.textContent = text(["id", "mood", "tags"][i])));
  renderColors(card, entry.colors);
}
function wrapped(offset) {
  return (position + offset + matches.length * 2) % matches.length;
}
let palettePile = front.parentElement;
let stage = $(".stage");
let paletteLeaves = [];
function fillStack() {
  const colors = matches[position].colors;
  deck.classList.toggle("multi", matches.length > 1);
  colors.forEach(({ hex }, index2) => {
    let leaf = paletteLeaves[index2];
    if (!leaf) {
      leaf = document.createElement("div");
      leaf.className = "back-card pile-layer";
      leaf.inert = true;
      leaf.setAttribute("aria-hidden", "true");
      leaf.style.zIndex = String(-1 - index2);
      palettePile.insertBefore(leaf, front);
      paletteLeaves.push(leaf);
    }
    leaf.style.setProperty("--fan-depth", (index2 + 1) / colors.length);
    leaf.style.setProperty("--paper-ink", hex);
  });
  while (paletteLeaves.length > colors.length) paletteLeaves.pop().remove();
}
function releaseDrag() {
  const previous = paletteDrag;
  paletteDrag = null;
  if (previous && stage.hasPointerCapture(previous.id)) stage.releasePointerCapture(previous.id);
  stage.classList.remove("grabbing");
  if (previous) syncCarousel();
}

let noticeTimer;
let copiedButton;
function copyLabel(hex) {
  return libraryLanguage === "en" ? "Copy " + hex : (libraryLanguage === "zh-Hans" ? "复制 " : "複製 ") + hex;
}
async function copyHex(hex, trigger) {
  try {
    await navigator.clipboard.writeText(hex);
  } catch {
    const field = document.createElement("textarea");
    field.value = hex;
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.append(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      field.remove();
      trigger.focus({ preventScroll: true });
    }
    if (!copied) {
      window.prompt("Copy HEX color", hex);
      return;
    }
  }
  copiedButton?.classList.remove("copied");
  copiedButton = trigger;
  trigger.classList.add("copied");
  $(".notice").textContent =
    libraryLanguage === "en"
      ? hex + " copied"
      : (libraryLanguage === "zh-Hans" ? "已复制 " : "已複製 ") + hex;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    trigger.classList.remove("copied");
    copiedButton = null;
    $(".notice").textContent = "";
  }, 1500);
}
