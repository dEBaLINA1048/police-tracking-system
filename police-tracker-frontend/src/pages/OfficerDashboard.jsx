import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const OfficerDashboard = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("off_duty");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [officerId, setOfficerId] = useState(null);
  const [assignedIncident, setAssignedIncident] = useState(null);

  const watchIdRef = useRef(null); // for tracking location watcher

  useEffect(() => {
    const role = localStorage.getItem("role");
    const user = JSON.parse(localStorage.getItem("user"));

    if (!role || role !== "officer") {
      navigate("/login");
      return;
    }

    if (user && user.id) {
      setOfficerId(user.id);
      fetchOfficerStatus(user.id);
      fetchAssignedIncident(user.id);
    }

    // ✅ Live refresh every 10 seconds
    const interval = setInterval(() => {
      if (user && user.id) fetchAssignedIncident(user.id);
    }, 10000);

    return () => clearInterval(interval);
  }, [navigate]);

  // ✅ Fetch officer duty status
  const fetchOfficerStatus = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/officer/${id}`);
      const data = await res.json();
      if (res.ok && data.status) setStatus(data.status);
    } catch (err) {
      console.error("Error fetching officer status:", err);
    }
  };

  // ✅ Fetch currently assigned incident
  const fetchAssignedIncident = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/incidents/assigned/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.id) setAssignedIncident(data);
      else setAssignedIncident(null);
    } catch (err) {
      console.error("Error fetching assigned incident:", err);
    }
  };

  // ✅ Start continuous location update (every second)
  const startTrackingLocation = () => {
    if (!navigator.geolocation) {
      console.error("Geolocation not supported.");
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          await fetch("http://localhost:5000/api/officer/duty", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              officer_id: officerId,
              status: "on_duty",
              latitude,
              longitude,
            }),
          });
        } catch (err) {
          console.error("Error updating location:", err);
        }
      },
      (error) => console.error("Location error:", error),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 5000 }
    );
  };

  // ✅ Stop continuous tracking
  const stopTrackingLocation = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  // ✅ Start or End Duty
  const handleDutyToggle = async () => {
    if (!officerId) {
      setMessage("⚠️ Officer ID not found. Please re-login.");
      return;
    }

    const newStatus = status === "on_duty" ? "off_duty" : "on_duty";
    setLoading(true);
    setMessage("");

    try {
      if (newStatus === "on_duty") {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const { latitude, longitude } = pos.coords;
            const res = await fetch("http://localhost:5000/api/officer/duty", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                officer_id: officerId,
                status: "on_duty",
                latitude,
                longitude,
              }),
            });

            const data = await res.json();
            if (res.ok) {
              setStatus("on_duty");
              setMessage(data.message || "✅ Duty started!");
              startTrackingLocation();
            } else setMessage(data.error || "❌ Failed to start duty");
          },
          () => setMessage("⚠️ Location permission denied.")
        );
      } else {
        stopTrackingLocation();
        const res = await fetch("http://localhost:5000/api/officer/duty", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ officer_id: officerId, status: "off_duty" }),
        });

        const data = await res.json();
        if (res.ok) {
          setStatus("off_duty");
          setAssignedIncident(null);
          setMessage(data.message || "✅ Duty ended!");
        } else setMessage(data.error || "❌ Failed to end duty");
      }
    } catch (err) {
      console.error("Duty toggle error:", err);
      setMessage("⚠️ Server error.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Open Google Maps for assigned incident
  const handleNavigate = () => {
    if (!assignedIncident) return;
    const { latitude, longitude } = assignedIncident;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
      "_blank"
    );
  };

  // ✅ Logout and stop tracking
  const handleLogout = () => {
    stopTrackingLocation();
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <div className="absolute top-4 right-4">
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      <h1 className="text-2xl font-bold mb-4">👮 Officer Dashboard</h1>

      <p className="mb-3">
        Current Status:{" "}
        <span
          className={`font-semibold ${
            status === "on_duty" ? "text-green-600" : "text-red-600"
          }`}
        >
          {status.replace("_", " ")}
        </span>
      </p>

      <button
        onClick={handleDutyToggle}
        disabled={loading}
        className={`px-6 py-2 rounded-lg text-white ${
          status === "on_duty" ? "bg-red-500" : "bg-green-500"
        }`}
      >
        {loading
          ? "Updating..."
          : status === "on_duty"
          ? "End Duty"
          : "Start Duty"}
      </button>

      {message && <p className="mt-4 text-gray-700">{message}</p>}

      {/* ✅ Assigned Incident Section */}
      {assignedIncident && (
        <div className="mt-8 bg-white p-4 shadow-md rounded-lg w-80 text-center">
          <h2 className="font-bold text-lg mb-2">🚨 Assigned Incident</h2>
          <p><strong>Type:</strong> {assignedIncident.type}</p>
          <p><strong>Description:</strong> {assignedIncident.description}</p>
          <p className="text-gray-600 text-sm mt-1">
            Lat: {assignedIncident.latitude}, Lng: {assignedIncident.longitude}
          </p>
          <button
            onClick={handleNavigate}
            className="mt-3 bg-blue-600 text-white px-4 py-2 rounded"
          >
            📍 Navigate to Location
          </button>
        </div>
      )}
    </div>
  );
};

export default OfficerDashboard;
