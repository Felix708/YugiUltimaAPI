const { Inventory, CardPrint, Set, Card, User } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter');
const Validator = require('fastest-validator');
const v = new Validator();

module.exports = {
    getInventory: async (req, res) => {
        const { condition, sortBy } = req.query;
        const limitData = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
        const offSet = (page - 1) * limitData;

        try {
            const inventory = await Inventory.findAndCountAll({
                where: {
                    ...(condition && { condition: { [Op.like]: `%${condition}%` } }),
                },
                include: [
                    {
                        model: CardPrint,
                        include: [{ model: Card }]
                    },
                    {
                        model: User,
                        attributes: ['id', 'username']
                    }
                ],
                limit: limitData,
                offset: offSet,
                order: sortBy ? [['price', sortBy]] : [],
            });

            const formatOutput = {
                data: inventory.rows,
                limit: limitData,
                currentPage: page,
                totalPage: Math.ceil(inventory.count / limitData),
                range: (offSet + 1) + ' Sampai ' + (offSet + inventory.rows.length),
                total: inventory.count,
            };

            return res.status(200).json(response(200, 'Inventory items found', formatOutput));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },

    getInventoryDetail: async (req, res) => {
        const { id } = req.params;
        try {
            const item = await Inventory.findByPk(id, {
                include: [
                    {
                        model: CardPrint,
                        include: [{ model: Card }]
                    },
                    {
                        model: User,
                        attributes: ['id', 'username']
                    }
                ]
            });
            if (!item) {
                return res.status(404).json(response(404, 'Inventory item not found'));
            }
            return res.status(200).json(response(200, 'Inventory item found', item));
        } catch (err) {
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },

    createInventory: async (req, res) => {
        try {
            const { card_print_id, quantity, price, condition, image } = req.body;

            const schema = {
                card_print_id: { type: 'number', convert: true },
                quantity: { type: 'number', convert: true },
                price: { type: 'number', convert: true },
                condition: { type: 'enum', values: ['NM', 'LP', 'MP', 'HP', 'D'], min: 1 },
            };

            const data = {
                card_print_id,
                quantity,
                price,
                condition,
            };
            
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, 'Validation Error', validate));
            }

            // check references
            const printExist = await CardPrint.findByPk(data.card_print_id);
            if (!printExist) {
                return res.status(400).json(response(400, 'Validation Error', 'Card Print ID does not exist'));
            }

            const newInventory = await Inventory.create({
                card_print_id: data.card_print_id,
                quantity: data.quantity,
                price: data.price,
                condition: data.condition,
                image: req.file ? req.file.filename : null,
                user_id: req.user ? req.user.id : null
            });

            return res.status(201).json(response(201, 'Inventory item created', newInventory));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },

    updateInventory: async (req, res) => {
        const { id } = req.params;
        try {
            const { card_print_id, quantity, price, condition } = req.body;

            const schema = {
                card_print_id: { type: 'number', convert: true },
                quantity: { type: 'number', convert: true },
                price: { type: 'number', convert: true },
                condition: { type: 'enum', values: ['NM', 'LP', 'MP', 'HP', 'D'], min: 1 },
            };

            const data = {
                card_print_id,
                quantity,
                price,
                condition,
            };

            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, 'Validation Error', validate));
            }

            const item = await Inventory.findByPk(id);
            if (!item) {
                return res.status(404).json(response(404, 'Inventory item not found'));
            }

            // check references
            const printExist = await CardPrint.findByPk(data.card_print_id);
            if (!printExist) {
                return res.status(400).json(response(400, 'Validation Error', 'Card Print ID does not exist'));
            }

            await Inventory.update({
                card_print_id: data.card_print_id,
                quantity: data.quantity,
                price: data.price,
                condition: data.condition,
                user_id: req.user ? req.user.id : null
            }, {
                where: { id }
            });

            const updatedItem = await Inventory.findByPk(id);
            return res.status(200).json(response(200, 'Inventory item updated', updatedItem));
        } catch (err) {
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    },

    deleteInventory: async (req, res) => {
        const { id } = req.params;
        try {
            const item = await Inventory.findByPk(id);
            if (!item) {
                return res.status(404).json(response(404, 'Inventory item not found'));
            }
            await Inventory.destroy({ where: { id } });
            return res.status(200).json(response(200, 'Inventory item deleted'));
        } catch (err) {
            return res.status(500).json(response(500, 'Server Error', err.message));
        }
    }
};