// One-time Telegram setup for robot alerts and OTP replies.
//   1. In Telegram, talk to @BotFather: /newbot, then copy the token.
//   2. Put it in the environment as TELEGRAM_BOT_TOKEN, open your new bot in Telegram and send it any message.
//   3. Run:  node --env-file=.env.local scripts/telegram-setup.mjs
//      It prints your chat id (put it in TELEGRAM_CHAT_ID) and sends a test message once that is set.
// Never prints the token.
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw new Error("Set TELEGRAM_BOT_TOKEN first.");
const api = async (method, body = {}) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(`${method}: ${json.description}`);
  return json.result;
};
const me = await api("getMe");
console.log(`Bot: @${me.username}`);
if (process.env.TELEGRAM_CHAT_ID) {
  await api("sendMessage", { chat_id: process.env.TELEGRAM_CHAT_ID, text: "✅ Haramain robot alerts are connected. When a bank OTP is needed, reply here with the code." });
  console.log("Test message sent to TELEGRAM_CHAT_ID.");
} else {
  const updates = await api("getUpdates", { timeout: 0 });
  const chats = [...new Map(updates.filter((u) => u.message).map((u) => [u.message.chat.id, u.message.chat])).values()];
  if (chats.length === 0) console.log("No messages yet. Send any message to your bot in Telegram, then run this again.");
  for (const c of chats) console.log(`Chat id: ${c.id}  (${c.type}${c.first_name ? `, ${c.first_name}` : ""})  ← use this as TELEGRAM_CHAT_ID`);
}
