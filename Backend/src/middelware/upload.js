import multer from "multer";
import cloudinary from "cloudinary";

const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: {   fileSize: 3 * 1024 * 1024 }
});

export default upload;