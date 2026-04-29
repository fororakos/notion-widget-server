require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// ---------------- ROOT ----------------
app.get('/', (req, res) => {
  res.send('🚀 Server is working!');
});

// ---------------- SAVE TO NOTION ----------------
app.post("/watched", async (req, res) => {
  const { tmdbId, watched, title, poster } = req.body;

  console.log("RECEIVED:", req.body);

  try {
    const response = await axios.post(
      "https://api.notion.com/v1/pages",
      {
        parent: {
          database_id: process.env.NOTION_DATABASE_ID
        },
        properties: {
          Name: {
            title: [
              {
                text: {
                  content: title || "Untitled"
                }
              }
            ]
          },

          WATCHED: {
            checkbox: !!watched
          },

          // 🔥 POSTER як FILE (Notion format)
          POSTER: poster
            ? {
                files: [
                  {
                    name: "poster.jpg",
                    type: "external",
                    external: {
                      url: poster
                    }
                  }
                ]
              }
            : undefined,

          ID: {
            number: Number(tmdbId) || 0
          }
        }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
          "Notion-Version": "2022-06-28",
          "Content-Type": "application/json"
        }
      }
    );

    console.log("SAVED TO NOTION ✔");

    res.json({ success: true });

  } catch (err) {
    console.error("❌ NOTION ERROR:");
    console.error(err.response?.data || err.message);

    res.status(500).json({
      error: "Notion failed",
      details: err.response?.data || err.message
    });
  }
});

// ---------------- PROGRESS ----------------
app.get("/progress", async (req, res) => {
  try {
    const tmdbRes = await axios.get(
      `https://api.themoviedb.org/3/account/${process.env.ACCOUNT_ID}/favorite/movies`,
      {
        params: {
          api_key: process.env.API_KEY,
          session_id: process.env.SESSION_ID
        }
      }
    );

    const total = tmdbRes.data.results.length;

    const notionRes = await axios.post(
      `https://api.notion.com/v1/databases/${process.env.NOTION_DATABASE_ID}/query`,
      {},
      {
        headers: {
          Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
          "Notion-Version": "2022-06-28"
        }
      }
    );

    const watched = notionRes.data.results.filter(
      item => item.properties.WATCHED?.checkbox === true
    ).length;

    const percent = total === 0 ? 0 : Math.round((watched / total) * 100);

    console.log("PROGRESS:", { total, watched, percent });

    res.json({
      total,
      watched,
      percent
    });

  } catch (err) {
    console.error("❌ PROGRESS ERROR:");
    console.error(err.response?.data || err.message);

    res.status(500).json({ error: "Progress failed" });
  }
});

// ---------------- START ----------------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});