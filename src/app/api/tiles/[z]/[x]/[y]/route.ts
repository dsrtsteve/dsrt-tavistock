import { NextRequest } from "next/server";

type RouteContext = { params: Promise<{ z: string; x: string; y: string }> };

export const runtime = "edge";

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { z, x, y } = await params;

  const apiKey = process.env.OS_API_KEY;
  if (!apiKey) {
    return new Response("OS API key not configured", { status: 500 });
  }

  const osUrl = `https://api.os.uk/maps/raster/v1/zxy/Outdoor_3857/${z}/${x}/${y}.png?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(osUrl, {
    headers: { "User-Agent": "DSRT-Tavistock-Website/1.0" },
  });

  if (!res.ok) {
    return new Response(`Tile error: ${res.statusText}`, { status: res.status });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
