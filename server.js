import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🔥 просто перевірка чи сервер взагалі працює
app.get("/", (req, res) => {
  res.send("SERVER OK");
});

// 🔥 перевірка доступу до файлів
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("RUNNING ON " + PORT);
});