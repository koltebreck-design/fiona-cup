// Turns a link into the squares of a QR code (no colors here: the page picks them from tokens).
import QRCode from "qrcode";

/** One SVG path for every dark square, in a box of `size` × `size` squares (quiet border included). */
export function qrPath(text: string, border = 4): { d: string; size: number } {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = modules.size;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules.get(y, x)) d += `M${x + border} ${y + border}h1v1h-1z`;
    }
  }
  return { d, size: n + border * 2 };
}
