const { Card } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter')

module.exports = {
    getCards: async (req, res) => {
        const { name, page, type, attribute, sub_type, ability, spell_trap_type, index } = req.query;
        const limit = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
        const offSet = (page - 1) * limit;
        const where = {
            ...(name && { name: { [Op.like]: `%${name}%` } }),
            ...(type && { type: { [Op.like]: `%${type}%` } }),
            ...(sub_type && { sub_type: { [Op.like]: `%${sub_type}%` } }),
            ...(attribute && { attribute: { [Op.like]: `%${attribute}%` } }),
            ...(ability && { ability: { [Op.like]: `%${ability}%` } }),
            ...(index && { index: { [Op.like]: `%${index}%` } }),
            ...(spell_trap_type && { spell_trap_type: { [Op.like]: `%${spell_trap_type}%` } }),
        };

        try {
            const cards = await Card.findAndCountAll({
                where,
                limit: limit,
                offset: offSet,
            })
            return res.status(200).json(response(200, "Cards found", cards))
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    getCardDetail: async (req,res) => {
        const { id } = req.params;
        try {
            const card = await Card.findByPk(id);
            return res.status(200).json(response(200, "Card found", card))
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    }
}