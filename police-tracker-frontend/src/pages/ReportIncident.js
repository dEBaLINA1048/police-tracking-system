import React, { useState } from "react";
import EXIF from "exif-js"; 

function ReportIncident() {
  const [formData, setFormData] = useState({
    type: "",
    description: "",
    latitude: "",
    longitude: "",
    photo: null,
  });

  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState(""); // 📍 Status message

  // ✅ Extract GPS location from uploaded photo (if available)
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    setFormData({ ...formData, photo: file });
    setGpsStatus("⏳ Extracting GPS info from photo...");

    if (!file) return;

    EXIF.getData(file, function () {
      const lat = EXIF.getTag(this, "GPSLatitude");
      const lon = EXIF.getTag(this, "GPSLongitude");
      const latRef = EXIF.getTag(this, "GPSLatitudeRef");
      const lonRef = EXIF.getTag(this, "GPSLongitudeRef");

      if (lat && lon) {
        // Convert GPS coordinates to decimal
        const convertToDecimal = (gpsData, ref) => {
          const [deg, min, sec] = gpsData;
          let decimal = deg + min / 60 + sec / 3600;
          return ref === "S" || ref === "W" ? decimal * -1 : decimal;
        };

        const latitude = convertToDecimal(lat, latRef);
        const longitude = convertToDecimal(lon, lonRef);

        setFormData((prev) => ({ ...prev, latitude, longitude }));
        setGpsStatus("✅ Location extracted from photo metadata!");
      } else {
        setGpsStatus(
          "⚠️ Couldn't detect location from photo. Allow browser location or enter manually."
        );
      }
    });
  };

  // 📍 Detect user's current location via browser GPS
  const getLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setFormData((prev) => ({
          ...prev,
          latitude,
          longitude,
        }));
        alert(`📍 Location detected:\nLatitude: ${latitude}\nLongitude: ${longitude}`);
      },
      (error) => {
        alert("❌ Unable to retrieve location. Please allow location access.");
        console.error(error);
      }
    );
  };

  // 📝 Handle manual input change
  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData({
      ...formData,
      [name]: files ? files[0] : value,
    });
  };

  // 🚀 Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResponse(null);

    const data = new FormData();
    for (const key in formData) data.append(key, formData[key]);

    try {
      const res = await fetch("http://localhost:5000/api/incidents/report", {
        method: "POST",
        body: data,
      });
      const json = await res.json();
      setResponse(json);
    } catch (err) {
      console.error(err);
      setResponse({ error: "Server error. Try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-blue-100 to-blue-50">
      <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-6 border border-blue-200">
        <h2 className="text-2xl font-bold text-center text-blue-700 mb-4">
          🚨 Report an Incident
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Type:</label>
            <input
              type="text"
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="w-full mt-1 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Description:</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full mt-1 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
              required
            ></textarea>
          </div>

          {/* 📸 Photo Upload */}
          <div>
            <label className="block text-sm font-medium">Photo:</label>
            <input
              type="file"
              name="photo"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="w-full mt-1"
            />

            {/* 📍 GPS extraction message */}
            {gpsStatus && (
              <p
                className={`text-sm mt-2 ${
                  gpsStatus.includes("⚠️")
                    ? "text-yellow-600"
                    : gpsStatus.includes("✅")
                    ? "text-green-600"
                    : "text-gray-500"
                }`}
              >
                {gpsStatus}
              </p>
            )}
          </div>

          {/* 📍 Detect My Location button */}
          <button
            type="button"
            onClick={getLocation}
            className="w-full bg-green-500 text-white font-semibold py-2 rounded-lg hover:bg-green-600 transition duration-200 mt-2"
          >
            📍 Detect My Location
          </button>

          {/* 🧭 Latitude and Longitude Fields */}
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
              <label className="block text-sm font-medium">Latitude:</label>
              <input
                type="number"
                name="latitude"
                value={formData.latitude}
                onChange={handleChange}
                className="w-full mt-1 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Longitude:</label>
              <input
                type="number"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                className="w-full mt-1 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white font-semibold py-2 rounded-lg hover:bg-blue-700 transition duration-200 mt-3"
          >
            {loading ? "Submitting..." : "Report Incident"}
          </button>
        </form>

        {response && (
          <div className="mt-5 p-3 bg-gray-50 rounded-lg border">
            <h3 className="text-lg font-semibold text-blue-700">Response:</h3>
            <pre className="text-sm mt-2 bg-white p-2 rounded overflow-x-auto">
              {JSON.stringify(response, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReportIncident;
