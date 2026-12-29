import { buildKitchen } from '../../lib/kitchen/index-build';
export const GET = async () => new Response(JSON.stringify(await buildKitchen('bg')), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
