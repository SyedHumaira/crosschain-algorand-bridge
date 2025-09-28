// backend/index.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const app = express();
app.use(cors()); app.use(bodyParser.json());

app.post("/bridge/notify", (req, res) => {
  const { txId, destChain, destAddress } = req.body;
  // save to DB or push to relayer queue
  console.log("bridge notify", txId, destChain, destAddress);
  res.json({ ok: true });
});

app.listen(4000, () => console.log("Backend listening 4000"));
