// utils/distance.js

/**
 * Calculate distance between two points using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} distance in kilometers
 */
function getDistance(lat1, lon1, lat2, lon2) {
    const toRad = (value) => (value * Math.PI) / 180;

    const R = 6371; // Radius of the Earth in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const distance = R * c;
    return distance; // distance in km
}

/**
 * Find the nearest officer from a list of officers
 * @param {Array} officers - Array of officers with {id, name, lat, lon}
 * @param {Object} incidentLocation - {lat, lon} of incident
 * @returns {Object} nearest officer
 */
function findNearestOfficer(officers, incidentLocation) {
    if (!officers || officers.length === 0) return null;

    let nearest = officers[0];
    let minDistance = getDistance(
        incidentLocation.lat,
        incidentLocation.lon,
        nearest.lat,
        nearest.lon
    );

    for (let i = 1; i < officers.length; i++) {
        const officer = officers[i];
        const distance = getDistance(
            incidentLocation.lat,
            incidentLocation.lon,
            officer.lat,
            officer.lon
        );
        if (distance < minDistance) {
            nearest = officer;
            minDistance = distance;
        }
    }

    return nearest;
}

module.exports = { getDistance, findNearestOfficer };
