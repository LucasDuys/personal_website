// GitHub's public calendar as { total, days: [[date, count], ...] }. Counts only: never what was worked on, or where.
export function parse(html) {
  const date = Object.fromEntries([...html.matchAll(/data-date="(\d{4}-\d\d-\d\d)" id="([\w-]+)"/g)].map(([, d, id]) => [id, d]));
  const days = [...html.matchAll(/<tool-tip[^>]* for="([\w-]+)"[^>]*>(No|[\d,]+) contribution/g)].filter(([, id]) => date[id])
    .map(([, id, n]) => [date[id], n === 'No' ? 0 : +n.replaceAll(',', '')]).sort(([a], [b]) => (a < b ? -1 : 1));
  const total = days.reduce((sum, [, n]) => sum + n, 0);
  if (days.length < 360 || days.length !== Object.keys(date).length || !total) throw new Error('GitHub changed its calendar');
  return { total, days };
}

export async function GET() {
  try {
    const r = await fetch('https://github.com/users/LucasDuys/contributions', { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    return Response.json(parse(await r.text()), { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400' } });
  } catch (e) {
    console.error(e); return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });   // the page then leaves the section out
  }
}
