const { Card } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter')
const Validator = require('fastest-validator');
const v = new Validator();

module.exports = {
    createCard: async (req, res) => {
        try {
            const { name, type, sub_type, attribute, ability, spell_trap_type, index } = req.body;
            const schema = {
                name: { type: 'string', min: 3 },
                type: { type: 'string', min: 3 },
                sub_type: { type: 'string', min: 3 },
                attribute: { type: 'string', min: 3 },
                ability: { type: 'string', min: 3 },
                spell_trap_type: { type: 'string', min: 3 },
                index: { type: 'number' },
            };
            const data = {
                name: name,
                type: type,
                sub_type: sub_type,
                attribute: attribute,
                ability: ability,
                spell_trap_type: spell_trap_type,
                index: index,
            };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validasi Error", validate));
            }
            const card = await Card.create(req.body);
            return res.status(200).json(response(200, "Success", card));
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    }
    ,
    getCards: async (req, res) => {
        const { name, type, attribute, sub_type, ability, spell_trap_type, index } = req.query;
        const limit = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
        const offSet = (page - 1) * limit;

        try {
            const cards = await Card.findAndCountAll({
                where: {
            ...(name && { name: { [Op.like]: `%${name}%` } }),
            ...(type && { type: { [Op.like]: `%${type}%` } }),
            ...(sub_type && { sub_type: { [Op.like]: `%${sub_type}%` } }),
            ...(attribute && { attribute: { [Op.like]: `%${attribute}%` } }),
            ...(ability && { ability: { [Op.like]: `%${ability}%` } }),
            ...(index && { index: { [Op.like]: `%${index}%` } }),
            ...(spell_trap_type && { spell_trap_type: { [Op.like]: `%${spell_trap_type}%` } }),
                },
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