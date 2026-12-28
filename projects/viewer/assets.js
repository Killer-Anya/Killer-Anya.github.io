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
let decoderTask;
function sceneData(item) {
  decoderTask ??= readPhotoData("projects/viewer/decoder.js").catch((error) => {
    decoderTask = null;
    throw error;
  });
  return Promise.all([readPhotoData(item.model), decoderTask]);
}
