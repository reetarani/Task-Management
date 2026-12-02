
const request = require("supertest");
const app = require("../app");

describe("Health Check API", () => {

    test("should return API running message", async () => {

        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);

        expect(response.body.success).toBe(true);

        expect(response.body.message).toBe(
            "Task Management API is running"
        );

    });

    test("should reject requests without authentication token", async () => {

        const response = await request(app)
            .get("/api/tasks");

        expect(response.statusCode).toBe(401);

        expect(response.body.success).toBe(false);

    });


});
