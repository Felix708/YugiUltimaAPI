const jwt = require("jsonwebtoken");
const { auth_secret } = require("../config/base.config");
const { response } = require("../helpers/response.formatter");

module.exports = {
    verifyToken: async (req, res, next) => {
    try {
        const token = req.header("Authorization");

        if (!token) {
            return res.status(401).json(response(401, "Unauthorized"));
        }

            const dataUser = jwt.verify(token, auth_secret);
            req.user = dataUser;
            next();
        } catch (err) {
            return res.status(401).json(response(401, "Unauthorized"));
        }
    }
};