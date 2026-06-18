const { Set } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter');
const Validator = require('fastest-validator');
const v = new Validator();
const path = require('path');
const fs = require('fs');

module.exports = {
    createSet: async (req, res) => {
        console.log('createSet req.file:', req.file);
        console.log('createSet req.body:', req.body);
        try {
            const { set_name, set_code, description } = req.body;
            const releaseDate = new Date();

            const schema = {
                set_name: { type: 'string', min: 3 },
                set_code: { type: 'string', min: 3 },
                description: { type: 'string' },
                set_release: { type: 'date', optional: true },
            };

            const data = {
                set_name,
                set_code,
                description,
                set_release: releaseDate,
            };

            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, 'Validation Error', validate));
            }

            const createdSet = await Set.create({
                set_name: data.set_name,
                set_code: data.set_code,
                description: data.description,
                set_release: data.set_release,
                // if no file, store null
                set_image: req.file.filename,
            });

            return res.status(201).json(response(201, 'Set created', createdSet));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, 'Server error', err.message));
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
            });

            const formatOutput = {
                data: sets.rows,
                limit: limit,
                currentPage: page,
                totalPage: Math.round(sets.count / limitData),
                range: (offSet + 1) + ' Sampai ' + (offSet + sets.rows.length),
                total: sets.count,
            };

            return res.status(200).json(response(200, 'Sets found', formatOutput));
        } catch (err) {
            return res.status(500).json(response(500, 'Server error', err.message));
        }
    },

    getSetsDetail: async (req, res) => {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json(response(400, 'Set ID is required'));
        }
        try {
            const set = await Set.findByPk(id);
            console.log('getSetsDetail set_image:', set?.set_image);
            return res.status(200).json(response(200, 'Set found', set));
        } catch (err) {
            return res.status(500).json(response(500, 'Server error', err.message));
        }
    },

    updateSet: async (req, res) => {
        console.log('updateSet req.file:', req.file);
        console.log('updateSet req.body:', req.body);
        const { id } = req.params;
        const { set_name, set_code, description } = req.body;

        const schema = {
            set_name: { type: 'string', min: 3 },
            set_code: { type: 'string', min: 3 },
            description: { type: 'string' },
            set_release: { type: 'date', optional: true },
        };

        const data = {
            set_name,
            set_code,
            description,
            set_release: new Date(),
        };

        const validate = v.validate(data, schema);
        if (validate.length) {
            return res.status(400).json(response(400, 'Validation Error', validate));
        }

        const previousSet = await Set.findByPk(id);
        if (!previousSet) {
            return res.status(404).json(response(404, 'Set not found'));
        }

        if (req.file) {
            const imageName = previousSet.getDataValue('set_image');
            if (imageName) {
                const fileLocation = path.join(__dirname, '../uploads/sets', imageName);
                if (fs.existsSync(fileLocation)) {
                    fs.unlinkSync(fileLocation);
                }
            }
        }

        try {
            await Set.update(
                {
                    set_name: data.set_name,
                    set_code: data.set_code,
                    description: data.description,
                    set_release: data.set_release,
                    set_image: req.file.filename,
                },
                { where: { id } }
            );

            const updatedSet = await Set.findByPk(id);
            return res.status(200).json(response(200, 'Set updated', updatedSet));
        } catch (err) {
            return res.status(500).json(response(500, 'Server error', err.message));
        }
    },

    deleteSet: async (req, res) => {
        const { id } = req.params;
        try {
            const set = await Set.findByPk(id);
            if (!set) {
                return res.status(404).json(response(404, 'Set not found'));
            }
            const imageName = set.getDataValue('set_image');
            if (imageName) {
                const fileLocation = path.join(__dirname, '../uploads/sets', imageName);
                if (fs.existsSync(fileLocation)) {
                    fs.unlinkSync(fileLocation);
                }
            }
            await Set.destroy({ where: { id } });
            return res.status(200).json(response(200, 'Set deleted'));
        } catch (err) {
            if (err.name === 'SequelizeForeignKeyConstraintError') {
                return res.status(400).json(response(400, "Constraint Error: Cannot delete this set because it is referenced by active card prints or inventories. Please delete or deactivate those first."));
            }
            return res.status(500).json(response(500, 'Server error', err.message));
        }
    },
};