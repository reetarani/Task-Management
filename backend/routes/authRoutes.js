
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateProfile,
    updateProfilePicture,
    changePassword,
    forgotPassword,
    resetPassword
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const uploadProfilePicture = require("../middleware/uploadProfilePicture");     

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
// Upload logged-in user's profile picture
router.patch(
    "/profile-picture",
    protect,
    uploadProfilePicture.single("profilePicture"),
    updateProfilePicture
);

// Change logged-in user password
router.patch("/change-password", protect, changePassword);

module.exports = router;
