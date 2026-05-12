import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    ProductName: String,
     Price: Number, 
     Description: String, 
     Category: String,
     Color: String,
    image: {
        type: String,
        required: true
    }},
      {strict: false});

export default mongoose.model("product", productSchema);