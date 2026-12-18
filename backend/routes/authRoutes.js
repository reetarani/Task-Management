
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Registration
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// Logout
router.post("/logout", logoutUser);

// Protected profile
router.get("/me", protect, getMe);
// Forgot password
router.post("/forgot-password", forgotPassword);

// Reset password
router.post("/reset-password/:token", resetPassword);
// Update logged-in user profile
router.patch("/me", protect, updateProfile);

// Change logged-in user password
router.patch("/change-password", protect, changePassword);

module.exports = router;
