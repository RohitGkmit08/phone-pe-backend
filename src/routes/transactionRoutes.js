const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/protect.js");
const {
    transferMoney,
    addMoney,
    getTransactionHistory
} = require("../controllers/transactionController.js");

router.post("/transfer", protect, transferMoney);
router.post("/add-money", protect, addMoney);
router.get("/history", protect, getTransactionHistory);

module.exports = router;
