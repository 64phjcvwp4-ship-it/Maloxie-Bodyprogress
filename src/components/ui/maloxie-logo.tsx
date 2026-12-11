import { useEffect, useState } from 'react';

interface MaloxieLogoMarkProps {
  src?: string;
  alt?: string;
  className?: string;
}

const cachedLogoPng = new Map<string, string>();
const inFlightLogoPng = new Map<string, Promise<string>>();

function computeTransparentLogoPng(src: string): Promise<string> {
  const cached = cachedLogoPng.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightLogoPng.get(src);
  if (pending) return pending;

  const job = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error('Invalid image dimensions'));
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No 2D context'));
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            const darkness = Math.max(0, 232 - lum);
            const alpha = darkness <= 8 ? 0 : Math.min(255, Math.round((darkness / 170) * 255));

            data[idx] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
            data[idx + 3] = alpha;

            if (alpha > 16) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        let resultUrl: string;
        if (maxX > minX && maxY > minY) {
          const pad = 2;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

          const cropped = document.createElement('canvas');
          cropped.width = sw;
          cropped.height = sh;
          const croppedCtx = cropped.getContext('2d');
          resultUrl = croppedCtx
            ? (croppedCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh), cropped.toDataURL('image/png'))
            : canvas.toDataURL('image/png');
        } else {
          resultUrl = canvas.toDataURL('image/png');
        }

        cachedLogoPng.set(src, resultUrl);
        resolve(resultUrl);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error('Failed to load logo'));
    img.src = src;
  }).finally(() => {
    inFlightLogoPng.delete(src);
  });

  inFlightLogoPng.set(src, job);
  return job;
}

export function extractTransparentLogoPng(
  src: string,
  onSuccess: (dataUrl: string) => void,
  onError?: () => void
): () => void {
  const cached = cachedLogoPng.get(src);
  if (cached) {
    onSuccess(cached);
    return () => {};
  }

  let cancelled = false;
  computeTransparentLogoPng(src)
    .then((dataUrl) => {
      if (!cancelled) onSuccess(dataUrl);
    })
    .catch(() => {
      if (!cancelled) onError?.();
    });

  return () => {
    cancelled = true;
  };
}

export function MaloxieLogoMark({
  src = '/assets/aistudio/IMG_4277_e1118095.jpeg',
  alt = 'Maloxie logo',
  className = 'h-12 w-auto',
}: MaloxieLogoMarkProps) {
  const [transparentSrc, setTransparentSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    return extractTransparentLogoPng(
      src,
      (dataUrl) => setTransparentSrc(dataUrl),
      () => setFailed(true)
    );
  }, [src]);

  if (failed) {
    return (
      <span
        aria-label={alt}
        className="font-display font-bold text-4xl leading-none tracking-tight text-white select-none shrink-0"
      >
        M
      </span>
    );
  }

  if (transparentSrc) {
    return (
      <img
        src={transparentSrc}
        alt={alt}
        draggable={false}
        className={`${className} object-contain select-none shrink-0 drop-shadow-[0_2px_10px_rgba(125,211,252,0.22)]`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      referrerPolicy="no-referrer"
      className={`${className} object-contain invert contrast-200 mix-blend-screen scale-125 select-none shrink-0`}
    />
  );
}
