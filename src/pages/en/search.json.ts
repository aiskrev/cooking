import { buildSearch } from '../../lib/search/index-build';
export const GET = async () => new Response(JSON.stringify(await buildSearch('en')), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
