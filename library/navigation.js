// Five collection marks share one 24-unit grid.
const categoryMarks = {
  Color:
    '<path fill-rule="evenodd" d="M6.15 7.35a5.85 5.85 0 1 0 11.7 0 5.85 5.85 0 1 0-11.7 0M1.6 15.4a5.85 5.85 0 1 0 11.7 0 5.85 5.85 0 1 0-11.7 0M10.7 15.4a5.85 5.85 0 1 0 11.7 0 5.85 5.85 0 1 0-11.7 0"/>',
  Type: '<path fill-rule="evenodd" d="M.25 19.4 5.43 4.3h3.31l5.17 15.1h-3.02l-1.1-3.49H4.28l-1.1 3.49Zm4.76-5.84h4.05L7.09 7.3h-.11ZM14.04 16.35c0-2.53 1.83-3.29 4.57-3.54l2.05-.17v-.62c0-1.25-.78-1.88-2.08-1.88-1.23 0-1.91.51-2.1 1.43h-2.46c.23-2.24 2.05-3.53 4.67-3.53 2.72 0 4.53 1.38 4.53 3.94v7.42h-2.48v-1.45h-.08c-.64 1.06-1.78 1.65-3.19 1.65-2.04 0-3.43-1.27-3.43-3.25Zm6.62-1.91-1.87.17c-1.49.14-2.2.61-2.2 1.58 0 .9.77 1.41 1.79 1.41 1.34 0 2.28-.88 2.28-2.18Z"/>',
  Layout:
    '<path d="M7.748 3.200L8.225 3.201L8.735 3.217L9.281 3.307L9.768 3.582L10.043 4.069L10.133 4.615L10.149 5.125L10.150 5.603L10.150 18.398L10.149 18.875L10.133 19.385L10.043 19.931L9.768 20.418L9.281 20.693L8.735 20.783L8.225 20.799L7.748 20.800L4.203 20.800L3.725 20.799L3.215 20.783L2.669 20.693L2.182 20.418L1.907 19.931L1.817 19.385L1.801 18.875L1.800 18.398L1.800 5.603L1.801 5.125L1.817 4.615L1.907 4.069L2.182 3.582L2.669 3.307L3.215 3.217L3.725 3.201L4.203 3.200Z"/><path d="M19.953 3.200L20.399 3.201L20.877 3.216L21.388 3.300L21.842 3.558L22.100 4.012L22.184 4.523L22.199 5.001L22.200 5.447L22.200 7.702L22.199 8.149L22.184 8.627L22.100 9.138L21.842 9.592L21.388 9.850L20.877 9.934L20.399 9.949L19.953 9.950L14.598 9.950L14.151 9.949L13.673 9.934L13.162 9.850L12.708 9.592L12.450 9.138L12.366 8.627L12.351 8.149L12.350 7.702L12.350 5.447L12.351 5.001L12.366 4.523L12.450 4.012L12.708 3.558L13.162 3.300L13.673 3.216L14.151 3.201L14.598 3.200Z"/><path d="M19.953 12.050L20.399 12.051L20.877 12.066L21.388 12.150L21.842 12.408L22.100 12.862L22.184 13.373L22.199 13.851L22.200 14.298L22.200 18.553L22.199 18.999L22.184 19.477L22.100 19.988L21.842 20.442L21.388 20.700L20.877 20.784L20.399 20.799L19.953 20.800L14.598 20.800L14.151 20.799L13.673 20.784L13.162 20.700L12.708 20.442L12.450 19.988L12.366 19.477L12.351 18.999L12.350 18.553L12.350 14.298L12.351 13.851L12.366 13.373L12.450 12.862L12.708 12.408L13.162 12.150L13.673 12.066L14.151 12.051L14.598 12.050Z"/>',
  Motion:
    '<path d="M.4 20.3 6.7 3.7h2L2.4 20.3Zm4 0 6.3-16.6h3.25L7.64 20.3Zm5.36 0 6.3-16.6h6.93l-6.3 16.6Z"/>',
  CMF: '<path d="m12 1 9.38 5.19L12 11.36 2.62 6.19ZM2 7.92l9.12 5.05V23L2 17.9Zm20 0L12.88 13V23L22 17.9Z"/>',
};
const categoryNav = $(".categories");
function positionTabLine() {
  const active = categoryNav.querySelector("[aria-pressed=true]");
  if (!active || !categoryNav.clientWidth) return;
  const rect = active.getBoundingClientRect();
  const { left, width } = categoryNav.getBoundingClientRect();
  categoryNav.style.setProperty("--tab-x", (100 * (rect.left - left)) / width + "%");
  categoryNav.style.setProperty("--tab-w", (100 * rect.width) / width + "%");
}
const tabSize = new ResizeObserver(positionTabLine);
tabSize.observe(categoryNav);
categoryNav.addEventListener("keydown", moveSelection);
filterBar.addEventListener("keydown", moveSelection);
function render(automatic = false) {
  resetDetailMotion();
  releaseDrag();
  turnAnimation?.cancel();
  settleAnimation?.cancel();
  outgoing?.remove();
  turnAnimation = settleAnimation = outgoing = null;
  front.style.transform = "";
  matches = selected === "Color" ? filteredPalettes() : catalog[selected];
  position = Math.max(0, Math.min(position, matches.length - 1));
  const item = matches[position];
  const showTypeGrid = selected === "Type";
  typeGrid.hidden = !showTypeGrid;
  layoutGrid.hidden = selected !== "Layout";
  if (!layoutGrid.hidden) renderLayoutLabels(libraryLanguage);
  deck.hidden = selected !== "Color";
  $(".blank").hidden = !!item || selected === "Motion";
  $(".blank").textContent = text("empty");
  for (const [i, button] of Array.from($(".categories").children).entries()) {
    button.lastElementChild.textContent = text(categories[i]);
    button.setAttribute("aria-pressed", String(categories[i] === selected));
  }
  positionTabLine();
  if (selected === "Color" && item) {
    fillCard(front, item);
    fillStack();
  }
  if (showTypeGrid) renderSpecimens(libraryLanguage);
  renderFilters();
  renderCollections();
  $("#active-name").setAttribute("aria-live", automatic ? "off" : "polite");
  syncPageField();
  updatePlayback();
  $("#active-name").textContent = activeName(item);
}
function activeName(item) {
  if (selected === "CMF") return cmf.count();
  if (selected === "Motion") return naturalAtlas.count();
  if (selected === "Layout") {
    const count = layoutGrid.querySelectorAll(".layout-tile").length;
    return count === 1 && libraryLanguage === "en" ? "1 layout" : count + text("layoutCount");
  }
  if (selected === "Type")
    return typeGrid.querySelectorAll(".type-tile:not([hidden])").length + text("typeCount");
  return item?.title || "";
}
for (const section of categories) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' +
    categoryMarks[section] +
    "</svg><span></span>";
  categoryNav.append(btn);
  tabSize.observe(btn);
  btn.onclick = () => {
    selected = section;
    position = 0;
    render();
  };
}
function refreshLibrary() {
  if (location.hash === "#cmf") selected = "CMF";
  if (location.hash === "#motion") selected = "Motion";
  if (location.hash === "#color") selected = "Color";
  if (location.hash === "#type") selected = "Type";
  if (location.hash === "#layout") selected = "Layout";
  render();
  showResults();
}
function localizeLibrary(language) {
  libraryLanguage = language;
  const line = document.createElement("span");
  line.textContent = text("library");
  $("#library-title").replaceChildren(document.createTextNode(text("intro")), line);
  $("#search").placeholder = text("search");
  $("#search").setAttribute("aria-label", text("search"));
  clearSearch.setAttribute(
    "aria-label",
    libraryLanguage === "en" ? "Clear search" : libraryLanguage === "zh-Hant" ? "清除搜尋" : "清空搜索",
  );
  $(".categories").setAttribute("aria-label", text("categories"));
  $("#results").setAttribute("aria-label", text("results"));
  if (!$("#about").hidden) {
    render();
    showResults();
  }
}
