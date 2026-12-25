// Входната точка на каталога за мобилното приложение (docs/mobile/CONTENT_CONTRACT.md).
import { getMobileBuild, jsonResponse } from '../../../lib/mobile-export';

export const GET = async () => jsonResponse(JSON.stringify((await getMobileBuild()).manifest));
