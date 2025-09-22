// src/utils/cloudinary.js
export const uploadToCloudinary = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", "pipmatryx");
  formData.append("folder", "trades"); // <- uploads go here

  try {
    const response = await fetch(
      "https://api.cloudinary.com/v1_1/dgq3g8yd2/image/upload",
      { method: "POST", body: formData }
    );
    const data = await response.json();
    return data.secure_url;
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    return "";
  }
};

