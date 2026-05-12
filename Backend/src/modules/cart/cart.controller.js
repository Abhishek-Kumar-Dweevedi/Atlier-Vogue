import { addToCartService, getCartService, removeCartService} from "./cart.services.js";

export const addToCart = async (req, res) => {
    // console.log("Add to cart called with body: ", req.body);
    try {
        const { userId, productId } = req.body;
        const cart = await addToCartService(userId, productId);
        res.status(200).json(cart);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getcart = async (req, res) => {
    console.log("jjjjjjjjjjjjjj");
    
    try {
        const { userId } = req.body;
        console.log("userID", userId);
        const cart = await getCartService(userId);
        res.status(200).json(cart);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const removeCart = async (req, res) => {
    try {
        const { userId, productId } = req.body; 
    
        const cart = await removeCartService(userId, productId);
        console.log("jjjjjjjjjjjjjj");
        res.status(200).json(cart);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }   
};
// export default addToCart;
