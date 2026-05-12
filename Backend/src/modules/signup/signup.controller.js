import Signup from "../../models/signup.models.js";
import bycrpt from "bcrypt";

export const createSignup = async (req, res) => {
    const { email, firstName, lastName, phone, password, confirmPass } = req.body;
    try {

        const existingUser = await Signup.findOne({ email });
        if (existingUser) {
          return res.status(400).json({ 
            success: false,
            message: "Email already exists" });
        }

        const hashedPassword = await bycrpt.hash(password, 10);
        const signupdata = await Signup.create({ ...req.body, password: hashedPassword, confirmPass: hashedPassword });
        res.status(201).json(signupdata);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }   
};

export const getSignup = async (req, res) => {
    try {
        const signup = await Signup.find({});   
        res.status(200).json(signup);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }   
};

export const loginsignup = async (req, res) => {
    const { email, password } = req.body;
    try {
        const existingUser = await Signup.findOne({ email });
        if (!existingUser) {
          return res.status(400).json({ 
            success: false,
            message: "User not found" });
        }
        const matching =  await bycrpt.compare(password, existingUser.password);
        if(!matching) {
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            })
        }
        res.status(200).json({
            success: true,
            message: "Login successful",
            userId: existingUser._id,
            userName: `${existingUser.firstName || ''} ${existingUser.lastName || ''}`.trim() || 'User',
            userEmail: existingUser.email,
            role: existingUser.role || 'user'
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};  