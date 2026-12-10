
import { useEffect, useState } from "react";
import {
  createTeam,
  getMyTeams
} from "../services/teamService";

import Button from "../components/common/Button";
import Input from "../components/common/Input";
import Card from "../components/common/Card";
import Loader from "../components/common/Loader";
import ErrorMessage from "../components/common/ErrorMessage";
import { Link } from "react-router-dom";

const Teams = () => {
  const [teams, setTeams] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyTeams();
      setTeams(data.teams || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load teams"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreateTeam = async (e) => {
    e.preventDefault();

    try {
      setCreating(true);
      setError("");
      setMessage("");

      const data = await createTeam({
        name,
        description
      });

      setTeams((previous) => [
        data.team,
        ...previous
      ]);

      setName("");
      setDescription("");
      setMessage("Team created successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to create team"
      );
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Team Management
        </h1>

        <p className="mt-1 text-gray-500">
          Create teams and collaborate with your members.
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-green-700">
          {message}
        </p>
      )}

      <Card>
        <h2 className="mb-4 text-lg font-semibold">
          Create New Team
        </h2>

        <form onSubmit={handleCreateTeam} className="space-y-4">

          <Input
            label="Team Name"
            placeholder="Enter team name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div>
            <label className="mb-2 block text-sm font-medium">
              Description
            </label>

            <textarea
              className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
              placeholder="Enter team description"
              rows="3"
              maxLength="500"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={creating}>
            {creating ? "Creating..." : "Create Team"}
          </Button>

        </form>
      </Card>

      <div>
        <h2 className="mb-4 text-lg font-semibold">
          My Teams ({teams.length})
        </h2>

        {teams.length === 0 ? (
          <Card>
            <p className="text-center text-gray-500">
              No teams found. Create your first team!
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

            {teams.map((team) => (
            <Link to={`/teams/${team._id}`} key={team._id}>
            <Card>
                <h3 className="text-lg font-semibold text-gray-800">
                  {team.name}
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  {team.description || "No description"}
                </p>

                <div className="mt-4">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {team.membershipRole || "member"}
                  </span>
                </div>
              </Card>
              </Link>
            ))}

          </div>
        )}
      </div>

    </div>
  );
};

export default Teams;
