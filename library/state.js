let categories = ["Color", "Type", "Layout", "Motion", "CMF"];
let $ = (selector) => document.querySelector(selector);
let deck = $("#deck");
let front = $("#entry");
let outgoing = null;
let turnAnimation = null;
let settleAnimation = null;
let paletteDrag = null;
let selected = "Color";
let position = 0;
let matches = [];
let libraryLanguage = "en";
let text = (key) => labels[libraryLanguage][key];
function moveSelection(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  const buttons = Array.from(event.currentTarget.children);
  const i = buttons.indexOf(event.target);
  if (i === -1) return;
  const n = buttons.length;
  const next = { ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  buttons[next].focus({ preventScroll: true });
  buttons[next].click();
}
