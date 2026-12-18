/**
 * Recorta al centro y achica una imagen en el navegador (logo 400×400, portada 1500×500),
 * para subir poco peso aunque la foto del celular pese varios MB.
 * WEBP si el navegador lo sabe hacer; si no (Safari viejo), JPEG.
 */
export async function resizeImage(file: File, width: number, height: number): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("No pudimos leer esa imagen. Probá con una foto JPG o PNG.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no puede preparar la imagen.");
  // Fondo blanco: un logo con transparencia queda igual que sobre la página.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  // Recorte "cover": llena todo el cuadro y recorta lo que sobra, centrado.
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const sw = width / scale;
  const sh = height / scale;
  ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("No pudimos preparar la imagen.");
  return jpeg;
}
