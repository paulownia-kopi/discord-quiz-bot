const express = require("express");
const fs = require("fs");
const cron = require("node-cron");

const { Client, GatewayIntentBits } = require("discord.js");

const app = express();

app.use(express.json());

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});


// =========================
// 保存ファイル
// =========================

const QUIZ_FILE = "quizzes.json";
const STATE_FILE = "state.json";


// =========================
// データ
// =========================

let quizzes = [];
let currentIndex = 0;

let targetChannel = null;


// =========================
// 保存データ復元
// =========================

if (fs.existsSync(QUIZ_FILE)) {

  quizzes = JSON.parse(
    fs.readFileSync(QUIZ_FILE)
  );

  console.log(`クイズ復元: ${quizzes.length}件`);

}

if (fs.existsSync(STATE_FILE)) {

  const state = JSON.parse(
    fs.readFileSync(STATE_FILE)
  );

  currentIndex = state.currentIndex || 0;

  console.log(`Index復元: ${currentIndex}`);

}


// =========================
// API受信
// =========================

app.post("/quiz", (req, res) => {

  const newQuizzes = req.body.quizzes;

  if (!Array.isArray(newQuizzes)) {

    return res.status(400).send("quizzes must be array");

  }

  if (newQuizzes.length === 0) {

    return res.status(400).send("empty quizzes");

  }

  quizzes = newQuizzes;

  currentIndex = 0;

  // quizzes保存
  fs.writeFileSync(
    QUIZ_FILE,
    JSON.stringify(quizzes, null, 2)
  );

  // state保存
  fs.writeFileSync(
    STATE_FILE,
    JSON.stringify({
      currentIndex
    })
  );

  console.log(`クイズ更新: ${quizzes.length}件`);

  res.send("OK");

});


// =========================
// Discord起動
// =========================

client.once("ready", async () => {

  console.log(`ログイン成功: ${client.user.tag}`);

  try {

    targetChannel = await client.channels.fetch(
      process.env.CHANNEL_ID
    );

    console.log(
      `チャンネル取得成功: ${targetChannel.name}`
    );

  } catch (err) {

    console.error("チャンネル取得失敗");

    console.error(err);

  }

});


// =========================
// 毎時0分投稿
// =========================

cron.schedule("0 * * * *", async () => {

  if (!targetChannel) {

    console.log("チャンネル未取得");

    return;

  }

  if (quizzes.length === 0) {

    console.log("クイズなし");

    return;

  }

  // 念のため
  if (currentIndex >= quizzes.length) {

    currentIndex = 0;

  }

  const quiz = quizzes[currentIndex];

  try {

    await targetChannel.send(quiz);

    console.log(`送信成功: ${quiz}`);

    currentIndex =
      (currentIndex + 1) % quizzes.length;

    // state保存
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify({
        currentIndex
      })
    );

  } catch (err) {

    console.error("送信失敗");

    console.error(err);

  }

});


// =========================
// ログイン
// =========================

client.login(process.env.TOKEN);


// =========================
// Web Server
// =========================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

  console.log(`Server Start: ${PORT}`);

});