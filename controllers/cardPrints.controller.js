const { CardPrint, Card, Set } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter');
const Validator = require('fastest-validator');
const v = new Validator();

module.exports = {
    createCardPrint: async (req, res) => {
        try {
            const { card_id, set_id, rarity } = req.body;
            const schema = {
                card_id: { type: 'number', convert: true },
                set_id: { type: 'number',   optional: true },
                rarity: { type: 'enum', values: ['C', 'R', 'SR', 'UR', 'QCSE', 'CR', 'GH', 'GR', 'GSE', 'H', 'MR', 'PGR', 'PL', 'PS', 'PSE', 'SE', 'SH', 'ST', 'STAR', 'UL'] },
            };
            const data = { card_id, set_id, rarity };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validation Error", validate));
            }

            // verify card exists
            const card = await Card.findByPk(data.card_id);
            if (!card) {
                return res.status(400).json(response(400, "Validation Error", "Card ID does not exist"));
            }

            const createCardPrint = await CardPrint.create(data);
            return res.status(201).json(response(201, "Card Print created", createCardPrint));
        } catch (err) {
            console.error(err);
            return res.status(500).json(response(500, "Server Error", err.message));
        }
    },

    getCardPrints: async (req, res) => {
        const { name } = req.query;
        const limitData = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
        const offSet = (page - 1) * limitData;
        try {
            const whereClause = {};
            if (name) {
                whereClause.name = { [Op.like]: `%${name}%` };
            }
            
            const cardPrints = await CardPrint.findAndCountAll({
                include: {
                    model: Card,
                    where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
                    attributes: ['id', 'name', 'image']
                },
                attributes: ['id', 'card_id', 'set_id', 'rarity'],
                limit: limitData,
                offset: offSet,
            });

            const formatOutput = {
                data: cardPrints.rows,
                limit: limitData,
                currentPage: page,
                totalPage: Math.ceil(cardPrints.count / limitData),
                range: (offSet + 1) + " Sampai " + (offSet + cardPrints.rows.length),
                total: cardPrints.count,
            };
            return res.status(200).json(response(200, "Card Prints found", formatOutput));
        } catch (err) {
            return res.status(500).json(response(500, "Server Error", err.message));
        }
    },

    updateCardPrint: async (req, res) => {
        const { id } = req.params;
        try {
            const { card_id, set_id, rarity } = req.body;
            const schema = {
                card_id: { type: 'number', convert: true },
                set_id: { type: 'number',   optional: true },
                rarity: { type: 'enum', values: ['C', 'R', 'SR', 'UR', 'QCSE', 'CR', 'GH', 'GR', 'GSE', 'H', 'MR', 'PGR', 'PL', 'PS', 'PSE', 'SE', 'SH', 'ST', 'STAR', 'UL'] },
            };
            const data = { card_id, set_id, rarity };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validation Error", validate));
            }

            const item = await CardPrint.findByPk(id);
            if (!item) {
                return res.status(404).json(response(404, "Card Print not found"));
            }

            // verify card exists
            const card = await Card.findByPk(data.card_id);
            if (!card) {
                return res.status(400).json(response(400, "Validation Error", "Card ID does not exist"));
            }

            await CardPrint.update(data, { where: { id } });
            const updated = await CardPrint.findByPk(id);
            return res.status(200).json(response(200, "Card Print updated", updated));
        } catch (err) {
            return res.status(500).json(response(500, "Server Error", err.message));
        }
    },

    deleteCardPrint: async (req, res) => {
        const { id } = req.params;
        try {
            const item = await CardPrint.findByPk(id);
            if (!item) {
                return res.status(404).json(response(404, "Card Print not found"));
            }
            await CardPrint.destroy({ where: { id } });
            return res.status(200).json(response(200, "Card Print deleted"));
        } catch (err) {
            // Check for foreign key constraint errors
            if (err.name === 'SequelizeForeignKeyConstraintError') {
                return res.status(400).json(response(400, "Constraint Error: Cannot delete this print because it is referenced in the marketplace inventory. Please delete or deactivate the inventory items first."));
            }
            return res.status(500).json(response(500, "Server Error", err.message));
        }
    }
};