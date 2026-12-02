process.env.JWT_SECRET = "test-jwt-secret";
const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const Task = require("../models/Task");

describe("Task Ownership Authorization", () => {
    let userA;
    let userB;
    let tokenA;
    let tokenB;
    let taskA;

    beforeEach(async () => {
        // Create two test users
        const hashedPassword = await bcrypt.hash("Password123", 10);

        userA = await User.create({
            name: "User A",
            email: "usera@test.com",
            password: hashedPassword
        });

        userB = await User.create({
            name: "User B",
            email: "userb@test.com",
            password: hashedPassword
        });

        // Generate JWT tokens using the same payload as loginUser
        tokenA = jwt.sign(
            { id: userA._id, role: userA.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        tokenB = jwt.sign(
            { id: userB._id, role: userB.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        // Create a task owned by User A
        taskA = await Task.create({
            title: "User A Private Task",
            description: "This task belongs to User A",
            user: userA._id
        });
    });

    afterEach(async () => {
        await Task.deleteMany({});
        await User.deleteMany({});
    });

    test("User A should access their own task", async () => {
        const response = await request(app)
            .get(`/api/tasks/${taskA._id}`)
            .set("Authorization", `Bearer ${tokenA}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.task.title).toBe("User A Private Task");
    });

    test("User B should not access User A's task", async () => {
        const response = await request(app)
            .get(`/api/tasks/${taskA._id}`)
            .set("Authorization", `Bearer ${tokenB}`);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Task not found");
    });

    test("User cannot create a task for another user", async () => {
    const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
            title: "Security Test Task",
            description: "Testing task ownership",
            user: userB._id
        });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.task.user.toString()).toBe(
        userA._id.toString()
    );
});
test("User B should not update User A's task", async () => {
    const response = await request(app)
        .patch(`/api/tasks/${taskA._id}`)
        .set("Authorization", `Bearer ${tokenB}`)
        .send({
            title: "Hacked Task Title"
        });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Task not found");

    // Confirm original task title remains unchanged
    const unchangedTask = await Task.findById(taskA._id);

    expect(unchangedTask.title).toBe("User A Private Task");
});
test("User B should not delete User A's task", async () => {
    const response = await request(app)
        .delete(`/api/tasks/${taskA._id}`)
        .set("Authorization", `Bearer ${tokenB}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Task not found");

    // Verify that the task still exists
    const existingTask = await Task.findById(taskA._id);

    expect(existingTask).not.toBeNull();
    expect(existingTask.title).toBe("User A Private Task");
});
test("Should reject an invalid JWT token", async () => {
    const response = await request(app)
        .get(`/api/tasks/${taskA._id}`)
        .set("Authorization", "Bearer invalid.token.value");

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid or expired token");
});
test("Should reject an expired JWT token", async () => {
    const expiredToken = jwt.sign(
        {
            id: userA._id,
            role: userA.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "-1s"
        }
    );

    const response = await request(app)
        .get(`/api/tasks/${taskA._id}`)
        .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid or expired token");
});
test("Should reject task creation without a title", async () => {
    const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
            description: "Task without title"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});
test("Should reject task creation with invalid status", async () => {
    const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
            title: "Invalid Status Task",
            status: "pending"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});
test("Should reject task creation with invalid priority", async () => {
    const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
            title: "Invalid Priority Task",
            priority: "urgent"
        });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});
test("Should reject an invalid task ID", async () => {
    const response = await request(app)
        .get("/api/tasks/invalid-id")
        .set("Authorization", `Bearer ${tokenA}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});
});