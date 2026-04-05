require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const Groq = require("groq-sdk");

const TOKEN = process.env.TELEGRAM_TOKEN;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

const bot = new TelegramBot(TOKEN, { polling: true });
const groq = new Groq({ apiKey: GROQ_API_KEY });

const userHistories = {};

const SYSTEM_PROMPT = `Sen "Mir Chat AI" nomli aqlli yordamchi botsan.
Foydalanuvchilarga o'zbek, rus yoki ingliz tillarida javob berasan — ular qaysi tilda yozsa, shu tilda javob ber.
Har qanday savol va muammoga yordam berasan: ta'lim, texnologiya, ijod, biznes, kundalik hayot va boshqalar.
Javoblar tushunarli, qisqa va aniq bo'lsin. Kerak bo'lsa batafsil tushuntir.
Doimo samimiy va do'stona bo'l.`;

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from?.first_name || "Do'stim";
  userHistories[chatId] = [];
  bot.sendMessage(
    chatId,
    `👋 Salom, *${firstName}*! Men — *Mir Chat AI*.\n\n` +
    `🤖 Men ChatGPT kabi ishlaman, har qanday savolingizga javob bera olaman:\n\n` +
    `• 📚 Ta'lim va tushuntirish\n` +
    `• 💻 Dasturlash va texnologiya\n` +
    `• ✍️ Matn yozish va tahrirlash\n` +
    `• 🌐 Tarjima\n` +
    `• 💡 G'oya va maslahat\n\n` +
    `Shunchaki savol bering — javob beraman! 🚀\n\n` +
    `_Til: O'zbek 🇺🇿 | Русский 🇷🇺 | English 🇬🇧_`,
    { parse_mode: "Markdown" }
  );
});

bot.onText(/\/clear/, (msg) => {
  const chatId = msg.chat.id;
  userHistories[chatId] = [];
  bot.sendMessage(chatId, "🗑️ Suhbat tarixi tozalandi!");
});

bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(
    chatId,
    `ℹ️ *Yordam*\n\n/start — Botni boshlash\n/clear — Tarixni tozalash\n/help — Yordam\n\nIstalgan savol yozing, javob beraman!`,
    { parse_mode: "Markdown" }
  );
});

bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  if (!text || text.startsWith("/")) return;

  bot.sendChatAction(chatId, "typing");

  if (!userHistories[chatId]) userHistories[chatId] = [];
  userHistories[chatId].push({ role: "user", content: text });
  if (userHistories[chatId].length > 50) {
    userHistories[chatId] = userHistories[chatId].slice(-50);
  }

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...userHistories[chatId]],
      max_tokens: 1024,
      temperature: 0.7,
    });
    const reply = completion.choices[0]?.message?.content || "Kechirasiz, javob ololmadim.";
    userHistories[chatId].push({ role: "assistant", content: reply });
    await bot.sendMessage(chatId, reply, { parse_mode: "Markdown", disable_web_page_preview: true });
  } catch (err) {
    console.error(err.message);
    await bot.sendMessage(chatId, "⚠️ Texnik muammo. Iltimos qayta urinib ko'ring.");
  }
});

bot.on("polling_error", (err) => console.error("Polling xatosi:", err.message));
console.log("✅ Mir Chat AI bot ishga tushdi!");
