export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method tidak diizinkan. Gunakan POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diatur di Vercel." });
  }

  try {
    const body = parseBody(req);
    const message = String(body.message || "").trim();
    const systemInstruction = String(body.systemInstruction || "").trim();
    const model = body.model === "gemini-2.5-pro" ? "gemini-2.5-pro" : "gemini-2.5-flash";
    const history = Array.isArray(body.history) ? body.history : [];
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];

    const validAtts = attachments.filter(
      (a) => a && typeof a.mimeType === "string" && typeof a.data === "string" && a.data.length > 0
    );

    if (!message && validAtts.length === 0) {
      return res.status(400).json({ error: "Pesan atau lampiran tidak boleh kosong." });
    }

    const contents = history
      .slice(-10)
      .filter((h) => (h?.role === "user" || h?.role === "model") && String(h?.text || "").trim())
      .map((h) => ({
        role: h.role,
        parts: [{ text: String(h.text).trim() }],
      }));

    const parts = validAtts.map((a) => ({
      inlineData: { mimeType: a.mimeType, data: a.data },
    }));
    parts.push({ text: message || "Analisis lampiran ini dengan jelas." });
    contents.push({ role: "user", parts });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const payload = {
      contents,
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
    };

    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `Gemini HTTP ${r.status}` });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("")
        .trim() || "(Kosong)";

    return res.status(200).json({ reply, model });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Gagal memproses permintaan." });
  }
}
