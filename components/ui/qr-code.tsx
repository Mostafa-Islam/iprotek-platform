/**
 * File: components/ui/qr-code.tsx
 * Purpose: QR code as an inline SVG, made on the SERVER (no JavaScript in the browser, nothing fetched).
 *          The `qrcode` package (1.5.4, pinned) only computes the module matrix; we draw it ourselves as ONE <path>
 *          (no dangerouslySetInnerHTML). Error correction "M" (~15 % may be damaged / dirty) and the standard
 *          4-module quiet zone (white border) so scanners find it. crispEdges keeps the squares sharp in print.
 *          Size it with className (e.g. "size-24" or a mm width in print).
 */
// Server only: the QR maths never goes to the browser bundle
import "server-only";
import QRCode from "qrcode";

const QUIET_ZONE = 4; // modules of white around the code (QR standard)

type QrCodeProps = {
  value: string;      // the text to encode (a URL)
  title?: string;     // accessible name, e.g. "QR code for AST-00003"
  className?: string;
};

// The dark modules as one SVG path + the size of the square (also used by the offline copy of the resident app, Step 44)
export function qrPath(value: string): { d: string; size: number } {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = modules.size;
  const full = size + QUIET_ZONE * 2;

  // One path: each run of dark modules on a row becomes one rectangle ("M x y h w v 1 h -w z")
  let d = "";
  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      if (!modules.get(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < size && modules.get(row, col)) col++;
      d += `M${start + QUIET_ZONE} ${row + QUIET_ZONE}h${col - start}v1h-${col - start}z`;
    }
  }
  return { d, size: full };
}

export default function QrCode({ value, title, className }: QrCodeProps) {
  const { d, size: full } = qrPath(value);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${full} ${full}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? "QR code"}
      className={className}
    >
      {/* White background = the quiet zone (also on dark paper / screens) */}
      <rect width={full} height={full} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
