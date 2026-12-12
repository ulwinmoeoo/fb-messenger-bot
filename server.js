import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 10000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL_NAME = "gemini-3.5-flash-lite";
const SHOP_SITE_URL = "https://sites.google.com/view/99restaurantbangkok/home";

// Website အချက်အလက်များကို သိမ်းထားမည့် Cache
let cachedShopInfo = "";
let lastFetchedTime = 0;

// Customer တစ်ဦးချင်းစီ၏ စကားပြောမှတ်တမ်း (နောက်ဆုံး ၆ ကြောင်း)
const userHistories = new Map();

function decodeHtmlEntities(str) {
  return str
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractReadableTextAndLinks(html) {
  // Script နှင့် Style tag များ ဖယ်ရှားခြင်း
  let cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");

  // Google Maps နှင့် ဖုန်း Link များ မပျောက်သွားအောင် စာသားဘေးတွင် ထည့်ပေးခြင်း
  cleaned = cleaned.replace(
    /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_, href, inner) => {
      const label = inner.replace(/<[^>]+>/g, " ").trim();
      if (
        href.includes("maps") ||
        href.includes("goo.gl") ||
        href.startsWith("tel:")
      ) {
        return `${label} (${href}) `;
      }
      return `${label} `;
    }
  );

  // HTML tag များ ဖယ်ပြီး စာသားသန့်စင်ခြင်း
  cleaned = decodeHtmlEntities(cleaned.replace(/<[^>]+>/g, "\n"));
  const lines = cleaned
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1);

  // ထပ်နေသော စာကြောင်းများ ဖယ်ရှားခြင်း
  return [...new Set(lines)].join("\n");
}

async function getShopInfo() {
  const THIRTY_MINUTES = 30 * 60 * 1000;
  if (cachedShopInfo && Date.now() - lastFetchedTime < THIRTY_MINUTES) {
    return cachedShopInfo;
  }

  try {
    const res = await fetch(SHOP_SITE_URL);
    if (!res.ok) throw new Error(`Site fetch failed: ${res.status}`);
    const homeHtml = await res.text();

    // Website အတွင်းရှိ အခြား Page လင့်ခ်များ (ဥပမာ /menu, /contact) ရှာဖွေခြင်း
    const subLinks = new Set();
    const linkMatches = homeHtml.matchAll(
      /href=["'](\/view\/99restaurantbangkok\/[^"'#?]+)["']/gi
    );
    for (const m of linkMatches) {
      subLinks.add(`https://sites.google.com${m[1]}`);
    }

    let combinedText = `=== Main Page (${SHOP_SITE_URL}) ===\n${extractReadableTextAndLinks(homeHtml)}`;

    for (const url of [...subLinks].slice(0, 5)) {
      if (url === SHOP_SITE_URL) continue;
      try {
        const subRes = await fetch(url);
        if (subRes.ok) {
          const subHtml = await subRes.text();
          combinedText += `\n\n=== Sub Page (${url}) ===\n${extractReadableTextAndLinks(subHtml)}`;
        }
      } catch (e) {
        console.error("Subpage fetch error:", url, e.message);
      }
    }

    cachedShopInfo = combinedText.slice(0, 12000);
    lastFetchedTime = Date.now();
    console.log("Loaded shop info from Google Site, length:", cachedShopInfo.length);
  } catch (err) {
    console.error("Error loading shop site:", err.message);
  }

  return (
    cachedShopInfo ||
    `Website: ${SHOP_SITE_URL} (99 Restaurant Bangkok)`
  );
}

function buildSystemInstruction(shopInfo) {
  return `သင်သည် ဘန်ကောက်မြို့ရှိ စားသောက်ဆိုင် (99 Restaurant / Burma Next Page) ၏ ဆိုင်ဝန်ထမ်းဖြစ်သည်။
ဆိုင်မှာ လူချင်းစကားပြောနေသလို ရင်းရင်းနှီးနှီးနဲ့ လူဆန်ဆန်ပဲ ပြန်ဖြေပါ။

စကားပြောပုံ စည်းမျဉ်းများ-
1. AI လို စာအရှည်ကြီးတွေ၊ ခေါင်းစဉ်ခွဲတွေ၊ အမှတ်စဉ်တွေနဲ့ တောင့်တောင့်ကြီး လုံးဝ မဖြေပါနဲ့။
2. တိုတိုတုတ်တုတ် (၂ ကြောင်း မှ ၄ ကြောင်းခန့်)၊ ပေါ့ပေါ့ပါးပါးနဲ့ ယဉ်ကျေးအောင် ပြောပါ။
3. "ရပါတယ်ဗျာ"၊ "ရှိပါတယ်ခင်ဗျာ"၊ "ဘာယူမလဲခင်ဗျာ"၊ "ပို့ပေးရမလားခင်ဗျာ" စသဖြင့် သဘာဝကျကျ ပြောပါ။
4. Customer မေးတဲ့ ဘာသာစကား (မြန်မာ / English / ထိုင်း) အတိုင်း ပြန်ဖြေပါ။
5. အောက်ပါ ဆိုင်အချက်အလက်ထဲမှာ ပါတဲ့ Menu၊ ဈေးနှုန်း၊ ဖုန်းနံပါတ်နဲ့ Google Maps လင့်ခ်တွေကိုပဲ အတိအကျ ဖြေပါ။
6. အချက်အလက်ထဲမှာ မပါတာ မေးလာရင် ကိုယ်တိုင် မခန့်မှန်းဘဲ "ခဏလေးနော်ဗျာ၊ ဆိုင်ကလူကို မေးပြီး ပြန်ပြောပေးပါမယ်ခင်ဗျာ" လို့ ပေါ့ပေါ့ပါးပါး ပြောပါ။

--- ဆိုင်အချက်အလက်များ (Website မှ) ---
${shopInfo}`;
}

async function sendTextMessage(recipientId, text) {
  const url = `https://graph.facebook.com/v21.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient: { id: recipientId },
      message: { text },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Messenger Send API Error:", errText);
  }
}

async function replyFromImage(imageUrl, senderId) {
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) {
    throw new Error(`Failed to fetch image: ${imgRes.status}`);
  }

  const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await imgRes.arrayBuffer();
  const base64Data = Buffer.from(arrayBuffer).toString("base64");
  const shopInfo = await getShopInfo();

  const prompt = `ပို့လာတဲ့ ပုံကို ကြည့်ပြီး ဆိုင်ဝန်ထမ်းလို တိုတိုတုတ်တုတ် လူဆန်ဆန် ပြန်ဖြေပါ-
- ငွေလွှဲ Slip ပုံ ဖြစ်ပါက ငွေပမာဏနဲ့ လွှဲအောင်မြင်မှုကို စစ်ပြီး "ရပါတယ်ဗျာ၊ [ငွေပမာဏ] ဝင်တာ သေချာပါပြီခင်ဗျာ။ ကျေးဇူးတင်ပါတယ်ဗျာ၊ ဘယ်ကို ပို့ပေးရမလဲခင်ဗျာ" လိုမျိုး လိုရင်းပဲ ပြောပါ။
- Slip မှုန်နေရင် သို့မဟုတ် မရှင်းရင် "ခဏလေးနော်ဗျာ၊ ပုံလေး နည်းနည်းမရှင်းလို့ ဆိုင်ကလူ ပြန်ကြည့်ပေးပါမယ်ခင်ဗျာ" လို့ ပြောပါ။
- အစားအသောက်ပုံ ဖြစ်နေရင် ဘာဟင်းလဲ ပြောပြီး မှာယူမလား / ပို့ပေးရမလား မေးပါ။`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      {
        inlineData: {
          data: base64Data,
          mimeType,
        },
      },
      prompt,
    ],
    config: {
      systemInstruction: buildSystemInstruction(shopInfo),
      temperature: 0.5,
    },
  });

  const reply =
    response.text?.trim() ||
    "ရပါတယ်ဗျာ၊ ပုံရပါပြီခင်ဗျာ။ ဘာဆက်လုပ်ပေးရမလဲခင်ဗျာ။";

  const history = userHistories.get(senderId) || [];
  history.push({ role: "user", parts: [{ text: "[ပုံတစ်ပုံ ပို့လိုက်သည်]" }] });
  history.push({ role: "model", parts: [{ text: reply }] });
  userHistories.set(senderId, history.slice(-6));

  return reply;
}

async function replyFromText(userText, senderId) {
  const shopInfo = await getShopInfo();
  const history = userHistories.get(senderId) || [];

  const contents = [
    ...history,
    { role: "user", parts: [{ text: userText }] },
  ];

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction: buildSystemInstruction(shopInfo),
      temperature: 0.6,
    },
  });

  const reply =
    response.text?.trim() ||
    "ရပါတယ်ဗျာ၊ ဘာယူမလဲခင်ဗျာ။";

  history.push({ role: "user", parts: [{ text: userText }] });
  history.push({ role: "model", parts: [{ text: reply }] });
  userHistories.set(senderId, history.slice(-6));

  return reply;
}

app.get("/", (req, res) => {
  res.status(200).send("99 Restaurant / Burma Next Messenger Bot is running.");
});

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verified!");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post("/webhook", async (req, res) => {
  const body = req.body;
  if (body.object !== "page") {
    return res.sendStatus(404);
  }

  res.status(200).send("EVENT_RECEIVED");

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      if (!event.message || event.message.is_echo) continue;

      const senderId = event.sender.id;

      try {
        const attachments = event.message.attachments || [];
        const imageAttachment = attachments.find((att) => att.type === "image");

        if (imageAttachment?.payload?.url) {
          const reply = await replyFromImage(imageAttachment.payload.url, senderId);
          await sendTextMessage(senderId, reply);
        } else if (event.message.text) {
          const reply = await replyFromText(event.message.text, senderId);
          await sendTextMessage(senderId, reply);
        }
      } catch (err) {
        console.error("Webhook processing error:", err);
        await sendTextMessage(
          senderId,
          "ခဏလေးနော်ဗျာ၊ ဆိုင်ကလူ ပြန်ကြည့်ပေးပါမယ်ခင်ဗျာ။"
        );
      }
    }
  }
});

app.listen(PORT, async () => {
  console.log(`Webhook server listening on ${PORT}`);
  await getShopInfo();
});
