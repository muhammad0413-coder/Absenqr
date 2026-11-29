// Lokasi file: api/send-wa.js
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const { provider, apiUrl, apiToken, target, message } = req.body || {};

  if (!apiUrl || !apiToken || !target || !message) {
    return res.status(400).json({
      success: false,
      message: "Konfigurasi API URL, Token, nomor tujuan, atau pesan belum lengkap."
    });
  }

  try {
    let response;

    if (provider === "fonnte") {
      const formData = new URLSearchParams();
      formData.append("target", target);
      formData.append("message", message);
      formData.append("countryCode", "62");

      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: apiToken
        },
        body: formData
      });
    } else if (provider === "wablas") {
      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: apiToken,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: target,
          message: message
        })
      });
    } else {
      // Ultramsg atau Custom HTTP REST API
      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          token: apiToken,
          to: target,
          target: target,
          body: message,
          message: message
        })
      });
    }

    const rawText = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { detail: rawText };
    }

    const isSuccess = response.ok && parsed.status !== false;
    return res.status(isSuccess ? 200 : 400).json({
      success: isSuccess,
      message: parsed.reason || parsed.message || (isSuccess ? "Terkirim" : "Gagal dari gateway"),
      data: parsed
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Kesalahan server gateway: " + error.message
    });
  }
}
