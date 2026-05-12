import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../../models/order.model.js";
import Cart from "../../models/cart.models.js";

// Initialize Razorpay instance. Will fail if env vars are missing, which is expected.
// We use a try-catch so it doesn't crash the server on boot if keys are missing.
let razorpay;
try {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
} catch (error) {
  console.log("Razorpay initialization warning: please provide keys.");
}

export const createOrder = async (req, res) => {
    try {
        const { userId, totalAmount, products } = req.body;
        
        if (!razorpay) {
            return res.status(500).json({ success: false, message: "Razorpay keys not configured." });
        }

        // Create order on Razorpay. Amount must be in smallest currency unit (paise for INR).
        const options = {
            amount: totalAmount * 100,
            currency: "INR",
            receipt: `receipt_${Date.now()}`
        };

        const razorpayOrder = await razorpay.orders.create(options);

        // Save order as pending in our DB
        const newOrder = await Order.create({
            userId,
            products,
            totalAmount,
            paymentStatus: "pending",
            razorpayOrderId: razorpayOrder.id
        });

        res.status(200).json({
            success: true,
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            dbOrderId: newOrder._id,
            keyId: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error("Create order error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const createCODOrder = async (req, res) => {
    try {
        const { userId, totalAmount, products } = req.body;
        
        // Save order as pending in our DB
        const newOrder = await Order.create({
            userId,
            products,
            totalAmount,
            paymentMethod: "cod",
            paymentStatus: "pending"
        });

        // Empty the user's cart
        if (userId) {
            await Cart.deleteMany({ userId });
        }

        res.status(200).json({
            success: true,
            dbOrderId: newOrder._id,
            message: "Order placed successfully via Cash on Delivery."
        });

    } catch (error) {
        console.error("Create COD order error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        const isAuthentic = expectedSignature === razorpay_signature;

        if (isAuthentic) {
            // Update order status to completed
            await Order.findOneAndUpdate(
                { razorpayOrderId: razorpay_order_id },
                { 
                    paymentStatus: 'completed',
                    razorpayPaymentId: razorpay_payment_id,
                    razorpaySignature: razorpay_signature
                }
            );

            // Empty the user's cart
            if (userId) {
                await Cart.deleteMany({ userId });
            }

            res.status(200).json({
                success: true,
                message: "Payment verified successfully"
            });
        } else {
            res.status(400).json({
                success: false,
                message: "Invalid signature"
            });
        }
    } catch (error) {
        console.error("Verify payment error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getUserOrders = async (req, res) => {
    try {
        const { userId } = req.params;
        const orders = await Order.find({ userId }).populate('products.productId').sort({ createdAt: -1 });
        res.status(200).json({ success: true, orders });
    } catch (error) {
        console.error("Get orders error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getAdminStats = async (req, res) => {
    try {
        const orderSum = await Order.aggregate([
            { $match: { paymentStatus: 'completed' } },
            { $group: { _id: null, revenue: { $sum: '$totalAmount' } } }
        ]);
        const revenue = orderSum[0]?.revenue || 0;

        const Signup = (await import("../../models/signup.models.js")).default;
        const visitors = await Signup.countDocuments();
        const sellers = await Signup.countDocuments({ role: 'seller' });

        res.status(200).json({ revenue, visitors, sellers });
    } catch(err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

export const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 }).limit(50);
        const mappedOrders = orders.map(o => ({
            _id: o._id,
            userId: o.userId,
            total: o.totalAmount,
            status: o.paymentStatus,
            createdAt: o.createdAt
        }));

        res.status(200).json({ success: true, orders: mappedOrders });
    } catch(err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
