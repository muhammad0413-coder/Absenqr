export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const { provider, apiUrl, apiToken, target, message } = req.body || {};
  let cleanUrl = String(apiUrl || "").trim();
  if (cleanUrl.includes("](")) {
    cleanUrl = cleanUrl.split("](")[0].replace(/^\[/, "").trim();
  }
  cleanUrl = cleanUrl.replace(/^\[|\]$/g, "").trim();
  const cleanToken = String(apiToken || "").trim();

  if (provider === "fonnte" && (!cleanUrl || /^https?:\/\/(api\.)?fonnte\.com\/?$/i.test(cleanUrl))) {
    cleanUrl = "https://api.fonnte.com/send";
  }

  if (!cleanUrl || !cleanToken || !target || !message) {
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

      response = await fetch(cleanUrl, {
        method: "POST",
        headers: {
          Authorization: cleanToken
        },
        body: formData
      });
    } else if (provider === "wablas") {
      response = await fetch(cleanUrl, {
        method: "POST",
        headers: {
          Authorization: cleanToken,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: target,
          message: message
        })
      });
    } else {
      response = await fetch(cleanUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cleanToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          token: cleanToken,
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

    const isSuccess = response.ok && parsed.status !== false && parsed.status !== "false";
    const gatewayMsg =
      parsed.reason ||
      parsed.message ||
      parsed.detail ||
      parsed.error ||
      (rawText ? rawText.slice(0, 160) : `HTTP ${response.status}`);

    return res.status(isSuccess ? 200 : 400).json({
      success: isSuccess,
      message: isSuccess ? (gatewayMsg || "Terkirim") : gatewayMsg,
      data: parsed
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Kesalahan server gateway: " + error.message
    });
  }
}
