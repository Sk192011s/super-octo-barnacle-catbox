import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

serve(async (req) => {
  const url = new URL(req.url);

  // ၁။ Home Page (Link Generator UI)
  if (url.pathname === "/") {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Catbox Streamer</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body { font-family: sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; background: #f0f2f5; }
          .card { background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
          h2 { text-align: center; color: #333; }
          input, button { width: 100%; padding: 12px; margin: 10px 0; border-radius: 5px; box-sizing: border-box; }
          input { border: 1px solid #ddd; }
          button { background: #007bff; color: white; border: none; cursor: pointer; font-weight: bold; }
          button:hover { background: #0056b3; }
          #result { display: none; margin-top: 20px; }
          .copy-box { background: #e9ecef; padding: 10px; word-break: break-all; border: 1px dashed #666; cursor: pointer; }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>🎬 Catbox Stream & Download</h2>
          <label>Paste Catbox Link:</label>
          <input type="text" id="catboxInput" placeholder="https://files.catbox.moe/xyz.mp4">
          <button onclick="generateLink()">Generate Stream Link 🚀</button>
          
          <div id="result">
            <label>Your Link (For APK & Download):</label>
            <div class="copy-box" id="outputLink" onclick="copyToClipboard()"></div>
            <p style="text-align:center; color:green;" id="copyMsg"></p>
          </div>
        </div>
        <script>
          function generateLink() {
            const input = document.getElementById('catboxInput').value.trim();
            if (!input.includes('catbox.moe')) return alert('Invalid Link!');
            const filename = input.split('/').pop();
            const newLink = window.location.origin + '/stream/' + filename;
            document.getElementById('outputLink').innerText = newLink;
            document.getElementById('result').style.display = 'block';
          }
          function copyToClipboard() {
            navigator.clipboard.writeText(document.getElementById('outputLink').innerText);
            document.getElementById('copyMsg').innerText = "✅ Copied!";
          }
        </script>
      </body>
      </html>
    `;
    return new Response(html, { headers: { "content-type": "text/html" } });
  }

  // ၂။ Streaming Engine (Range Support)
  // Link: https://your-app.deno.dev/stream/filename.mp4
  if (url.pathname.startsWith("/stream/")) {
    const fileName = url.pathname.replace("/stream/", "");
    const catboxUrl = `https://files.catbox.moe/${fileName}`;

    try {
      // Player က တောင်းတဲ့ Range (ဥပမာ: 0-1024 bytes) ကို ဖမ်းမယ်
      const rangeRequest = req.headers.get("range");
      const headers = new Headers();
      
      // Range ပါရင် Catbox ကို အဲ့ဒီ range အတိုင်း လှမ်းတောင်းမယ် (ဒါမှ ရှေ့တိုးနောက်ဆုတ်ရမှာ)
      if (rangeRequest) {
        headers.set("Range", rangeRequest);
      }

      // Catbox ကို လှမ်းခေါ်မယ်
      const upstreamRes = await fetch(catboxUrl, { headers });

      // Catbox ဆီက ပြန်လာတဲ့ Header တွေကို ပြင်မယ်
      const resHeaders = new Headers(upstreamRes.headers);

      // 🔥 Streaming အတွက် အရေးကြီးဆုံး ပြင်ဆင်ချက်များ 🔥
      
      // 1. Content-Type ကို video/mp4 ထားမှ Player က ဖတ်မယ်
      // (အရင်က application/octet-stream ထားလို့ Player မှာ မပွင့်တာပါ)
      resHeaders.set("Content-Type", "video/mp4");

      // 2. Download လုပ်ရင် နာမည်မှန်အောင် ထည့်မယ်
      // 'attachment' ထည့်ထားပေမဲ့ video/mp4 ဖြစ်လို့ Player တွေက Play တတ်ပါတယ်
      resHeaders.set("Content-Disposition", `attachment; filename="${fileName}"`);

      // 3. CORS ဖွင့်ပေးမယ် (Web Player တွေအတွက်)
      resHeaders.set("Access-Control-Allow-Origin", "*");
      resHeaders.set("Accept-Ranges", "bytes");

      // User ဆီ ပြန်ပို့မယ် (200 OK သို့မဟုတ် 206 Partial Content)
      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        headers: resHeaders,
      });

    } catch (err) {
      return new Response("Stream Error", { status: 500 });
    }
  }

  return new Response("Not Found", { status: 404 });
});
