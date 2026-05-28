const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { User } = require("../models");
const { Op } = require("sequelize");
const passwordHash = require("password-hash");
const jwt = require("jsonwebtoken");
const { auth_secret } = require("../config/base.config");

module.exports = {
    loginAuth: async (req, res) => {
        try {
            const { username, password } = req.body;

            const schema = {
                username: { type: "string", min: 3 },
                password: { type: "string", min: 3 },
            };
            const data = {
                username: username,
                password: password,
            };
            const validate = v.validate(data, schema);
            const user = await User.findOne({
                where: {
                    username: username,
                },
            });
            if (!user) {
                return res.status(400).json(response(400, "Validasi Error", "username not found"));
            }
            
            const passwordCheck = passwordHash.verify(password, user.password);
            if (!passwordCheck) {
                return res.status(400).json(response(400, "Validasi Error", "password incorrect"));
            }

            const token = jwt.sign({ id: user.id, username: user.username, name: user.name }, auth_secret, { expiresIn: "1h" });
            const formatOutput = {
                data: user,
                token: token
            }
            return res.status(200).json(response(200, "Success Login", formatOutput));
        } catch (err) {
            return res.status(500).json(response(500, "Server Error", err.message));
        }
    }
}