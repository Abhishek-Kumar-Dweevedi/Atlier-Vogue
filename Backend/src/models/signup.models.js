import moongoose from "mongoose";

const signupSchema = new moongoose.Schema({firstName: String, lastName: String, email: String, phone: String, password: String, confirmPass: String, role: { type: String, default: 'user' }}, {strict: false});
const Signup = moongoose.model("Signup", signupSchema);
export default Signup;