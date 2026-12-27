const { v2: cloudinary } = require('cloudinary');

const getCloudinaryCredentials = () => {
  if (process.env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(process.env.CLOUDINARY_URL);
      return {
        cloud_name: parsed.hostname,
        api_key: decodeURIComponent(parsed.username),
        api_secret: decodeURIComponent(parsed.password),
        secure: true,
      };
    } catch {
      return null;
    }
  }

  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    return {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    };
  }

  return null;
};

const isCloudinaryConfigured = () => Boolean(getCloudinaryCredentials());

const configureCloudinary = () => {
  const creds = getCloudinaryCredentials();
  if (!creds) {
    throw new Error('Konfigurasi Cloudinary belum tersedia di server/.env');
  }
  cloudinary.config(creds);
  return cloudinary;
};

const uploadBufferToCloudinary = (buffer, folder = 'usahajahit/pesanan') =>
  new Promise((resolve, reject) => {
    const client = configureCloudinary();
    const stream = client.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });

const deleteFromCloudinary = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return null;
  const client = configureCloudinary();
  return client.uploader.destroy(publicId);
};

module.exports = {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
