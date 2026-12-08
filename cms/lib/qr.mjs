// QR-код като вграден SVG (без външни услуги: ключът за двустепенната защита не напуска сървъра).
import qrcode from 'qrcode-generator';

/** Черно-бял SVG с тих периметър; ниво на корекция M. Връща низ, готов за вграждане в HTML. */
export function qrSvg(text, { cell = 6, margin = 4 } = {}) {
  const q = qrcode(0, 'M');
  q.addData(String(text), 'Byte');
  q.make();
  const n = q.getModuleCount(), size = (n + margin * 2) * cell;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${(c + margin) * cell} ${(r + margin) * cell}h${cell}v${cell}h-${cell}z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="QR код за приложението за удостоверяване" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
