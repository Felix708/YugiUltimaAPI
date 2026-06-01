const { Set } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter')
const Validator = require('fastest-validator');
const v = new Validator();

module.exports = {
    createSet: async (req, res) => {
        try {
            const { set_name, set_code, description, set_image } = req.body;
            const releaseDate = new Date();
            const schema = {
                set_name: { type: 'string', min: 3 },
                set_code: { type: 'string', min: 3 },
                description: { type: 'string' },
                set_release: { type: 'date', optional: true },
            }
            const data = {
                set_name: set_name,
                set_code: set_code,
                description: description,
                set_release: releaseDate,
            };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validation Error", validate));
            }
            const createSet = await Set.create({
                set_name: data.set_name,
                set_code: data.set_code,
                description: data.description,
                set_release: data.set_release,
                set_image: req.file.filename,
            });
            return res.status(201).json(response(201, "Set created", createSet));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    getSets: async (req, res) => {
        const { set_name, set_code, sortBy, limit } = req.query;
        const limitData = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
        const offSet = (page - 1) * limitData;

        try {
            const sets = await Set.findAndCountAll({
                where: {
                    ...(set_name && { set_name: { [Op.like]: `%${set_name}%` } }),
                    ...(set_code && { set_code: { [Op.like]: `%${set_code}%` } }),
                },
                limit: limitData,
                offset: offSet,
                order: sortBy ? [['set_name', sortBy]] : [],
            })
            const formatOutput = {
                data: sets.rows,
                limit: limit,
                currentPage: page,
                totalPage: Math.round(sets.count / limitData),
                range: (offSet + 1) + " Sampai " + (offSet + sets.rows.length),
                total: sets.count,
            }
            return res.status(200).json(response(200, "Sets found", formatOutput));
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    getSetsDetail: async (req, res) => {
        const { id } = req.params;
        try {
            const set = await Set.findByPk(id);
            return res.status(200).json(response(200, "Set found", set));
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    }
}