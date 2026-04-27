import express from "express";

const app = express();

// basic route (required)
app.get("/", (req, res) => {
  res.send("AI Nutrition Coach Running ✅");
});

// IMPORTANT: correct port setup
const PORT = process.env.PORT || 3000;

// IMPORTANT: listen on 0.0.0.0
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});