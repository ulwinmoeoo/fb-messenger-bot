import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

const ai = new GoogleGenAI({});
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "my_verify_token";
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;

async function replyFromSlipImage(imageUrl, captionText = "") {
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) {
    throw new Error(`Failed to download image: ${imgRes.status}`);
  }

  const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await imgRes.arrayBuffer();
  const base64Image = Buffer.from(arrayBuffer).toString("base64");

  const slipPrompt = `
ဆိုင်မှာ လူချင်းစကားပြောနေသလို ရင်းရင်းနှီးနှီးနဲ့ လူဆန်ဆန်ပဲ ပြန်ဖြေပါ။
AI လို စာအရှည်ကြီးတွေ မရေးပါနဲ့။ တိုတိုတုတ်တုတ်၊ ပေါ့ပေါ့ပါးပါးနဲ့ ယဉ်ကျေးအောင် ပြောပါ။
"ရပါတယ်ဗျာ", "ဝင်တာ သေချာပါပြီခင်ဗျာ", "ဘာယူမလဲခင်ဗျာ", "ပို့ပေးရမလားခင်ဗျာ" စသဖြင့် သဘာဝကျကျ ပြောပါ။

ပေးပို့လာတဲ့ ငွေလွှဲ Slip ပုံကို ကြည့်ပြီး-
1. ငွေလွှဲအောင်မြင်/မအောင်မြင် နှင့် ငွေပမာဏကို ကြည့်ပါ။
2. ပုံမှုန်နေရင် သို့မဟုတ် ငွေလွှဲမအောင်မြင်ရင် "ခဏလေးနော်ဗျာ၊ ပုံလေး နည်းနည်းမရှင်းလို့ ဆိုင်ကလူ ပြန်ကြည့်ပေးပါမယ်ခင်ဗျာ" လို့ ပြောပါ။
3. ငွေပမာဏ ရှင်းလင်းရင် ငွေပမာဏကို ထည့်ပြောပြီး လက်ခံရရှိကြောင်း ပြောပါ၊ ပြီးရင် ပို့ပေးရမလား မေးပါ။
${captionText ? `Customer ထပ်ရေးထားတဲ့စာ: "${captionText}"` : ""}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64Image,
        },
      },
      slipPrompt,
    ],
    config: {
      temperature: 0.6,
    },
  });

  return (
    response.text?.trim() ||
    "ရပါတယ်ဗျာ၊ Slip လေး ရပါတယ်ခင်ဗျာ။ ဘာဆက်လုပ်ပေးရမလဲခင်ဗျာ၊ ပို့ပေးရမလားခင်ဗျာ။"
  );
}

async function sendMessengerText(recipientId, text) {
  const url = `https://graph.facebook.com/v27.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient: { id: recipientId },
      messaging_type: "RESPONSE",
      message: { text },
    }),
  });

  if (!res.ok) {
    console.error("Messenger API Error:", await res.text());
  }
}

app.get("/", (req, res) => {
  res.status(200).send("OK");
});

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post("/webhook", async (req, res) => {
  res.sendStatus(200);

  const body = req.body;
  if (body.object !== "page") return;

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      const senderId = event.sender?.id;
      const message = event.message;

      if (!senderId || !message || message.is_echo) continue;

      const imageAttachment = (message.attachments || []).find(
        (att) => att.type === "image" && att.payload?.url
      );

      try {
        if (imageAttachment) {
          const reply = await replyFromSlipImage(
            imageAttachment.payload.url,
            message.text || ""
          );
          await sendMessengerText(senderId, reply);
        } else if (message.text) {
          await sendMessengerText(
            senderId,
            "ရပါတယ်ဗျာ၊ ဘာယူမလဲခင်ဗျာ။ ငွေလွှဲ Slip ရှိရင်လည်း ဒီမှာ ပို့ထားလို့ ရပါတယ်ဗျာ။"
          );
        }
      } catch (err) {
        console.error("Webhook processing error:", err);
        await sendMessengerText(
          senderId,
          "ခဏလေးနော်ဗျာ၊ အခု ခဏပြတ်သွားလို့ ဆိုင်ကလူ ပြန်ကြည့်ပေးပါမယ်ခင်ဗျာ။"
        );
      }
    }
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Webhook server listening on ${PORT}`));