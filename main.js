function showSection() {
  if (naturalAtlas.panel.open) naturalAtlas.panel.close();
  const project = !["#photography", "#about", "#type", "#layout", "#motion", "#cmf", "#color"].includes(location.hash);
  $("#about").hidden = project;
  $("#projects").hidden = !project;
  $("#about-tab").setAttribute("aria-pressed", String(!project));
  $("#project-tab").setAttribute("aria-pressed", String(project));
  if (project) {
    projectBook.close();
    document.title = "Shawn Pang’s Blog · VANGLE";
  } else {
    if ($("#va-modal").open) $("#va-modal").close();
    document.title = "Shawn Pang’s Blog · Visual Language & Photography";
    projectBook.open();
    refreshLibrary();
  }
  syncCarousel();
}
function navigate(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  showSection();
  window.scrollTo(0, 0);
}
$("#about-tab").onclick = () => navigate("#about");
$(".brand").onclick = (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate("#about");
};
$("#project-tab").onclick = () => {
  if (!$("#about").hidden) projectBook.home();
  navigate("#projects");
};
window.addEventListener("hashchange", () => {
  showSection();
  if (location.hash === "#photography") $("#photography").scrollIntoView();
  else window.scrollTo(0, 0);
});
function setLanguage(locale) {
  const navigationText = (key) => labels[locale][key];
  document.documentElement.lang = locale;
  projectBook.setLanguage(locale);
  vangleCard.setLanguage(locale);
  $("#project-tab").textContent = navigationText("projects");
  $("#about-tab").textContent = navigationText("about");
  document
    .querySelectorAll("[data-profile]")
    .forEach((el) => (el.textContent = profile[locale][el.dataset.profile]));
  document
    .querySelectorAll("[data-lang]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === locale)));
  localizeLibrary(locale);
}
document
  .querySelectorAll("[data-lang]")
  .forEach((btn) => (btn.onclick = () => setLanguage(btn.dataset.lang)));
setLanguage("en");
showSection();
window.addEventListener(
  "load",
  () =>
    requestAnimationFrame(() => {
      if (["#type", "#layout", "#color", "#motion", "#cmf"].includes(location.hash))
        $(".library").scrollIntoView();
      else if (location.hash === "#photography") $("#photography").scrollIntoView();
      else if (["#projects", "#about"].includes(location.hash)) window.scrollTo(0, 0);
    }),
  { once: true },
);
