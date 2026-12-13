import { contentIndex } from '../lib/site-data';
// The knowledge graph as data, for anyone who wants to build on it.
export function GET() {
  const { graph } = contentIndex();
  return new Response(JSON.stringify(graph), { headers: { 'Content-Type': 'application/json' } });
}
