import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 10000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL_NAME = "gemini-3.5-flash-lite";

// Messenger ဆီ စာပြန်ပို့ပေးမယ့် Function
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

// ငွေလွှဲ Slip (သို့မဟုတ်) ပုံများကို Gemini ဖြင့် စစ်ဆေးခြင်း
async function replyFromImage(imageUrl) {
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) {
    throw new Error(`Failed to fetch image: ${imgRes.status}`);
  }

  const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await imgRes.arrayBuffer();
  const base64Data = Buffer.from(arrayBuffer).toString("base64");

  const prompt = `သင်သည် "Burma Next" ဆိုင်၏ ဖော်ရွေယဉ်ကျေးသော Customer Service ဝန်ထမ်းဖြစ်သည်။
ပို့လာသော ပုံကို သေချာစစ်ဆေးပြီး မြန်မာဘာသာဖြင့် တိုတိုတုတ်တုတ် ရှင်းလင်းစွာ ပြန်ဖြေပါ-
၁။ ပုံသည် ဘဏ်ငွေလွှဲ Slip (ဥပမာ- Krungthai, KBank, SCB, PromptPay, KBZPay, WavePay စသည်) ဖြစ်ပါက "ငွေလွှဲ Slip လက်ခံရရှိပါတယ်ခင်ဗျာ" ဟု အရင်ပြောပြီး ပုံထဲမှ အချက်အလက်များ (ငွေပမာဏ၊ လွှဲသူ၊ လက်ခံသူ၊ ရက်စွဲ/အချိန်၊ Ref No.) ကို စာရင်းလုပ်ပြပေးပါ။ ထို့နောက် ဆိုင်မှ ပြန်လည်စစ်ဆေးပြီး အမြန်ဆုံး ဆောင်ရွက်ပေးပါမည်ဟု ပြောပါ။
၂။ ပုံသည် ငွေလွှဲ Slip မဟုတ်ဘဲ အစားအသောက်ပုံ သို့မဟုတ် အခြားပုံ ဖြစ်နေပါက ပုံထဲမှ အရာကို အသိအမှတ်ပြုပြီး ဘာများကူညီပေးရမလဲ / မှာယူလိုပါသလားဟု ယဉ်ကျေးစွာ မေးမြန်းပါ။`;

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
  });

  return (
    response.text?.trim() ||
    "ပုံလက်ခံရရှိပါတယ်ခင်ဗျာ။ ဆိုင်ကလူ ခဏနေ ပြန်စစ်ပေးပါမယ်နော်။"
  );
}

// Customer ပို့လာသော စာသားများကို AI ဖြင့် ပြန်ဖြေခြင်း
async function replyFromText(userText) {
  const prompt = `သင်သည် "Burma Next" Facebook Page ၏ ဖော်ရွေယဉ်ကျေးသော Customer Service ဝန်ထမ်းဖြစ်သည်။
Customer ပြောလာသော စကားကို မြန်မာဘာသာဖြင့် သဘာဝကျကျ၊ ယဉ်ကျေးစွာ ပြန်ဖြေပေးပါ။
- လိုရင်းတိုရှင်း ဖြေပါ။
- မှာယူလိုသည်များ ရှိပါက မေးမြန်းပါ၊ ငွေလွှဲပြီးပါက Slip ပုံ ပို့ထားနိုင်ကြောင်း လိုအပ်မှသာ အသိပေးပါ။

Customer: ${userText}`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
  });

  return (
    response.text?.trim() ||
    "မင်္ဂလာပါခင်ဗျာ။ ဘာများ ကူညီပေးရမလဲခင်ဗျာ။"
  );
}

// Health check
app.get("/", (req, res) => {
  res.status(200).send("Burma Next Messenger Bot is running.");
});

// Meta Webhook Verification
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

// Incoming Messenger Events
app.post("/webhook", async (req, res) => {
  const body = req.body;
  if (body.object !== "page") {
    return res.sendStatus(404);
  }

  // Meta ဆီ 200 OK အမြန်ပြန်ပို့ထားမည်
  res.status(200).send("EVENT_RECEIVED");

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      if (!event.message || event.message.is_echo) continue;

      const senderId = event.sender.id;

      try {
        const attachments = event.message.attachments || [];
        const imageAttachment = attachments.find((att) => att.type === "image");

        if (imageAttachment?.payload?.url) {
          const reply = await replyFromImage(imageAttachment.payload.url);
          await sendTextMessage(senderId, reply);
        } else if (event.message.text) {
          const reply = await replyFromText(event.message.text);
          await sendTextMessage(senderId, reply);
        }
      } catch (err) {
        console.error("Webhook processing error:", err);
        await sendTextMessage(
          senderId,
          "ခဏလေးနော်ဗျာ။ အခု ခဏပြတ်သွားလို့ ဆိုင်ကလူ ပြန်ကြည့်ပေးပါမယ်ခင်ဗျာ။"
        );
      }
    }
  }
});

app.listen(PORT, () => {
  console.log(`Webhook server listening on ${PORT}`);
});
