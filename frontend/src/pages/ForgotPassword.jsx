
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Button from "../components/common/Button";
import Input from "../components/common/Input";
import Card from "../components/common/Card";
import ErrorMessage from "../components/common/ErrorMessage";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await api.post("/auth/forgot-password", {
        email
      });

      setSuccess(response.data.message);
      setEmail("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md">

        <h1 className="text-3xl font-bold text-blue-600 text-center mb-2">
          Forgot Password?
        </h1>

        <p className="text-gray-500 text-center mb-8">
          Enter your registered email address. We'll send you a password
          reset link if an account exists.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          <Input
            label="Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your registered email"
            required
          />

          <ErrorMessage message={error} />

          {success && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">
              {success}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </Button>

        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          Remember your password?{" "}
          <Link
            to="/login"
            className="text-blue-600 font-semibold hover:text-blue-700"
          >
            Back to Login
          </Link>
        </p>

      </Card>
    </div>
  );
}

export default ForgotPassword;
