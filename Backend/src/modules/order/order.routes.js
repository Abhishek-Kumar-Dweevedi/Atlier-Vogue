import express from "express";
import { createOrder, createCODOrder, verifyPayment, getUserOrders, getAdminStats, getAllOrders } from "./order.controller.js";

const router = express.Router();

router.post("/payment/create-order", createOrder);
router.post("/cod/create-order", createCODOrder);
router.post("/payment/verify", verifyPayment);
router.get("/orders/:userId", getUserOrders);
router.get("/admin/stats", getAdminStats);
router.get("/orders/admin/all", getAllOrders);

export default router;
