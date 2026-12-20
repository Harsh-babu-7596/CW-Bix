const MAX_SIDE = 1000;

/**
 * Makes a photo small enough for the website: at most 1000 pixels wide or high, as WebP (or JPEG where the browser
 * cannot write WebP). Drawing it again also drops hidden details such as where the photo was taken.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(picture.width * scale)), height: Math.max(1, Math.round(picture.height * scale)) });
  const draw = canvas.getContext('2d')!;
  draw.fillStyle = '#ffffff'; // see-through parts become white, like the picture area on the website
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.imageSmoothingQuality = 'high';
  draw.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const save = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
  const webp = await save('image/webp');
  const result = webp?.type === 'image/webp' ? webp : await save('image/jpeg');
  if (!result) throw new Error('The photo could not be prepared');
  return result;
}
