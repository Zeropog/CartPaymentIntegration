import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import Product from "./models/product.model.js";
import Cart from "./models/cart.model.js";
import Order from "./models/order.model.js";
import razorpay from "./config/razorpay.js";
import crypto from "crypto";
import { channel, QUEUE_NAME,connectRabbitMQ } from "./config/rabbitmq.js";

dotenv.config();

connectDB();
connectRabbitMQ();

const app = express();
app.set("view engine", "ejs");
app.use(express.json());

app.post("/products", async (req, res) => {
    try {

        const product = await Product.create(req.body);

        res.status(201).json(product);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }
});

app.get("/products", async (req, res) => {

    try {

        const products = await Product.find();

        res.status(200).json(products);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.get("/shop", async (req, res) => {

    try {

        const products = await Product.find();

        res.render("product", {
            products
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.post("/cart/:productId", async (req, res) => {

    try {

        const { productId } = req.params;

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        let cart = await Cart.findOne();

        if (!cart) {

            cart = await Cart.create({
                products: [],
                totalPrice: 0
            });

        }

        const existingProduct = cart.products.find(
            item => item.productId.toString() === productId
        );

        if (existingProduct) {

            existingProduct.quantity += 1;

        } else {

            cart.products.push({
                productId: product._id,
                quantity: 1
            });

        }

        cart.totalPrice += product.price;

        await cart.save();

        res.status(200).json(cart);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.get("/cart", async (req, res) => {

    try {

        const cart = await Cart.findOne()
            .populate("products.productId");

        res.status(200).json(cart);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.get("/cart-page", async (req, res) => {

    try {

        const cart = await Cart.findOne()
            .populate("products.productId");

        res.render("cart", {
            cart
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


app.put("/cart/increase/:productId", async (req, res) => {

    try {

        const { productId } = req.params;

        const cart = await Cart.findOne()
            .populate("products.productId");

        const item = cart.products.find(
            item => item.productId._id.toString() === productId
        );

        if (!item) {

            return res.status(404).json({
                message: "Product not found in cart"
            });

        }

        item.quantity += 1;

        cart.totalPrice += item.productId.price;

        await cart.save();

        res.status(200).json(cart);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


app.put("/cart/decrease/:productId", async (req, res) => {

    try {

        const { productId } = req.params;

        const cart = await Cart.findOne()
            .populate("products.productId");

        const item = cart.products.find(
            item => item.productId._id.toString() === productId
        );

        if (!item) {

            return res.status(404).json({
                message: "Product not found"
            });

        }

        item.quantity -= 1;

        cart.totalPrice -= item.productId.price;

        if (item.quantity <= 0) {

            cart.products = cart.products.filter(
                item => item.productId._id.toString() !== productId
            );

        }

        await cart.save();

        res.status(200).json(cart);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.delete("/cart/:productId", async (req, res) => {

    try {

        const { productId } = req.params;

        const cart = await Cart.findOne()
            .populate("products.productId");

        const item = cart.products.find(
            item => item.productId._id.toString() === productId
        );

        if (!item) {

            return res.status(404).json({
                message: "Product not found"
            });

        }

        cart.totalPrice -= item.productId.price * item.quantity;

        cart.products = cart.products.filter(
            item => item.productId._id.toString() !== productId
        );

        await cart.save();

        res.status(200).json(cart);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.get("/checkout", async (req, res) => {

    try {

        const cart = await Cart.findOne()
            .populate("products.productId");

        res.render("checkout", {
            cart
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.post("/create-order", async (req, res) => {

    try {

        const cart = await Cart.findOne();

        if (!cart || cart.products.length === 0) {

            return res.status(400).json({
                message: "Cart is empty"
            });

        }

        const order = await Order.create({

            products: cart.products,

            totalPrice: cart.totalPrice

        });

        cart.products = [];

        cart.totalPrice = 0;

        await cart.save();

        res.redirect("/orders");

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.get("/orders", async (req, res) => {

    try {

        const orders = await Order.find()
            .populate("products.productId");

        res.render("orders", {
            orders
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.post("/payment/:orderId", async (req, res) => {

    try {

        const { orderId } = req.params;

        const order = await Order.findById(orderId);

        if (!order) {

            return res.status(404).json({
                message: "Order not found"
            });

        }

        const options = {

            amount: order.totalPrice * 100,

            currency: "INR",

            receipt: order._id.toString()

        };

        const razorpayOrder = await razorpay.orders.create(options);

        res.render("payment", {
            order,
            razorpayOrder,
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

app.post("/verify-payment", async (req, res) => {

    try {

        const {

            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature

        } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        const isAuthentic =
            expectedSignature === razorpay_signature;

        if (true) {

            const order = await Order.findOne({
                _id: req.body.orderId
            });

            if (order) {

                order.paymentStatus = "Paid";

                await order.save();

                const message = {

                    orderId: order._id,

                    totalPrice: order.totalPrice,

                    paymentStatus: order.paymentStatus

                };

                channel.sendToQueue(
                    QUEUE_NAME,
                    Buffer.from(JSON.stringify(message))
                );

                console.log(
                    "Order event sent to RabbitMQ"
                );

            }

            return res.status(200).json({
                message: "Payment Successful"
            });

        } else {

            return res.status(400).json({
                message: "Payment Failed"
            });

        }

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


app.get("/", (req, res) => {
    res.send("Server Running");
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});