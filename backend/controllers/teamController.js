
const mongoose = require("mongoose");

const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");

// ==================================
// Create Team
// ==================================
const createTeam = async (req, res) => {
  let team;

  try {
    const { name, description } = req.body;

    // Validate team name
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Team name must be between 2 and 100 characters"
      });
    }

    // Validate description
    if (
      description !== undefined &&
      (
        typeof description !== "string" ||
        description.length > 500
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Description cannot exceed 500 characters"
      });
    }

    const userId = req.user.id;

    // Create team
    team = await Team.create({
      name: name.trim(),
      description: description?.trim() || "",
      owner: userId,
      createdBy: userId
    });

    // Automatically register creator as owner
    await TeamMember.create({
      team: team._id,
      user: userId,
      role: "owner",
      status: "active",
      invitedBy: userId,
      joinedAt: new Date()
    });

    return res.status(201).json({
      success: true,
      message: "Team created successfully",
      team
    });

  } catch (error) {
    console.error("Create team error:", error);

    // Remove team if owner membership creation fails
    if (team) {
      await Team.deleteOne({ _id: team._id }).catch(
        (cleanupError) => {
          console.error("Team cleanup error:", cleanupError);
        }
      );
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create team"
    });
  }
};

// ==================================
// Get My Teams
// ==================================
const getMyTeams = async (req, res) => {
  try {
    const memberships = await TeamMember.find({
      user: req.user.id,
      status: "active"
    })
      .populate({
        path: "team",
        match: { isActive: true }
      })
      .sort({ createdAt: -1 });

    const teams = memberships
      .filter((membership) => membership.team)
      .map((membership) => ({
        ...membership.team.toObject(),
        membershipRole: membership.role
      }));

    return res.status(200).json({
      success: true,
      count: teams.length,
      teams
    });

  } catch (error) {
    console.error("Get my teams error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve teams"
    });
  }
};

module.exports = {
  createTeam,
  getMyTeams
};
