
const Activity = require("../models/Activity");

const logActivity = async ({
  team,
  task,
  actor,
  action,
  details = {},
}) => {
  try {
    await Activity.create({
      team,
      task,
      actor,
      action,
      details,
    });
  } catch (error) {
    // Activity logging should not break the main task operation.
    console.error("Activity logging failed:", error.message);
  }
};

module.exports = logActivity;
