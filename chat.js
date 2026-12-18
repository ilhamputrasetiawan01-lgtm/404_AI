import { GoogleGenAI } from "@google/genai";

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
    return res.status(500).json({
      error: "GEMINI_API_KEY belum diatur di Environment Variables Vercel.",
    });
  }

  try {
    const body = parseBody(req);
    const message = String(body.message || "").trim();
    const systemInstruction = String(body.systemInstruction || "").trim();
    const requestedModel = String(body.model || "gemini-2.5-flash").trim();
    const allowedModels = new Set(["gemini-2.5-flash", "gemini-2.5-pro"]);
    const model = allowedModels.has(requestedModel) ? requestedModel : "gemini-2.5-flash";

    const history = Array.isArray(body.history) ? body.history : [];
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];

    const validAttachments = attachments.filter(
      (a) => a && typeof a.mimeType === "string" && typeof a.data === "string" && a.data.length > 0
    );

    if (!message && validAttachments.length === 0) {
      return res.status(400).json({ error: "Pesan atau lampiran tidak boleh kosong." });
    }

    const contents = [];

    for (const item of history.slice(-12)) {
      if (!item || (item.role !== "user" && item.role !== "model")) continue;
      const txt = String(item.text || "").trim();
      if (!txt) continue;
      contents.push({
        role: item.role,
        parts: [{ text: txt }],
      });
    }

    const currentParts = [];
    for (const att of validAttachments) {
      currentParts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data,
        },
      });
    }
    currentParts.push({
      text: message || "Analisis lampiran ini secara jelas dan ringkas.",
    });

    contents.push({
      role: "user",
      parts: currentParts,
    });

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents,
      config: systemInstruction ? { systemInstruction } : undefined,
    });

    const reply =
      typeof response?.text === "string" && response.text.trim()
        ? response.text
        : "(Model tidak mengembalikan teks.)";

    return res.status(200).json({ reply, model });
  } catch (err) {
    console.error("[404-AI /api/chat error]", err);
    return res.status(500).json({
      error: err?.message || "Gagal memproses permintaan ke Gemini API.",
    });
  }
}
