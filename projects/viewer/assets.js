const items = photos.map((record) => ({
  ...record,
  original: record.folder + "/original.webp",
  preview: record.folder + "/preview.webp",
  thumbnail: record.folder + "/thumb.webp",
  model: record.folder + "/model.js",
}));

const workerURL = URL.createObjectURL(
  new Blob(["(", photoWorker.toString(), ")()"], { type: "text/javascript" }),
);

// 本地浏览器会拦截 file:// 的 fetch。只在查看 3D 相片时读取对应的数据脚本。
function readPhotoData(path) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = path;
    tag.onload = () => {
      resolve(tag.payload);
      tag.remove();
    };
    tag.onerror = () => {
      tag.remove();
      reject(new Error("Cannot load " + path));
    };
    document.head.append(tag);
  });
}
// Keep script payloads for offline file:// use. Online, transfer the same bytes directly.
async function payload(path, signal) {
  if (location.protocol === "file:") return readPhotoData(path);
  const response = await fetch(path.replace(/\.js$/, ".bin"), { signal });
  if (response.status === 404) return readPhotoData(path);
  if (!response.ok) throw new Error("Gallery asset HTTP " + response.status);
  return response.arrayBuffer();
}
let decoderTask;
function sceneData(item, signal) {
  decoderTask ??= payload("projects/viewer/decoder.js").catch((error) => {
    decoderTask = null;
    throw error;
  });
  return Promise.all([payload(item.model, signal), decoderTask]);
}
