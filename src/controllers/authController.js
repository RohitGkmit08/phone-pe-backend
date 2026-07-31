const User = require("../models/user.model.js");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const generateToken = (id) => {
    return jwt.sign({id}, process.env.JWT_SECRET, {expiresIn: '7d'})
}
const registerUser = async(req, res) => {
    try{
        const {name, email, password, phone} = req.body;
        if(!email || !name || !password || !phone){
            return res.status(400).json({
                message: "each field is mandatory"
            })
        }

        let userExists = await User.findOne({$or: [{email}, {phone}]});
        if(userExists){
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const salt = await bcrypt.genSalt(4)
        const hashPassword = await bcrypt.hash(password, salt);

        // Added: Unique upiId generation. If it exists, append an incremental counter.
        const sanitizedName = email.toLowerCase();
        const emailPrefix = sanitizedName.split("@")[0];
        let upiId = `${emailPrefix}@phonepe`;
        let counter = 1;
        
        while (await User.findOne({ upiId })) {
            upiId = `${emailPrefix}${counter}@phonepe`;
            counter++;
        }

        const user = await User.create({
            name, 
            email,
            password: hashPassword,
            phone,
            upiId
        });

        if(user){
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                upiId: user.upiId,
                balance: user.balance,
                hasMpinSet: false,
                token: generateToken(user._id)
            })
        }else{
            res.status(400).json({
                message: "invalid user id"
            })
        }
    }catch(err){
        // Fixed: Return err.message instead of serializing the raw error object
        res.status(500).json({
            message: err.message || "Internal server error",
        })
    }
};

const loginUser = async(req, res) => {
    const {email, password} = req.body;
    if(!email || !password){
        return res.status(400).json({
            message: "please provide email or password"
        })
    }
    try{
        const user = await User.findOne({email});
        if(!user){
            return res.status(401).json({
                message: "user not found, please register"
            })
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch){
            return res.status(401).json({
                message: "invalid email or password"
            })
        }

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            upiId: user.upiId,
            balance: user.balance,
            hasMpinSet: !!user.mpin,
            token: generateToken(user._id)
        })
    }catch(err){
        return res.status(500).json({
            message: err.message || "Internal server error",
        })
    }
}
module.exports = {
    registerUser,
    loginUser,
};