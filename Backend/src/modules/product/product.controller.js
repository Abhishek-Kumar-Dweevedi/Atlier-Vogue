import Product from "../../models/product.model.js";
import upload from "../../middelware/upload.js";
import cloudinary from "../../config/cloudinary.js";
import { createProductService } from "./product.services.js";

export const streamUpload = (req) =>{
    return new Promise((resolve, reject) => {
     
        const stream = cloudinary.uploader.upload_stream((error, result) => {
            if(result){
                resolve(result);
            }else{
                reject(error);
            }
         }
         );
         stream.end(req.file.buffer);
     }
)};
export const createProduct = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }   
        const result = await streamUpload(req);
        console.log(req.body);
        const productinfo = await createProductService({
            ...req.body,
            image: result.secure_url
        });
        
        if(result){
            res.status(201).json({ 
                success: true,
                data: productinfo 
            });
        }
    } catch (error) {
        console.error("Error creating product:", error);
        res.status(500).json({ success: false, message: error.message || "Internal server error during upload" });
    }
};

export const getProducts = async (req, res) => {
    try {
        const products = await Product.find({});
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const deleteProduct = async (req, res) => {
    console.log("Delete product called with id: ", req.params.id);
    try{

        let {id} = req.params;

        const removeProduct = await Product.findByIdAndDelete(id);
        console.log("Removed product: ", removeProduct);
        res.status(200).json({
            success: true,
            removeProduct
        });

    }catch(error){
        res.status(500).json({
            success: false,
             message: error.message });
    }
}
export const quntityUpdate = async (req, res) => {
    console.log("Update quantity called with body: ", req.body);
    try {
        const { userId, productId, quantity } = req.body;
        // Import Cart model locally or at the top of file
        const Cart = (await import("../../models/cart.models.js")).default;
        
        const cart = await Cart.findOne({ userId });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);
        if (itemIndex > -1) {
            cart.items[itemIndex].quantity = quantity;
            if (cart.items[itemIndex].quantity <= 0) {
                cart.items.splice(itemIndex, 1);
            }
            await cart.save();
            return res.status(200).json(cart);
        } else {
            return res.status(404).json({ message: "Product not found in cart" });
        }
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }   
}