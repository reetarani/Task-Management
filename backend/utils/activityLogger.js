const Activity = require("../models/Activity");

const logActivity = async ({
  team = null,
  task,
  actor,
  action,
  details = {},
  scope = team ? "team" : "personal",
}) => {
  try {
    await Activity.create({
      team,
      task,
      actor,
      action,
      details,
      scope,
    });
  } catch (error) {
    console.error("Activity logging failed:", error.message);
  }
};

module.exports = logActivity;