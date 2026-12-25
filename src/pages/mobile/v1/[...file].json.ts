// Индексите и рецептите на мобилния каталог: името носи отпечатъка на съдържанието, затова файлът никога не се променя на място.
import { getMobileBuild, jsonResponse, MOBILE_BASE } from '../../../lib/mobile-export';

export const getStaticPaths = async () =>
  (await getMobileBuild()).files.map((f) => ({ params: { file: f.path.slice(MOBILE_BASE.length + 1, -'.json'.length) }, props: { body: f.body } }));

export const GET = ({ props }: { props: { body: string } }) => jsonResponse(props.body);
