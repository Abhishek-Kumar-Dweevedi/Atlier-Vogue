import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const signupSchema = new mongoose.Schema({
    firstName: String,
    lastName: String,
    phoneNumber: String,
    email: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' }
});
const Signup = mongoose.model('Signup', signupSchema);

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || "mongodb+srv://admin:admin123@cluster0.o51f9.mongodb.net/MERN-E-Commerce?retryWrites=true&w=majority&appName=Cluster0");
        const existing = await Signup.findOne({ email: 'admin@atelier.com' });
        if (existing) {
            const hash = await bcrypt.hash('admin123', 10);
            existing.password = hash;
            existing.role = 'admin';
            await existing.save();
            console.log("Admin account updated: admin@atelier.com / admin123");
        } else {
            const hash = await bcrypt.hash('admin123', 10);
            await Signup.create({
                firstName: 'Super',
                lastName: 'Admin',
                phoneNumber: '9999999999',
                email: 'admin@atelier.com',
                password: hash,
                role: 'admin'
            });
            console.log("Admin account created: admin@atelier.com / admin123");
        }
        process.exit(0);
    } catch(err) {
        console.error(err);
        process.exit(1);
    }
}
createAdmin();
