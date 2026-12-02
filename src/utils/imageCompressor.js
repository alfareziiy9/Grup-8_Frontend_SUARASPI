const SUPPORTED_OUTPUT_MIMES = ["image/webp", "image/jpeg", "image/png"];

const canvasToBlob = (canvas, mimeType, quality) =>
  new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });

const loadImageElement = (objectUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal membaca file gambar. Pastikan file berupa JPG, PNG, atau WEBP."));
    img.src = objectUrl;
  });

const buildOutputFilename = (originalName, outputMime) => {
  const base = String(originalName || "foto")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 80);
  const ext = outputMime === "image/webp" ? "webp" : outputMime === "image/png" ? "png" : "jpg";
  return `${base || "foto"}.${ext}`;
};

/**
 * Kompresi foto otomatis di sisi klien (HTML5 Canvas) sebelum diunggah ke server / Supabase Storage.
 * - Resize proporsional sisi terpanjang maks 1280px
 * - Konversi ke WEBP (fallback JPEG) kualitas 0.78 untuk hemat kuota warga & penyimpanan
 */
export async function compressImageFile(
  file,
  { maxDimension = 1280, quality = 0.78, maxBytes = 2.8 * 1024 * 1024 } = {}
) {
  if (!(file instanceof File)) {
    throw new Error("File tidak valid.");
  }

  if (!file.type || !file.type.startsWith("image/")) {
    throw new Error("Hanya file gambar (JPG, PNG, atau WEBP) yang diperbolehkan.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;

    if (targetW > maxDimension || targetH > maxDimension) {
      if (targetW >= targetH) {
        targetH = Math.round((targetH * maxDimension) / targetW);
        targetW = maxDimension;
      } else {
        targetW = Math.round((targetW * maxDimension) / targetH);
        targetH = maxDimension;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, targetW);
    canvas.height = Math.max(1, targetH);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Prioritaskan WEBP; fallback ke JPEG bila browser tidak mendukung canvas webp
    let blob = await canvasToBlob(canvas, "image/webp", quality);
    let outputMime = "image/webp";
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", quality);
      outputMime = "image/jpeg";
    }

    // Jika masih melebihi batas maxBytes, turunkan kualitas sekali lagi
    if (blob && blob.size > maxBytes) {
      blob = await canvasToBlob(canvas, "image/jpeg", 0.62);
      outputMime = "image/jpeg";
    }

    let finalFile;
    if (
      blob &&
      blob.size > 0 &&
      (blob.size < file.size || !SUPPORTED_OUTPUT_MIMES.includes(file.type) || file.size > maxBytes)
    ) {
      finalFile = new File([blob], buildOutputFilename(file.name, outputMime), {
        type: outputMime,
        lastModified: Date.now()
      });
    } else if (SUPPORTED_OUTPUT_MIMES.includes(file.type)) {
      finalFile = file;
    } else {
      throw new Error("Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.");
    }

    if (finalFile.size > 3 * 1024 * 1024) {
      throw new Error("Ukuran foto setelah kompresi masih melebihi 3 MB. Pilih foto lain yang lebih kecil.");
    }

    const savedBytes = Math.max(0, file.size - finalFile.size);
    const savedPercent = file.size > 0 ? Math.round((savedBytes / file.size) * 100) : 0;

    return {
      file: finalFile,
      previewUrl: URL.createObjectURL(finalFile),
      originalSize: file.size,
      compressedSize: finalFile.size,
      savedPercent
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
