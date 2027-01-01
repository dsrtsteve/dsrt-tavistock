import sharp from "sharp";
import { createServerSupabase } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";

export const runtime = "nodejs";

const thumbnailSizes = {
  callout: { width: 320, height: 214, quality: 70 },
  card: { width: 720, height: 480, quality: 76 },
} as const;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string }> },
) {
  const { path } = await params;
  const variant = new URL(request.url).searchParams.get("variant");
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (
    !supabaseConfig() ||
    !/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path) ||
    (variant !== null && variant !== "callout" && variant !== "card")
  ) {
    return new Response("Not found", { status: 404, headers });
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.storage
    .from("blog-images")
    .download(path);
  if (error || !data)
    return new Response("Not found", { status: 404, headers });

  if (!variant) {
    return new Response(data, {
      headers: { ...headers, "Content-Type": data.type },
    });
  }

  try {
    const size = thumbnailSizes[variant];
    const thumbnail = await sharp(Buffer.from(await data.arrayBuffer()), {
      limitInputPixels: 50_000_000,
    })
      .resize(size.width, size.height, {
        fit: "cover",
        withoutEnlargement: true,
      })
      .webp({ quality: size.quality })
      .toBuffer();

    return new Response(new Uint8Array(thumbnail), {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  } catch {
    return new Response("Unable to process image", { status: 500, headers });
  }
}
