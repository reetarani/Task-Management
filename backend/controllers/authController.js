
const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendEmail } = require("../utils/emailService");
const cloudinary = require("../config/cloudinary");
// ==============================
// Register User
// ==============================
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // 1. Validate input types and required fields
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required and must be valid strings"
            });
        }

        // 2. Normalize input
        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        // 3. Validate name and email
        if (
            cleanName.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid name and email"
            });
        }

        // 4. Validate password
        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 72 characters"
            });
        }

        // 5. Check existing user
        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // 6. Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 7. Create user
        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword
        });
        
        // Send welcome email
        try {
            await sendEmail({
                to: user.email,
                subject: "Welcome to TaskFlow!",
                text: `Hi ${user.name},

        Welcome to TaskFlow!

        Your account has been successfully created.

        You can now log in and start managing your tasks.

        Thank you,
        TaskFlow Team`,
                html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#293340;">
                    <h2>Welcome to TaskFlow, ${user.name}!</h2>
                    <p>Your account has been successfully created.</p>
                    <p>You can now log in and start managing your tasks.</p>
                    <p>Thank you,<br><strong>TaskFlow Team</strong></p>
                </div>
                `
            });
        } catch (emailError) {
            console.error("Welcome email failed:", emailError.message);
        }
        // 8. Return success response
        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {

        // Handle duplicate email error
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ==============================
// Login User
// ==============================
const loginUser = async (req, res) => {
    try {
        const { email, password, rememberMe } = req.body;

        // 1. Validate input
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // 2. Find user by email
        // Include password because schema uses select: false
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 3. Check password using bcrypt
        const isPasswordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 4. Verify JWT secret configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured");

            return res.status(500).json({
                success: false,
                message: "Server configuration error"
            });
        }

        // 5. Generate JWT token
        const tokenExpiry = rememberMe === true ? "30d" : "1d";
        const token = jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: tokenExpiry
        }
        );

       // 6. Store JWT in an HttpOnly cookie
        const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
        };

        if (rememberMe === true) {
        cookieOptions.maxAge = 30 * 24 * 60 * 60 * 1000;
        }

        res.cookie("token", token, cookieOptions);

        // 7. Return login response without exposing JWT
        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture || "",
                bio: user.bio || ""
            }
        });

    } catch (error) {

        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ==============================
// Logout User
// ==============================
const logoutUser = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.status(200).json({
        success: true,
        message: "Logout successful"
    });
};
// ==============================
// Get Logged-in User
// ==============================
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("name email role profilePicture bio");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture || "",
                bio: user.bio || ""
            }
        });

    } catch (error) {
        console.error("Get current user error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ==============================
// Update Logged-in User Profile
// ==============================

const updateProfile = async (req, res) => {
    try {
        const { name, email, bio } = req.body;

        // Validate required fields
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            !name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name and email are required"
            });
        }

        // Validate bio when supplied
        if (bio !== undefined && typeof bio !== "string") {
            return res.status(400).json({
                success: false,
                message: "Bio must be valid text"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanBio = typeof bio === "string" ? bio.trim() : undefined;

        if (cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name cannot exceed 100 characters"
            });
        }

        if (cleanBio !== undefined && cleanBio.length > 500) {
            return res.status(400).json({
                success: false,
                message: "Bio cannot exceed 500 characters"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address"
            });
        }

        // Check duplicate email
        const existingUser = await User.findOne({
            email: cleanEmail,
            _id: { $ne: req.user.id }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email address is already in use"
            });
        }

        // Update profile fields
        const updateFields = {
            name: cleanName,
            email: cleanEmail
        };

        // Preserve existing bio if an older client doesn't send it
        if (cleanBio !== undefined) {
            updateFields.bio = cleanBio;
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                $set: updateFields
            },
            {
                new: true,
                runValidators: true
            }
        ).select("name email role profilePicture bio");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture || "",
                bio: user.bio || ""
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email address is already in use"
            });
        }

        console.error("Profile update error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};

// ==============================
// Upload Profile Picture
// ==============================
const updateProfilePicture = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile picture"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const uploadResult = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: "taskflow/profile-pictures",
                    resource_type: "image",
                    transformation: [
                        {
                            width: 500,
                            height: 500,
                            crop: "fill",
                            gravity: "face"
                        }
                    ]
                },
                (error, result) => {
                    if (error) {
                        return reject(error);
                    }

                    resolve(result);
                }
            );

            uploadStream.end(req.file.buffer);
        });

        user.profilePicture = uploadResult.secure_url;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile picture updated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture,
                bio: user.bio || ""
            }
        });

    } catch (error) {
        console.error("Profile picture upload error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to upload profile picture. Please try again."
        });
    }
};

// ==============================
// Change Logged-in User Password
// ==============================
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            !currentPassword ||
            !newPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required"
            });
        }

        if (newPassword.length < 8 || newPassword.length > 72) {
            return res.status(400).json({
                success: false,
                message: "New password must be between 8 and 72 characters"
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from current password"
            });
        }

        const user = await User.findById(req.user.id).select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const isPasswordMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Change password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to change password"
        });
    }
};

// ==============================
// Forgot Password
// ==============================
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email address"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        });

        // Same response whether the email exists or not
        const genericResponse = {
            success: true,
            message: "If an account exists with this email, a password reset link will be sent."
        };

        if (!user) {
            return res.status(200).json(genericResponse);
        }

        // Generate secure random token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store only the hashed token
        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordToken = hashedToken;

        // Token expires in 15 minutes
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        const resetUrl =
            `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        try {
            await sendEmail({
                to: user.email,
                subject: "TaskFlow Password Reset",
                text: `Hi ${user.name},

We received a request to reset your TaskFlow password.

Use this link to reset your password:
${resetUrl}

This link expires in 15 minutes.

If you did not request this, please ignore this email.

TaskFlow Team`,
                html: `
                  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#293340;">
                    <h2>Password Reset Request</h2>
                    <p>Hi ${user.name},</p>
                    <p>We received a request to reset your TaskFlow password.</p>
                    <p>
                      <a href="${resetUrl}"
                         style="display:inline-block;background:#293340;color:white;padding:12px 22px;text-decoration:none;border-radius:6px;">
                         Reset Password
                      </a>
                    </p>
                    <p>This link expires in 15 minutes.</p>
                    <p>If you did not request this, please ignore this email.</p>
                    <p>TaskFlow Team</p>
                  </div>
                `
            });
        } catch (emailError) {
            console.error("Password reset email failed:", emailError.message);
        }

        return res.status(200).json(genericResponse);

    } catch (error) {
        console.error("Forgot password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to process your request"
        });
    }
};
// ==============================
// Reset Password
// ==============================
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (
            typeof token !== "string" ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Token and new password are required"
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 72 characters"
            });
        }

        // Hash the token received from the reset link
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find user with matching, unexpired reset token
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        }).select("+resetPasswordToken +resetPasswordExpires");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Password reset link is invalid or expired"
            });
        }

        // Hash the new password
        user.password = await bcrypt.hash(password, 10);

        // Invalidate reset token
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password has been reset successfully. Please log in."
        });

    } catch (error) {
        console.error("Reset password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to reset password"
        });
    }
};
// ==============================
// Export Controllers
// ==============================
module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateProfile,
    updateProfilePicture,
    changePassword,
    forgotPassword,
    resetPassword
};
