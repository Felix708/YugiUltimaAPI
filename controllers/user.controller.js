const { User } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter')
const Validator = require('fastest-validator');
const passwordHash = require('password-hash');
const v = new Validator();
const path = require('path')
const fs = require('fs');

module.exports = {
    register: async (req, res) => {
        try {
            console.log('RAW BODY:', req.body);

            const { name, username, password } = req.body;
            const schema = {
                name: { type: 'string', min: 3 },
                username: { type: 'string', min: 3 },
                password: { type: 'string', min: 6 },
            };
            const data = { name, username, password};
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, 'Validation Error', validate));
            }
            const hashedPassword = passwordHash.generate(password);
            const user = await User.create({
                name,
                username,
                password: hashedPassword,
                role: 'user'
            });
            return res.status(201).json(response(201, 'User created', user));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },
    updateUser: async (req, res) => {
        try {
            const { id } = req.params;
            const { username, password } = req.body;
            const schema = {
                username: { type: 'string', min: 3 },
                password: { type: 'string', min: 6 },
            };
            const data = { username, password };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, 'Validation Error', validate));
            }
            const user = await User.update(data, { where: { id } });
            return res.status(200).json(response(200, 'User updated', user));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },
    deleteUser: async (req, res) => {
        try {
            const { id } = req.params;
            const user = await User.findOne({ where: { id } });
            if (!user) {
                return res.status(404).json(response(404, 'User not found'));
            }
            await User.destroy({ where: { id } });
            return res.status(200).json(response(200, 'User deleted'));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },
}