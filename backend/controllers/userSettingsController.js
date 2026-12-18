
const mongoose = require("mongoose");
const UserSettings = require("../models/UserSettings");

// ==================================
// Get settings for logged-in user
// ==================================
const getUserSettings = async (req, res) => {
  try {
    const userId = req.user.id;

    let settings = await UserSettings.findOne({
      user: userId
    });

    // Create default settings for first-time users
    if (!settings) {
      settings = await UserSettings.create({
        user: userId
      });
    }

    return res.status(200).json({
      success: true,
      settings: {
        notifications: settings.notifications,
        appearance: settings.appearance
      }
    });

  } catch (error) {
    console.error("Get user settings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch user settings"
    });
  }
};


// ==================================
// Update settings for logged-in user
// ==================================
const updateUserSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { notifications, appearance } = req.body;

    const allowedNotificationKeys = [
      "inApp",
      "email",
      "taskAssignments",
      "taskUpdates",
      "teamInvitations"
    ];

    const allowedAppearanceKeys = ["theme"];

    const updates = {};

    // Validate notification preferences
    if (notifications !== undefined) {
      if (
        !notifications ||
        typeof notifications !== "object" ||
        Array.isArray(notifications)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid notification settings"
        });
      }

      for (const [key, value] of Object.entries(notifications)) {
        if (!allowedNotificationKeys.includes(key)) {
          return res.status(400).json({
            success: false,
            message: `Unsupported notification setting: ${key}`
          });
        }

        if (typeof value !== "boolean") {
          return res.status(400).json({
            success: false,
            message: `${key} must be true or false`
          });
        }

        updates[`notifications.${key}`] = value;
      }
    }

    // Validate appearance preferences
    if (appearance !== undefined) {
      if (
        !appearance ||
        typeof appearance !== "object" ||
        Array.isArray(appearance)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid appearance settings"
        });
      }

      for (const [key, value] of Object.entries(appearance)) {
        if (!allowedAppearanceKeys.includes(key)) {
          return res.status(400).json({
            success: false,
            message: `Unsupported appearance setting: ${key}`
          });
        }

        if (
          key === "theme" &&
          !["system", "light", "dark"].includes(value)
        ) {
          return res.status(400).json({
            success: false,
            message: "Theme must be system, light or dark"
          });
        }

        updates[`appearance.${key}`] = value;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one setting to update"
      });
    }

    // Update existing settings or create defaults first
    let settings = await UserSettings.findOne({
      user: userId
    });

    if (!settings) {
      settings = new UserSettings({
        user: userId
      });
    }

    for (const [key, value] of Object.entries(updates)) {
      const [section, field] = key.split(".");
      settings[section][field] = value;
    }

    await settings.save();

    return res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      settings: {
        notifications: settings.notifications,
        appearance: settings.appearance
      }
    });

  } catch (error) {
    console.error("Update user settings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update user settings"
    });
  }
};


module.exports = {
  getUserSettings,
  updateUserSettings
};
