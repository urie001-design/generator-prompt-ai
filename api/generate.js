export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diatur di Environment Variables Vercel." });
  }

  try {
    const {
      category,
      targetAi,
      topic,
      audience,
      tone,
      extra,
      animationStyle,
      cameraMove,
      lightingMood,
      aspectRatio,
      sceneCount,
      enhanceMode
    } = req.body || {};

    if (!topic || !String(topic).trim()) {
      return res.status(400).json({ error: "Topik / Produk / Ide Utama wajib diisi." });
    }

    const isAnimationMode = category === "Video Animasi";
    const parsedScenes = Number(sceneCount) || 1;
    const isEnhancePrompt = Boolean(enhanceMode);

    const animationAddendum = isAnimationMode
      ? `
Tambahan khusus kategori Video Animasi:
- Sertakan **Prompt Visual Animasi (Bahasa Inggris)** yang terstruktur dan kaya detail: subjek & aksi/gerakan, gaya animasi "${animationStyle || "3D cinematic animation"}", gerakan kamera "${cameraMove || "slow cinematic push-in"}", pencahayaan & suasana "${lightingMood || "dramatic lighting"}", latar belakang, dan rasio aspek "${aspectRatio || "16:9"}".
- Jika jumlah adegan lebih dari 1 (${parsedScenes} adegan), pecah menjadi ${parsedScenes} adegan berurutan (Adegan 1 s/d Adegan ${parsedScenes}) dengan alur yang menyatu dan konsistensi karakter/lingkungan yang jelas.
- Sertakan **Catatan Konsistensi Adegan** agar karakter/visual tetap selaras antar-shot.
- Sertakan **Draf Narasi / Voice Over (Bahasa Indonesia)** singkat yang sesuai gaya bahasa "${tone || "Natural, jujur, dan persuasif"}".
`
      : "";

    const enhanceAddendum = isEnhancePrompt
      ? `
Mode Prompt Enhancer aktif:
- Perlakukan input pengguna (termasuk isi Detail Tambahan / Batasan) sebagai draf prompt mentah/kasar yang perlu dirombak dan ditingkatkan kualitasnya secara signifikan.
- Perjelas instruksi, hilangkan ambiguitas, perbaiki struktur prompt agar AI tujuan menghasilkan jawaban yang jauh lebih tajam, spesifik, dan siap pakai.
`
      : "";

    const metaInstruction = `
Anda adalah seorang Senior Prompt Engineer kelas dunia. Tugas Anda adalah mengubah input singkat pengguna menjadi SATU "Master Prompt" yang sangat jelas, terstruktur, detail, dan siap langsung ditempel ke AI tujuan agar hasilnya memuaskan.

Aturan penyusunan Master Prompt:
1. Gunakan struktur yang rapi (misalnya: Peran/Role, Tujuan Utama, Konteks & Target Audiens, Instruksi Langkah demi Langkah, Aturan/Larangan agar tidak klise, dan Format Output).
2. Jika Target AI adalah AI Image atau AI Video Generator${isAnimationMode ? " (atau kategori Video Animasi)" : ""}, tulis prompt visual dalam Bahasa Inggris yang kaya detail (subjek, aksi/pose, komposisi kamera, pencahayaan, suasana/mood, gaya visual, kualitas), disertai panduan singkat penggunaan.
3. Jika Target AI adalah LLM teks (ChatGPT/Gemini/Claude), tulis prompt dalam Bahasa Indonesia yang tajam, spesifik, dan memaksa AI memberikan hasil berkualitas tinggi (bukan jawaban dangkal).
4. Langsung keluarkan isi Master Prompt-nya saja tanpa basa-basi pembuka atau penutup dari Anda.
${enhanceAddendum}${animationAddendum}
Data Input Pengguna:
- Kategori: ${category || "Umum"}
- Target AI: ${targetAi || "ChatGPT / Gemini / Claude (Teks & Strategi)"}
- Topik / Produk / Ide: ${String(topic).trim()}
- Target Audiens: ${audience || "Umum"}
- Gaya Bahasa / Tone: ${tone || "Natural, jujur, dan persuasif"}
- Detail Tambahan / Draf Prompt: ${extra || "Tidak ada catatan tambahan"}
${isAnimationMode ? `- Gaya Animasi: ${animationStyle || "3D cinematic animation"}
- Gerakan Kamera: ${cameraMove || "slow cinematic push-in"}
- Pencahayaan & Mood: ${lightingMood || "dramatic lighting"}
- Rasio Aspek: ${aspectRatio || "16:9"}
- Jumlah Adegan: ${parsedScenes} adegan` : ""}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: metaInstruction }] }]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Gagal memanggil Gemini API"
      });
    }

    const resultText =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() ||
      "Tidak ada hasil yang diterima.";

    return res.status(200).json({ result: resultText });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Terjadi kesalahan pada server." });
  }
}
