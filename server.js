require("dotenv").config();

const express = require("express");

const app = express();
app.get("/", (req, res) => {
    res.send("phone-pe backend is running")
})

const port = process.env.PORT || 3000;

app.listen(port, () => {
    console.log(`server is running on port : ${port}`)
})