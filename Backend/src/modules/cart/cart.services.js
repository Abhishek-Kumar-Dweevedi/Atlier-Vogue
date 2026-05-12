import Cart from "../../models/cart.models.js";

export const addToCartService = async (userId, productId) => {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
        return await Cart.create({
            userId,
            items: [
                {
                    productId,
                    quantity: 1
                }
            ]
        })
    }

    let index = cart.items.findIndex(ele => (
        ele.productId.toString() === productId
    ))

    if (index > -1) {
        cart.items[index].quantity += 1;
    } else {
        cart.items.push({ productId, quantity: 1 });
    }

    return await cart.save();

}

export const getCartService = async (userId) => {
    // console.log("userId", userId);
    const data = await Cart.findOne({ userId }).populate("items.productId");
    return data;
}

export const removeCartService = async (userId, productId) => {
    // 1. User ka cart find kiya
    const cart = await Cart.findOne({ userId });

    if (cart) {
      
        cart.items = cart.items.filter((product) =>{
            console.log(typeof(product.productId), "MONGOOSE ID");
            console.log(typeof(productId), "PRODUCT ID");
           return (product.productId.toString() !== productId)}
    );

        // 3. Update hone ke baad save karo
        return await cart.save();
    }
};