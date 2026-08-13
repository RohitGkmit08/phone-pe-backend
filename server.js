require("dotenv").config();

const express = require("express");
const cors = require("cors"); 
const authRoutes = require("./src/routes/authRoutes.js");
const transactionRoutes = require("./src/routes/transactionRoutes.js");
const connectDb = require("./src/config/db.js");

const app = express();
app.use(cors()); 
app.use(express.json());
app.use(express.urlencoded({extended:true}));

app.get("/", (req, res) => {
    res.send("phone-pe backend is running")
})

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);

const port = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDb(); 
        app.listen(port, () => {
            console.log(`server is running on port : ${port}`)
        });
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
};

startServer();