const vangleCard = (() => {
  // Newest first. One record supplies the version label, release and screenshot.
  const releases = [
    { label: "V1", tag: "v1.0.0", image: "projects/vangle/v1.png" },
  ];
  const translations = {
    en: ["Volleyball Motion Analysis", "Trim a play. Replay your movement alongside a 3D skeleton.", "Version", "Preview", "Close", "VANGLE home screen"],
    "zh-Hans": ["排球动作分析", "截取一次动作，同步对照原片与 3D 骨架。", "选择版本", "预览", "关闭", "VANGLE 首页"],
    "zh-Hant": ["排球動作分析", "擷取一次動作，同步對照原片與 3D 骨架。", "選擇版本", "預覽", "關閉", "VANGLE 首頁"],
  };
  const id = name => document.getElementById(name);
  const version = id("vangle-version");
  const preview = id("vangle-preview");
  const release = id("va-release");
  const modal = id("va-modal");
  const image = modal.querySelector("img");
  let text = translations.en;
  for (const item of releases) version.add(new Option(item.label, item.tag));
  function update() {
    const item = releases[version.selectedIndex] || releases[0];
    const title = "VANGLE " + item.label;
    release.href = "https://github.com/Killer-Anya/VANGLE/releases/tag/" + encodeURIComponent(item.tag);
    release.setAttribute("aria-label", title + " · GitHub");
    preview.href = item.image;
    preview.setAttribute("aria-label", text[3] + " · " + title);
    id("va-caption").textContent = title + " · " + text[3];
    image.alt = text[5] + " · " + item.label;
    if (modal.open) image.src = item.image;
  }
  version.addEventListener("change", update);
  preview.addEventListener("click", event => {
    if (!modal.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    image.src = preview.href;
    modal.showModal();
  });
  modal.addEventListener("click", event => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
  });
  return {
    setLanguage(locale) {
      text = translations[locale] || translations.en;
      id("va-title").textContent = text[0];
      id("va-about").textContent = text[1];
      version.setAttribute("aria-label", text[2]);
      id("va-open").textContent = text[3];
      modal.querySelector("button").setAttribute("aria-label", text[4]);
      update();
    },
  };
})();
