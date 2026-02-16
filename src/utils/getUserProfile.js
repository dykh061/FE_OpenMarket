// src/utils/getUserProfile.js

const BE_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

module.exports = async function getUserProfile(req) {
  const token = req.cookies?.access_token;
  if (!token) return null;

  try {
    const res = await fetch(`${BE_BASE_URL}/users/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) return null;

    const result = await res.json();
    return result.data; // user object
  } catch {
    return null;
  }
};
