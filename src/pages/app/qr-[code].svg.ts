// QR кодовете в лентата за приложението: правят се при сглобяването, нищо не се пита отвън. Тъмно на светло, за да се четат лесно.
import type { APIRoute } from 'astro';
import qrcode from 'qrcode-generator';
import { href, locales } from '../../i18n';
import { ANDROID_PATH } from '../../lib/app-release';

export const getStaticPaths = () => [
  { params: { code: 'android' }, props: { path: ANDROID_PATH } },
  ...locales.map((l) => ({ params: { code: `iphone-${l}` }, props: { path: `${href(l, 'app')}#iphone` } })),
];
export const GET: APIRoute = ({ props, site }) => {
  const q = qrcode(0, 'M');
  q.addData(new URL(props.path as string, site).href);
  q.make();
  const n = q.getModuleCount(), m = 4, size = n + 2 * m;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fbf6ef" d="M0 0h${size}v${size}H0z"/><path fill="#1d1a17" d="${d}"/></svg>`, { headers: { 'Content-Type': 'image/svg+xml' } });
};
