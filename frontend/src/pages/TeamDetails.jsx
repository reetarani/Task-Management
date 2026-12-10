
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getTeamMembers,
  inviteTeamMember
} from "../services/teamService";

const TeamDetails = () => {
  const { id } = useParams();

  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTeamMembers(id);
      setMembers(data.members || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load team members"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [id]);

  const handleInvite = async (e) => {
    e.preventDefault();

    try {
      setInviting(true);
      setError("");
      setMessage("");

      const data = await inviteTeamMember(id, email.trim());

      setMessage(data.message || "Invitation created successfully");
      setEmail("");

      await fetchMembers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to invite member"
      );
    } finally {
      setInviting(false);
    }
  };

  if (loading) {
    return <p className="p-6">Loading team members...</p>;
  }

  return (
    <div className="space-y-6">

      <div>
        <Link
          to="/teams"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Teams
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-gray-800">
          Team Members
        </h1>

        <p className="mt-1 text-gray-500">
          Manage your team and invite collaborators.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-green-700">
          {message}
        </div>
      )}

      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          Invite a Member
        </h2>

        <form onSubmit={handleInvite} className="flex flex-col gap-3 sm:flex-row">

          <input
            type="email"
            placeholder="Enter registered user's email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={inviting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {inviting ? "Inviting..." : "Invite Member"}
          </button>

        </form>

        <p className="mt-2 text-xs text-gray-500">
          Only registered users can currently be invited.
        </p>
      </div>

      <div className="rounded-xl border bg-white p-5 shadow-sm">

        <h2 className="mb-4 text-lg font-semibold">
          Members ({members.length})
        </h2>

        {members.length === 0 ? (
          <p className="text-gray-500">
            No members found.
          </p>
        ) : (
          <div className="divide-y">

            {members.map((member) => (
              <div
                key={member._id}
                className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {member.user?.name || "Unknown User"}
                  </p>

                  <p className="text-sm text-gray-500">
                    {member.user?.email}
                  </p>
                </div>

                <div className="flex items-center gap-2">

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs">
                    {member.role}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
                      member.status === "active"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {member.status}
                  </span>

                </div>
              </div>
            ))}

          </div>
        )}
      </div>

    </div>
  );
};

export default TeamDetails;
