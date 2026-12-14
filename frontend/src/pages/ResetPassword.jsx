
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import Button from "../components/common/Button";
import Input from "../components/common/Input";
import Card from "../components/common/Card";
import ErrorMessage from "../components/common/ErrorMessage";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (formData.password.length < 8 ||
        formData.password.length > 72) {
      setError("Password must be between 8 and 72 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post(
        `/auth/reset-password/${encodeURIComponent(token)}`,
        {
          password: formData.password
        }
      );

      setSuccess(response.data.message);

      setFormData({
        password: "",
        confirmPassword: ""
      });

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md">

        <h1 className="text-3xl font-bold text-blue-600 text-center mb-2">
          Reset Password
        </h1>

        <p className="text-gray-500 text-center mb-8">
          Create a new password for your TaskFlow account.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          <Input
            label="New Password"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter new password"
            required
          />

          <Input
            label="Confirm New Password"
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Confirm new password"
            required
          />

          <ErrorMessage message={error} />

          {success && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">
              {success} Redirecting to login...
            </p>
          )}

          <Button
            type="submit"
            disabled={loading || !!success}
            className="w-full"
          >
            {loading ? "Updating..." : "Reset Password"}
          </Button>

        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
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

export default ResetPassword;
