// Missing URLs come back empty from the host. Serve the built not-found page with status 404.
export async function onRequest(context) {
  const response = await context.next();
  if (response.status !== 404) return response;
  try {
    const pageUrl = new URL("/404", context.request.url);
    const page = await context.env.ASSETS.fetch(pageUrl);
    if (!page.ok) return response;
    const headers = new Headers(page.headers);
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(page.body, { status: 404, headers });
  } catch {
    return response;
  }
}
