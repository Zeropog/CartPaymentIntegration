import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({

    products: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product"
            },

            quantity: {
                type: Number,
                default: 1
            }
        }
    ],

    totalPrice: {
        type: Number,
        required: true
    },

    paymentStatus: {
        type: String,
        enum: ["Pending", "Paid"],
        default: "Pending"
    },

    orderStatus: {
        type: String,
        enum: ["Processing", "Shipped", "Delivered"],
        default: "Processing"
    }

}, {
    timestamps: true
});

const Order = mongoose.model("Order", orderSchema);

export default Order;