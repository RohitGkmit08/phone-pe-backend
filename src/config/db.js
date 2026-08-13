const mongoose = require("mongoose");

const connectDb = async() => {
    try{
        await mongoose.connect(process.env.MONGO_URI, { retryWrites: false });
        console.log("mongodb connected successfully")
    }catch(err){
        console.log("error in connecting to mongoDb :", err);
        process.exit(1);
    }
}

module.exports = connectDb;
