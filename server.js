import express from "express";

const app = express();
app.use(express.json());
app.use(express.static("."));

app.post("/api", (req, res) => {
  const input = req.body.input;

  res.send(`
Health Analysis:
- Your meal needs balance

Issues:
- Too much processed food

Better Alternatives:
- Add fruits and vegetables

Next Meal:
- Light meal with protein

Tip:
- Drink more water
`);
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("Server running on", PORT);
});