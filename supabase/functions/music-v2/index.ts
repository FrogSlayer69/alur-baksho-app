import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

// Built-in Open-Source / Public-Domain / CC0 Loops & Classical Clips (always available)
const OPEN_SOURCE_TRACKS = [
  {
    id: "os-lofi-sunset",
    title: "Dhaka Rooftop Rain (Open-Source Synth)",
    artist: "Alur Baksho Studio · CC0",
    audio_url: "builtin:lofi-rain",
    cover_url: "",
    source: "opensource",
  },
  {
    id: "os-adda-groove",
    title: "Midnight Adda Groove (Open-Source Beat)",
    artist: "Alur Baksho Studio · CC0",
    audio_url: "builtin:adda-groove",
    cover_url: "",
    source: "opensource",
  },
  {
    id: "os-golden-chill",
    title: "Warm Chai & Acoustic Breeze (CC0)",
    artist: "Alur Baksho Studio · CC0",
    audio_url: "builtin:chai-breeze",
    cover_url: "",
    source: "opensource",
  },
  {
    id: "os-cyber-neon",
    title: "Neon Night Drive (Open-Source Retro)",
    artist: "Alur Baksho Studio · CC0",
    audio_url: "builtin:neon-drive",
    cover_url: "",
    source: "opensource",
  },
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    let q = (url.searchParams.get("q") ?? "").trim();
    if (!q && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      q = String(body?.q ?? "").trim();
    }

    const searchTerm = q || "chill lofi beats";
    const itunesUrl = `https://itunes.apple.com/search?media=music&entity=song&limit=20&term=${encodeURIComponent(
      searchTerm
    )}`;

    let catalogResults: Array<{
      id: string;
      title: string;
      artist: string;
      audio_url: string;
      cover_url: string;
      source: string;
    }> = [];

    try {
      const res = await fetch(itunesUrl, {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const payload = await res.json();
        const items = Array.isArray(payload?.results) ? payload.results : [];
        catalogResults = items
          .filter((item: Record<string, unknown>) => typeof item.previewUrl === "string" && item.previewUrl)
          .map((item: Record<string, unknown>) => ({
            id: `itunes-${item.trackId ?? Math.random().toString(36).slice(2, 9)}`,
            title: String(item.trackName ?? "Untitled Track").slice(0, 90),
            artist: String(item.artistName ?? "Artist").slice(0, 80),
            audio_url: String(item.previewUrl),
            cover_url: String(item.artworkUrl100 ?? ""),
            source: "itunes",
          }));
      }
    } catch (_) {
      // Fallback cleanly to built-in open-source tracks if external catalog is unreachable
    }

    const matchingOpenSource = q
      ? OPEN_SOURCE_TRACKS.filter(
          (t) =>
            t.title.toLowerCase().includes(q.toLowerCase()) ||
            t.artist.toLowerCase().includes(q.toLowerCase())
        )
      : OPEN_SOURCE_TRACKS;

    const results = q ? [...matchingOpenSource, ...catalogResults] : [...OPEN_SOURCE_TRACKS, ...catalogResults];

    return new Response(JSON.stringify({ results }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        results: OPEN_SOURCE_TRACKS,
        error: err instanceof Error ? err.message : "Music lookup warning",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
