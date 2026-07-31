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

        const sanitizedName = email.toLowerCase();
        const upiId = `${sanitizedName.split("@")[0]}@phonepe`;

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
        res.status(500).json({
            message: "internal server error"
        })
    }
}
module.exports = {registerUser};