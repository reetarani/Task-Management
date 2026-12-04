
const request = require("supertest");
const app = require("../app");
const bcrypt = require("bcrypt");
const User = require("../models/User");

describe("Authentication API", () => {

    test("Should logout successfully and clear authentication cookie", async () => {
        const response = await request(app)
            .post("/api/auth/logout");

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Logout successful");

        // Verify that the response clears the token cookie
        const cookies = response.headers["set-cookie"];

        expect(cookies).toBeDefined();
        expect(cookies.join(";")).toContain("token=");
        expect(cookies.join(";")).toContain("Expires=");
    });

test("Should return authenticated user using HttpOnly cookie", async () => {
    const hashedPassword = await bcrypt.hash("Password123", 10);

    await User.create({
        name: "Test User",
        email: "me@test.com",
        password: hashedPassword
    });

    // Login first
    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email: "me@test.com",
            password: "Password123"
        });

    expect(loginResponse.statusCode).toBe(200);

    // Extract cookie from login response
    const cookies = loginResponse.headers["set-cookie"];

    // Send cookie to protected /me endpoint
    const response = await request(app)
        .get("/api/auth/me")
        .set("Cookie", cookies);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.id).toBeDefined();
    expect(response.body.user.role).toBe("user");
});


});
