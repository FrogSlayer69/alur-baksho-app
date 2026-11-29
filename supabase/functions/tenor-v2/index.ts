import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const FALLBACK_GIFS = [
  { url: "https://media.tenor.com/WsWej1C3ePYAAAAM/yippee-cat-kitty.gif", title: "Yippee Cat" },
  { url: "https://media.tenor.com/28qJp9li1WQAAAAM/lumedoallumenaria-dancing-cat-ai.gif", title: "Dancing Cat Vibe" },
  { url: "https://media.tenor.com/HKb7CYTOH_8AAAAM/heh-cat.gif", title: "Heh Cat" },
  { url: "https://media1.tenor.com/m/k-Y_65KZYj0AAAAC/no-thoughts-only-potato-potato.gif", title: "Only Potato" },
];

const FALLBACK_STICKERS = [
  { url: "https://media.tenor.com/ILrYYw9JZ2AAAAAm/el-gato.webp", title: "El Gato" },
  { url: "https://media.tenor.com/CeFAp9e3xuUAAAAm/lindo-gato-feliz.webp", title: "Happy Cat" },
  { url: "https://media.tenor.com/zHk9ZfeUNyIAAAAm/cat-blush.webp", title: "Cat Blush" },
  { url: "https://media.tenor.com/JkUPOiWMS7wAAAAm/cat-cry.webp", title: "Crying Cat" },
];

function slugifyQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

function humanizeSlug(url: string): string {
  const parts = url.split("/");
  const file = parts[parts.length - 1] || "";
  return file
    .replace(/\.(gif|webp|png)$/i, "")
    .replace(/[-_]+/g, " ")
    .trim() || "Tenor";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const reqUrl = new URL(req.url);
    let q = reqUrl.searchParams.get("q") || "";
    let mediaType = reqUrl.searchParams.get("type") || "gif";

    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      if (body?.q) q = String(body.q);
      if (body?.type) mediaType = String(body.type);
    }

    const isSticker = mediaType === "sticker";
    const defaultVibe = isSticker ? "cute vibe" : "trending funny";
    const slug = slugifyQuery(q || defaultVibe) || (isSticker ? "cute-cat" : "happy-vibe");
    const targetUrl = isSticker
      ? `https://tenor.com/search/${slug}-stickers`
      : `https://tenor.com/search/${slug}-gifs`;

    const resp = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    const html = resp.ok ? await resp.text() : "";

    const pattern = isSticker
      ? /https:\/\/media\.tenor\.com\/[A-Za-z0-9_-]+AAAAm\/[A-Za-z0-9_-]+\.webp/g
      : /https:\/\/media\.tenor\.com\/[A-Za-z0-9_-]+AAAAM\/[A-Za-z0-9_-]+\.gif/g;

    const matches = html.match(pattern) || [];
    const seen = new Set<string>();
    const items: Array<{ url: string; title: string }> = [];

    for (const url of matches) {
      if (!seen.has(url)) {
        seen.add(url);
        items.push({ url, title: humanizeSlug(url) });
      }
      if (items.length >= 24) break;
    }

    if (items.length === 0) {
      const fallbackRegex = /https:\/\/media1?\.tenor\.com\/[^"\\\s<>]+?\.(?:gif|webp)/g;
      for (const url of html.match(fallbackRegex) || []) {
        if (!seen.has(url)) {
          seen.add(url);
          items.push({ url, title: humanizeSlug(url) });
        }
        if (items.length >= 20) break;
      }
    }

    const finalResults = items.length > 0 ? items : isSticker ? FALLBACK_STICKERS : FALLBACK_GIFS;

    return new Response(JSON.stringify({ type: isSticker ? "sticker" : "gif", results: finalResults }), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (_err) {
    return new Response(
      JSON.stringify({ type: "gif", results: FALLBACK_GIFS }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
