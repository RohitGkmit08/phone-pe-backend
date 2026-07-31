const express = require("express");
const router = express.Router();
const {protect} = require("../middlewares/protect.js");
const {registerUser, loginUser, setupMpin, getUserProfile} = require("../controllers/authController.js");

router.post("/register", registerUser)
router.post("/login", loginUser)
router.post("/set-mpin", protect, setupMpin)
router.post("/profile", protect, getUserProfile)
module.exports = router;