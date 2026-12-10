
import { useEffect, useState } from "react";
import {
  getPendingInvitations,
  acceptTeamInvitation
} from "../services/teamService";

const PendingInvitations = () => {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getPendingInvitations();
      setInvitations(data.invitations || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load invitations"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleAccept = async (teamId) => {
    try {
      setAcceptingId(teamId);
      setError("");
      setMessage("");

      const data = await acceptTeamInvitation(teamId);

      setMessage(
        data.message || "Invitation accepted successfully!"
      );

      setInvitations((previous) =>
        previous.filter(
          (invitation) => invitation.team?._id !== teamId
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to accept invitation"
      );
    } finally {
      setAcceptingId(null);
    }
  };

  if (loading) {
    return <div className="p-6">Loading invitations...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Pending Team Invitations
        </h1>
        <p className="mt-1 text-gray-500">
          Review and accept invitations to join teams.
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

      {invitations.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center">
          <h2 className="font-semibold text-gray-700">
            No pending invitations
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            You are all caught up!
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {invitations.map((invitation) => (
            <div
              key={invitation._id}
              className="rounded-xl border bg-white p-5 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-gray-800">
                {invitation.team?.name || "Team"}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {invitation.team?.description || "No description"}
              </p>

              <p className="mt-3 text-sm text-gray-600">
                Invited by:{" "}
                {invitation.invitedBy?.name || "Team admin"}
              </p>

              <div className="mt-4 flex items-center justify-between">
                <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs text-yellow-700">
                  Pending
                </span>

                <button
                  onClick={() =>
                    handleAccept(invitation.team?._id)
                  }
                  disabled={
                    !invitation.team?._id ||
                    acceptingId === invitation.team?._id
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {acceptingId === invitation.team?._id
                    ? "Accepting..."
                    : "Accept Invitation"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PendingInvitations;
