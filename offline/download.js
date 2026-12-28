// WebKit 会忽略跨本地文件的 download 属性。仅在本地预览时，按需读取可下载的数据。
// 在线部署直接使用原始文件。替换下载文件后运行同目录的 refresh.py。
if (location.protocol === "file:") {
  document.addEventListener("click", (event) => {
    const link = event.target.closest(".cmf-card a[download], a.layout-tile[download]");
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Chromium 会下载本地材质包，但有时会在当前页打开 SVG。
    if (link.closest(".cmf-card") && /Chrome|Chromium/.test(navigator.userAgent)) return;
    event.preventDefault();

    const file = new URL(link.href).pathname.split("/").pop();
    const source = document.createElement("script");
    source.src = "offline/cache/" + file + ".js";
    source.onload = () => {
      const data = Uint8Array.from(atob(source.payload), (ch) => ch.charCodeAt(0));
      source.remove();
      const type = file.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
      const url = URL.createObjectURL(new Blob([data], { type }));
      const save = document.createElement("a");
      save.download = link.download;
      save.href = url;
      document.body.append(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    source.onerror = () => {
      source.remove();
      const toast = document.querySelector(".notice");
      toast.textContent =
        document.documentElement.lang === "en"
          ? "Local copy missing. Run offline/refresh.py."
          : "本地下载文件缺失，请运行 offline/refresh.py";
      setTimeout(() => {
        toast.textContent = "";
      }, 4000);
    };
    document.head.append(source);
  });
}
