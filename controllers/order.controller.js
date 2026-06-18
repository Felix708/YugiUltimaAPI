const { Order, User } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter');
const Validator = require('fastest-validator');
const v = new Validator();

module.exports = {
    createOrder: async (req, res) => {
        try {
            const { status, total, shipping_address } = req.body;
            const schema = {
                status: { type: 'string', optional: true },
                total: { type: 'number',  optional: true },
                shipping_address: { type: 'string', optional: true },
            };
            const data = { status, total: Number(total), shipping_address };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validation Error", validate));
            }
            const order = await Order.create({
                status: data.status,
                total: data.total,
                shipping_address: data.shipping_address,
                user_id: req.user.id
            });
            return res.status(201).json(response(201, "Order created", order));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, "Server Error", err.message));
        }
    }
}