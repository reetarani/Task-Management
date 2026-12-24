
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Task title is required"],
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        status: {
            type: String,
            enum: ["todo", "in-progress", "completed"],
            default: "todo"
        },

        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium"
        },

        dueDate: {
            type: Date,
            default: null
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        isDeleted: {
            type: Boolean,
            default: false
        },

        deletedAt: {
            type: Date,
            default: null
        },
        position: {
        type: Number,
        default: 0
        },
        team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Team",
        default: null
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null
        },
        createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
        },

        assignedTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
        }],
    },
    {
        timestamps: true
    }
);
taskSchema.index({ user: 1, isDeleted: 1 });
taskSchema.index({ team: 1, isDeleted: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ team: 1, position: 1 });
taskSchema.index({ project: 1, isDeleted: 1 });
const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
