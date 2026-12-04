
const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    try {
        // 1. Read JWT from HttpOnly cookie
        const token = req.cookies?.token;

        // 2. Check whether cookie exists
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, token missing"
            });
        }

        // 3. Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // 4. Attach authenticated user
        req.user = decoded;

        // 5. Continue to the protected route
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

module.exports = { protect };
