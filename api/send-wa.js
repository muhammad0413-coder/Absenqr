export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  const { provider, apiUrl, apiToken, target, message } = req.body || {};

  if (!apiUrl || !apiToken || !target || !message) {
    return res.status(400).json({
      success: false,
      message: "Parameter apiUrl, apiToken, target, atau message belum lengkap."
    });
  }

  try {
    let response;

    if (provider === "fonnte") {
      const formData = new URLSearchParams();
      formData.append("target", target);
      formData.append("message", message);

      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: apiToken,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: formData.toString()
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
    } else if (provider === "ultramsg") {
      const params = new URLSearchParams();
      params.append("token", apiToken);
      params.append("to", target);
      params.append("body", message);

      response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString()
      });
    } else {
      // Custom REST API Gateway
      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ target, phone: target, message })
      });
    }

    const rawText = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { raw: rawText };
    }

    const isOk = response.ok && parsed.status !== false;
    return res.status(isOk ? 200 : 502).json({
      success: isOk,
      message: parsed.reason || parsed.message || (isOk ? "Terkirim" : "Gateway menolak permintaan"),
      data: parsed
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal menghubungi server WA Gateway: " + error.message
    });
  }
}
