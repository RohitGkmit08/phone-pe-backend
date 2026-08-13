const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Transaction = require("../models/transaction.model.js");
const User = require("../models/user.model.js");

const isReplicaSetError = (err) => {
    if (!err) return false;
    const msg = err.message || "";
    const origMsg = (err.originalError && err.originalError.message) || "";
    return msg.includes("Transaction numbers are only allowed") ||
           msg.includes("does not support retryable writes") ||
           err.code === 20 ||
           origMsg.includes("Transaction numbers are only allowed") ||
           origMsg.includes("does not support retryable writes") ||
           (err.originalError && err.originalError.code === 20);
};

const transferMoney = async (req, res) => {
    const { receiverPhone, receiverUpiId, amount, mpin, remarks } = req.body;

    if (!amount || amount <= 0) {
        return res.status(400).json({
            message: "Amount must be a positive number"
        });
    }

    if (!mpin) {
        return res.status(400).json({
            message: "MPIN is required to complete the transaction"
        });
    }

    if (!receiverPhone && !receiverUpiId) {
        return res.status(400).json({
            message: "Please provide receiver's phone number or UPI ID"
        });
    }

    try {
        const sender = await User.findById(req.user._id);
        if (!sender) {
            return res.status(404).json({ message: "Sender profile not found" });
        }

        if (!sender.mpin) {
            return res.status(400).json({
                message: "MPIN is not set. Please set up your MPIN first"
            });
        }

        const isMatch = await bcrypt.compare(mpin, sender.mpin);
        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid MPIN"
            });
        }

        if (sender.balance < amount) {
            return res.status(400).json({
                message: "Insufficient balance"
            });
        }

        let receiverQuery = {};
        if (receiverUpiId) {
            receiverQuery.upiId = receiverUpiId;
        } else {
            receiverQuery.phone = receiverPhone;
        }

        const receiver = await User.findOne(receiverQuery);
        if (!receiver) {
            return res.status(404).json({
                message: "Receiver not found"
            });
        }

        if (sender._id.toString() === receiver._id.toString()) {
            return res.status(400).json({
                message: "Cannot transfer money to yourself"
            });
        }

        let session;
        try {
            session = await mongoose.startSession();
            session.startTransaction();

            const updatedSender = await User.findOneAndUpdate(
                { _id: sender._id, balance: { $gte: amount } },
                { $inc: { balance: -amount } },
                { new: true, session }
            );

            if (!updatedSender) {
                throw new Error("Insufficient balance");
            }

            const updatedReceiver = await User.findByIdAndUpdate(
                receiver._id,
                { $inc: { balance: amount } },
                { new: true, session }
            );

            if (!updatedReceiver) {
                throw new Error("Receiver not found");
            }

            const newTransaction = await Transaction.create([{
                sender: sender._id,
                receiver: receiver._id,
                amount,
                status: "SUCCESS",
                transactionType: "TRANSFER",
                remarks: remarks || `Transferred to ${receiver.name}`
            }], { session });

            await session.commitTransaction();
            session.endSession();

            return res.status(200).json({
                message: "Transaction completed successfully",
                transaction: newTransaction[0],
                newBalance: updatedSender.balance
            });
        } catch (err) {
            if (session) {
                try {
                    await session.abortTransaction();
                } catch (abortErr) {}
                session.endSession();
            }

            if (isReplicaSetError(err)) {
                console.warn("MongoDB replica set not detected, falling back to atomic updates with compensation...");
                
                const updatedSender = await User.findOneAndUpdate(
                    { _id: sender._id, balance: { $gte: amount } },
                    { $inc: { balance: -amount } },
                    { new: true }
                );

                if (!updatedSender) {
                    return res.status(400).json({
                        message: "Insufficient balance"
                    });
                }

                try {
                    const updatedReceiver = await User.findByIdAndUpdate(
                        receiver._id,
                        { $inc: { balance: amount } },
                        { new: true }
                    );

                    if (!updatedReceiver) {
                        await User.findByIdAndUpdate(sender._id, { $inc: { balance: amount } });
                        return res.status(404).json({
                            message: "Receiver not found"
                        });
                    }

                    const newTransaction = await Transaction.create({
                        sender: sender._id,
                        receiver: receiver._id,
                        amount,
                        status: "SUCCESS",
                        transactionType: "TRANSFER",
                        remarks: remarks || `Transferred to ${receiver.name}`
                    });

                    return res.status(200).json({
                        message: "Transaction completed successfully (fallback mode)",
                        transaction: newTransaction,
                        newBalance: updatedSender.balance
                    });
                } catch (fallbackErr) {
                    await User.findByIdAndUpdate(sender._id, { $inc: { balance: amount } });
                    return res.status(500).json({
                        message: "Transaction failed: " + fallbackErr.message
                    });
                }
            } else {
                return res.status(400).json({
                    message: err.message || "Transaction failed"
                });
            }
        }
    } catch (err) {
        return res.status(500).json({
            message: err.message || "Internal server error during transfer"
        });
    }
};

const addMoney = async (req, res) => {
    const { amount, mpin, remarks } = req.body;

    if (!amount || amount <= 0) {
        return res.status(400).json({
            message: "Amount must be a positive number"
        });
    }

    if (!mpin) {
        return res.status(400).json({
            message: "MPIN is required to complete the transaction"
        });
    }

    try {
        const sender = await User.findById(req.user._id);
        if (!sender) {
            return res.status(404).json({ message: "User not found" });
        }

        if (!sender.mpin) {
            return res.status(400).json({
                message: "MPIN is not set. Please set up your MPIN first"
            });
        }

        const isMatch = await bcrypt.compare(mpin, sender.mpin);
        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid MPIN"
            });
        }

        let session;
        try {
            session = await mongoose.startSession();
            session.startTransaction();

            const updatedSender = await User.findByIdAndUpdate(
                sender._id,
                { $inc: { balance: amount } },
                { new: true, session }
            );

            const newTransaction = await Transaction.create([{
                sender: null,
                receiver: sender._id,
                amount,
                status: "SUCCESS",
                transactionType: "DEPOSIT",
                remarks: remarks || "Added money to wallet"
            }], { session });

            await session.commitTransaction();
            session.endSession();

            return res.status(200).json({
                message: "Money added to wallet successfully",
                transaction: newTransaction[0],
                newBalance: updatedSender.balance
            });
        } catch (err) {
            if (session) {
                try {
                    await session.abortTransaction();
                } catch (abortErr) {}
                session.endSession();
            }

            if (isReplicaSetError(err)) {
                console.warn("MongoDB replica set not detected, falling back to direct update for deposit...");
                
                const updatedSender = await User.findByIdAndUpdate(
                    sender._id,
                    { $inc: { balance: amount } },
                    { new: true }
                );

                const newTransaction = await Transaction.create({
                    sender: null,
                    receiver: sender._id,
                    amount,
                    status: "SUCCESS",
                    transactionType: "DEPOSIT",
                    remarks: remarks || "Added money to wallet"
                });

                return res.status(200).json({
                    message: "Money added to wallet successfully (fallback mode)",
                    transaction: newTransaction,
                    newBalance: updatedSender.balance
                });
            } else {
                return res.status(500).json({
                    message: err.message || "Internal server error during deposit"
                });
            }
        }
    } catch (err) {
        return res.status(500).json({
            message: err.message || "Internal server error during deposit"
        });
    }
};

const getTransactionHistory = async (req, res) => {
    try {
        const transactions = await Transaction.find({
            $or: [
                { sender: req.user._id },
                { receiver: req.user._id }
            ]
        })
        .sort({ createdAt: -1 })
        .populate("sender", "name email phone upiId")
        .populate("receiver", "name email phone upiId");

        return res.status(200).json({
            count: transactions.length,
            transactions
        });
    } catch (err) {
        return res.status(500).json({
            message: err.message || "Internal server error retrieving transaction history"
        });
    }
};

module.exports = {
    transferMoney,
    addMoney,
    getTransactionHistory
};
