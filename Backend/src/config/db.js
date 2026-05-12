import mongoose from 'mongoose';

console.log("MONGODB URI: ", process.env.MONGODB_URI);

const connectDB = async()=>{
    try{
   await mongoose.connect(process.env.MONGODB_URI)
   console.log("Connected to MongoDB ✅");
    }catch(err){
        console.error("Error connecting to MongoDB:", err);
    }
}
export default connectDB;