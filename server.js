require("dotenv").config();

const express = require("express");
const authRoutes = require("./src/routes/authRoutes.js");
const connectDb = require("./src/config/db.js");

const app = express();
app.use(express.json());
app.use(express.urlencoded({extended:true}));

app.get("/", (req, res) => {
    res.send("phone-pe backend is running")
})

const port = process.env.PORT || 3000;
connectDb()
app.use("/api/auth", authRoutes);

app.listen(port, () => {
    console.log(`server is running on port : ${port}`)
})