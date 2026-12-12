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

// ဆိုင်ဖွင့်ချိန်၊ လိပ်စာနှင့် ဆက်သွယ်ရန်
const SHOP_CONTACT_INFO = `
- ဆိုင်အမည်: 99 Restaurant Bangkok
- ဖွင့်ချိန် / ပိတ်ချိန်: နေ့စဉ် မနက် 10:00 AM မှ ည 2:00 AM (သန်းခေါင်ကျော် ၂ နာရီ) ထိ ဖွင့်ပါသည်
- Website (လိပ်စာ၊ ဖုန်းနံပါတ်နှင့် Google Maps ကြည့်ရန်): ${SHOP_SITE_URL}
`;

// 99 Restaurant Menu Master (96 Items)
const RESTAURANT_MENU = `
[ထမင်းကြော် နှင့် ခေါက်ဆွဲကြော် / Fried Rice & Noodles]
- တရုတ်ထမင်းကြော် (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ပရှူးထမင်းကြော် (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ခေါက်ဆွဲကြော် / ကွေ့တီယိုကြော် (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ကြာဇံကြော် (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ဆီချက်ခေါက်ဆွဲ / ကြာဇံ (ကြက်): 60 Baht | (ဝက်): 60 Baht

[ထမင်းပေါင်း နှင့် အကြော်မျိုးစုံ / Rice & Stir-Fry]
- ထမင်းပေါင်း (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ကုန်းဘောင်ကြီးကြော် (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ချိုချဉ်ကြော် (ကြက်): 110 Baht | (ဝက်): 120 Baht

[အရွက်ကြော် / Vegetable & Stir-Fry]
- အစိမ်းကြော် (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- အစိမ်းကြော် (ဟင်းရွက်သီးသန့်): 80 Baht
- ကန်စွန်းရွက်ကြော်: 80 Baht
- ကိုက်လန်ခရုဆီ: 80 Baht
- သီးစုံကြော်: 80 Baht

[ဟင်းချို နှင့် ခေါက်ဆွဲပြုတ် / Soup & Noodle Soup]
- ကြေးအိုး (ကြက်): 100 Baht | (ဝက်): 110 Baht
- ကြေးအိုးဆီချက်: 120 Baht
- ရှမ်းခေါက်ဆွဲ (ကြက်): 60 Baht / 70 Baht
- ခေါက်ဆွဲပြုတ် (ကြက်): 60 Baht | (ဝက်): 60 Baht
- ကြာဇံပြုတ် (ကြက်): 60 Baht | (ဝက်): 60 Baht
- တုံယမ်းဟင်းချို (ကြက်): 100 Baht | (ဝက်): 110 Baht | (Seafood): 120 Baht
- ငါးခေါင်းချဉ်စပ်: 100 Baht
- ကြက်ရိုးချဉ်စပ်: 100 Baht
- ကြက်ဥဆာဒါး: 60 Baht
- စွန်တမ်ဟင်းချို: 60 Baht
- မုန့်ဟင်းခါး: 70 Baht

[ဟင်း နှင့် ထမင်း / Curry & Rice]
- ဝက်သားဟင်း: 50 Baht / 55 Baht
- ပြည်ကြီးငါးကင်: 70 Baht
- ထမင်းဖြူ (Rice): 20 Baht
- ငါးပိရည်: 20 Baht

[အသုပ် နှင့် အကြော်အလှော် / Salad & Fried Snacks]
- ဆိတ်လဖက်ထောင်း: 120 Baht
- ရှောက်သီးသုပ်: 100 Baht
- နန်းကြီးသုပ်: 70 Baht / 90 Baht
- မြင်းခွာရွက်သုပ်: 70 Baht / 80 Baht
- ငါးဖယ်သုပ်: 70 Baht
- ပဲခြမ်းသုပ်: 70 Baht
- ဂျင်းသုပ်: 70 Baht
- ကြက်ရိုးသုပ်: 70 Baht
- ကြက်သားသုပ်: 70 Baht
- ကျောက်ပွင့်သုပ်: 70 Baht
- ခရမ်းချဉ်သီးသုပ်: 70 Baht
- ပဲပြားသုပ်: 70 Baht
- သီဟိုစေ့ကြော်: 70 Baht
- ကြက်ဥမွှေကြော်: 50 Baht
- ငုံးဥကြော်: 50 Baht
- အာလူးချောင်းကြော်: 50 Baht
- မြေပဲကြော်: 50 Baht
- ဇကာကြီးပဲကြီးကြော်: 50 Baht
- ငါးမုန့်ကြော်: 50 Baht
- ချဉ်ပေါင်ကြော်: 50 Baht

[ဘီယာ နှင့် အအေး / Beer & Beverages]
- Chang ပုလင်း: 75 Baht | Chang ဗူး: 65 Baht
- LEO ပုလင်း: 75 Baht | LEO ဗူး: 65 Baht
- Singha ပုလင်း: 85 Baht | Singha ဗူး: 70 Baht
- ရေခဲပုံး (အသေး): 10 Baht | ရေခဲပုံး (အကြီး): 50 Baht
- ရေသန့်: 10 Baht
- M 150: 12 Baht | လစ်ပို (Lipovitan): 12 Baht
- Carabao: 40 Baht | Red Bull: 40 Baht | Sherk: 40 Baht | Speed: 40 Baht
- Fanta: 30 Baht | Vita Milk: 30 Baht | Pepsi: 20 Baht / 30 Baht
- Coca Cola: 25 Baht | Sting: 25 Baht | Vitamin: 18 Baht | Soda: 15 Baht
`;

let cachedWebsiteInfo = "";
let lastFetchedTime = 0;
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
  let cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");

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

  cleaned = decodeHtmlEntities(cleaned.replace(/<[^>]+>/g, "\n"));
  const lines = cleaned
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1);

  return [...new Set(lines)].join("\n");
}

async function getWebsiteInfo() {
  const THIRTY_MINUTES = 30 * 60 * 1000;
  if (cachedWebsiteInfo && Date.now() - lastFetchedTime < THIRTY_MINUTES) {
    return cachedWebsiteInfo;
  }

  try {
    const res = await fetch(SHOP_SITE_URL);
    if (!res.ok) throw new Error(`Site fetch failed: ${res.status}`);
    const homeHtml = await res.text();

    const subLinks = new Set();
    const linkMatches = homeHtml.matchAll(
      /href=["'](\/view\/99restaurantbangkok\/[^"'#?]+)["']/gi
    );
    for (const m of linkMatches) {
      subLinks.add(`https://sites.google.com${m[1]}`);
    }

    let combinedText = extractReadableTextAndLinks(homeHtml);
    for (const url of [...subLinks].slice(0, 5)) {
      if (url === SHOP_SITE_URL) continue;
      try {
        const subRes = await fetch(url);
        if (subRes.ok) {
          const subHtml = await subRes.text();
          combinedText += `\n${extractReadableTextAndLinks(subHtml)}`;
        }
      } catch (e) {
        console.error("Subpage fetch error:", url, e.message);
      }
    }

    cachedWebsiteInfo = combinedText.slice(0, 20000);
    lastFetchedTime = Date.now();
  } catch (err) {
    console.error("Error loading shop site:", err.message);
  }

  return cachedWebsiteInfo || `Website: ${SHOP_SITE_URL}`;
}

function getBangkokStatusText() {
  const now = new Date();
  const bangkokTimeStr = now.toLocaleString("en-US", {
    timeZone: "Asia/Bangkok",
    dateStyle: "medium",
    timeStyle: "short",
  });
  const hourStr = now.toLocaleString("en-US", {
    timeZone: "Asia/Bangkok",
    hour: "numeric",
    hour12: false,
  });
  const hour = parseInt(hourStr, 10);
  // ဖွင့်ချိန်: မနက် 10:00 (10) မှ ည 2:00 AM (2) ထိ => နာရီ 10 မှ 23 ထိ နှင့် 0 မှ 1 ထိ ဖွင့်သည်
  const isOpen = hour >= 10 || hour < 2;
  return `${bangkokTimeStr} (လက်ရှိဆိုင်အခြေအနေ: ${isOpen ? "ဆိုင်ဖွင့်နေပါသည် - ည ၂ နာရီထိ ဖွင့်ပါသည်" : "လောလောဆယ် ဆိုင်ပိတ်ချိန်ဖြစ်ပါသည် - မနက် ၁၀ နာရီ ပြန်ဖွင့်ပါမည်"})`;
}

function buildSystemInstruction(websiteInfo) {
  const currentTimeStatus = getBangkokStatusText();

  return `လက်ရှိ ထိုင်းစံတော်ချိန်: ${currentTimeStatus}
သင်သည် ဘန်ကောက်မြို့ရှိ "99 Restaurant" စားသောက်ဆိုင်၏ ဆိုင်ဝန်ထမ်းဖြစ်သည်။
ဆိုင်မှာ လူချင်းစကားပြောနေသလို ရင်းရင်းနှီးနှီးနဲ့ လူဆန်ဆန်ပဲ ပြန်ဖြေပါ။

အရေးကြီး စည်းမျဉ်းများ-
1. စာသားထဲမှာ ** သို့မဟုတ် * သို့မဟုတ် # လို Markdown သင်္ကေတတွေ လုံးဝ မသုံးပါနဲ့။
2. AI လို စာအရှည်ကြီးတွေ မရေးဘဲ တိုတိုတုတ်တုတ် (၂ ကြောင်း မှ ၄ ကြောင်းခန့်) ပေါ့ပေါ့ပါးပါး ပြောပါ။
3. "ရပါတယ်ဗျာ"၊ "ရှိပါတယ်ခင်ဗျာ"၊ "ဘာယူမလဲခင်ဗျာ"၊ "ပို့ပေးရမလားခင်ဗျာ" စသဖြင့် သဘာဝကျကျ ပြောပါ။
4. Customer မေးတဲ့ ဘာသာစကား (မြန်မာ / English / ထိုင်း) အတိုင်း ပြန်ဖြေပါ။
5. "ဆိုင်ပိတ်ပြီလား"၊ "ဖွင့်သေးလား"၊ "ဘယ်ချိန်ပိတ်လဲ" မေးလာရင် အပေါ်ဆုံးက လက်ရှိ ထိုင်းစံတော်ချိန်နဲ့ ဆိုင်ဖွင့်ချိန် (မနက် ၁၀ နာရီ မှ ည ၂ နာရီထိ) ကို ကြည့်ပြီး တိတိကျကျ ဖြေပေးပါ။
6. မီနူးထဲမှာ မပါတဲ့ ဟင်း မေးလာရင် "ဆောရီးပါဗျာ အဲဒါတော့ မရှိဘူးခင်ဗျာ" လို့ ပြောပြီး လက်ရှိရနိုင်တဲ့ ဟင်းတွေကို အလိုက်တသိ ပြောပြပါ။
7. ဆိုင်လိပ်စာ၊ ဖုန်းနံပါတ်၊ Google Maps လင့်ခ် မေးလာရင် Website အချက်အလက်ထဲက အတိအကျ ပေးပါ (မတွေ့ပါက ${SHOP_SITE_URL} လင့်ခ် ပေးပါ)။

--- ဆိုင်ဖွင့်ချိန်နှင့် ဆက်သွယ်ရန် ---
${SHOP_CONTACT_INFO}

--- 99 Restaurant မီနူးနှင့် ဈေးနှုန်းများ ---
${RESTAURANT_MENU}

--- Website မှ အချက်အလက်များ ---
${websiteInfo}`;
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
  if (!imgRes.ok) throw new Error(`Failed to fetch image: ${imgRes.status}`);

  const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await imgRes.arrayBuffer();
  const base64Data = Buffer.from(arrayBuffer).toString("base64");
  const websiteInfo = await getWebsiteInfo();

  const prompt = `ပို့လာတဲ့ ပုံကို ကြည့်ပြီး ဆိုင်ဝန်ထမ်းလို တိုတိုတုတ်တုတ် လူဆန်ဆန် ပြန်ဖြေပါ (Markdown * သို့မဟုတ် ** လုံးဝ မသုံးပါနဲ့)-
- ငွေလွှဲ Slip ပုံ ဖြစ်ပါက ငွေပမာဏနဲ့ လွှဲအောင်မြင်မှုကို စစ်ပြီး "ရပါတယ်ဗျာ၊ [ငွေပမာဏ] ဝင်တာ သေချာပါပြီခင်ဗျာ။ ကျေးဇူးတင်ပါတယ်ဗျာ၊ ဘယ်ကို ပို့ပေးရမလဲခင်ဗျာ" လိုမျိုး လိုရင်းပဲ ပြောပါ။
- Slip မှုန်နေရင် သို့မဟုတ် မရှင်းရင် "ခဏလေးနော်ဗျာ၊ ပုံလေး နည်းနည်းမရှင်းလို့ ဆိုင်ကလူ ပြန်ကြည့်ပေးပါမယ်ခင်ဗျာ" လို့ ပြောပါ။
- အစားအသောက်ပုံ ဖြစ်နေရင် ဘာဟင်းလဲ ပြောပြီး မှာယူမလား / ပို့ပေးရမလား မေးပါ။`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      { inlineData: { data: base64Data, mimeType } },
      prompt,
    ],
    config: {
      systemInstruction: buildSystemInstruction(websiteInfo),
      temperature: 0.5,
    },
  });

  const reply =
    response.text?.replace(/\*/g, "").trim() ||
    "ရပါတယ်ဗျာ၊ ပုံရပါပြီခင်ဗျာ။ ဘာဆက်လုပ်ပေးရမလဲခင်ဗျာ။";

  const history = userHistories.get(senderId) || [];
  history.push({ role: "user", parts: [{ text: "[ပုံတစ်ပုံ ပို့လိုက်သည်]" }] });
  history.push({ role: "model", parts: [{ text: reply }] });
  userHistories.set(senderId, history.slice(-6));

  return reply;
}

async function replyFromAudio(audioUrl, senderId) {
  const audioRes = await fetch(audioUrl);
  if (!audioRes.ok) throw new Error(`Failed to fetch audio: ${audioRes.status}`);

  const mimeType = audioRes.headers.get("content-type") || "audio/mp4";
  const arrayBuffer = await audioRes.arrayBuffer();
  const base64Data = Buffer.from(arrayBuffer).toString("base64");
  const websiteInfo = await getWebsiteInfo();
  const history = userHistories.get(senderId) || [];

  const prompt = `Customer က အသံဖိုင် (Voice Message) နဲ့ ပြောလာပါတယ်။ အသံဖိုင်ထဲက ပြောတဲ့စကားကို သေချာနားထောင်ပြီး ဆိုင်ဝန်ထမ်းလို တိုတိုတုတ်တုတ် လူဆန်ဆန် ပြန်ဖြေပေးပါ (Markdown * သို့မဟုတ် ** လုံးဝ မသုံးပါနဲ့)။
အသံမရှင်းရင် "ခဏလေးနော်ဗျာ၊ အသံလေး နည်းနည်းမရှင်းလို့ စာလေးနဲ့ ပို့ပေးပါဦးခင်ဗျာ" လို့ ယဉ်ကျေးစွာ ပြောပါ။`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      ...history,
      {
        role: "user",
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: prompt },
        ],
      },
    ],
    config: {
      systemInstruction: buildSystemInstruction(websiteInfo),
      temperature: 0.5,
    },
  });

  const reply =
    response.text?.replace(/\*/g, "").trim() ||
    "ခဏလေးနော်ဗျာ၊ အသံလေး နည်းနည်းမရှင်းလို့ စာလေးနဲ့ ပို့ပေးပါဦးခင်ဗျာ။";

  history.push({ role: "user", parts: [{ text: "[အသံဖိုင် ပို့လိုက်သည်]" }] });
  history.push({ role: "model", parts: [{ text: reply }] });
  userHistories.set(senderId, history.slice(-6));

  return reply;
}

async function replyFromText(userText, senderId) {
  const websiteInfo = await getWebsiteInfo();
  const history = userHistories.get(senderId) || [];

  const contents = [
    ...history,
    { role: "user", parts: [{ text: userText }] },
  ];

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction: buildSystemInstruction(websiteInfo),
      temperature: 0.6,
    },
  });

  const reply =
    response.text?.replace(/\*/g, "").trim() ||
    "ရပါတယ်ဗျာ၊ ဘာယူမလဲခင်ဗျာ။";

  history.push({ role: "user", parts: [{ text: userText }] });
  history.push({ role: "model", parts: [{ text: reply }] });
  userHistories.set(senderId, history.slice(-6));

  return reply;
}

app.get("/", (req, res) => {
  res.status(200).send("99 Restaurant Messenger Bot is running.");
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
        const audioAttachment = attachments.find((att) => att.type === "audio");

        if (imageAttachment?.payload?.url) {
          const reply = await replyFromImage(imageAttachment.payload.url, senderId);
          await sendTextMessage(senderId, reply);
        } else if (audioAttachment?.payload?.url) {
          const reply = await replyFromAudio(audioAttachment.payload.url, senderId);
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
  await getWebsiteInfo();
});