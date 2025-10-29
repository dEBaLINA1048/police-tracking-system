import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [officers, setOfficers] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ✅ Check login + role
  useEffect(() => {
    const role = localStorage.getItem("role");
    if (!role || role !== "admin") {
      navigate("/login");
    } else {
      fetchData();
    }
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const [officerRes, incidentRes] = await Promise.all([
        fetch("http://localhost:5000/api/admin/officers", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("http://localhost:5000/api/admin/incidents", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!officerRes.ok || !incidentRes.ok)
        throw new Error("Failed to fetch admin data");

      const officersData = await officerRes.json();
      const incidentsData = await incidentRes.json();
      setOfficers(officersData);
      setIncidents(incidentsData);
    } catch (err) {
      setError("Failed to load admin data.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === "on_duty" ? "off_duty" : "on_duty";
    try {
      const token = localStorage.getItem("token");
      await fetch(`http://localhost:5000/api/admin/officers/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      fetchData();
    } catch (err) {
      alert("Error updating officer status");
    }
  };

  const assignOfficer = async (incidentId, officerId) => {
    try {
      const token = localStorage.getItem("token");
      await fetch("http://localhost:5000/api/admin/assign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ incidentId, officerId }),
      });
      alert("✅ Officer assigned successfully!");
      fetchData();
    } catch (err) {
      alert("❌ Failed to assign officer.");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">🚓 Admin Dashboard</h1>
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      {loading && <p>Loading data...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {/* Officers Section */}
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-3">👮 Officers</h2>
        <table className="min-w-full bg-white shadow-md rounded-lg">
          <thead className="bg-gray-200 text-gray-700">
            <tr>
              <th className="py-2 px-4">Name</th>
              <th className="py-2 px-4">Email</th>
              <th className="py-2 px-4">Status</th>
              <th className="py-2 px-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {officers.map((officer) => (
              <tr key={officer.id} className="border-b">
                <td className="py-2 px-4">{officer.name}</td>
                <td className="py-2 px-4">{officer.email}</td>
                <td className="py-2 px-4">{officer.status}</td>
                <td className="py-2 px-4">
                  <button
                    onClick={() => toggleStatus(officer.id, officer.status)}
                    className={`px-3 py-1 rounded ${
                      officer.status === "on_duty"
                        ? "bg-red-500 text-white"
                        : "bg-green-500 text-white"
                    }`}
                  >
                    {officer.status === "on_duty"
                      ? "Set Off Duty"
                      : "Set On Duty"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Incidents Section */}
      <section>
        <h2 className="text-xl font-semibold mb-3">📋 Reported Incidents</h2>
        <table className="min-w-full bg-white shadow-md rounded-lg">
          <thead className="bg-gray-200 text-gray-700">
            <tr>
              <th className="py-2 px-4">Type</th>
              <th className="py-2 px-4">Description</th>
              <th className="py-2 px-4">Status</th>
              <th className="py-2 px-4">Assign Officer</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id} className="border-b">
                <td className="py-2 px-4">{incident.type}</td>
                <td className="py-2 px-4">{incident.description}</td>
                <td className="py-2 px-4">{incident.status}</td>
                <td className="py-2 px-4">
                  <select
                    onChange={(e) =>
                      assignOfficer(incident.id, e.target.value)
                    }
                    className="border rounded p-1"
                  >
                    <option value="">Select Officer</option>
                    {officers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
