const { Card } = require('../models');
const { Op } = require('sequelize');
const { response } = require('../helpers/response.formatter')
const Validator = require('fastest-validator');
const v = new Validator();
const path = require('path')
const fs = require('fs');
const ABILITIES = ['Flip', 'Spirit', 'Union', 'Toon', 'Gemini', 'Tuner'];
const MONSTER_RACES = [
    'Aqua', 'Beast', 'Beast-Warrior', 'Creator God', 'Cyberse',
    'Dinosaur', 'Divine-Beast', 'Dragon', 'Fairy', 'Fiend', 'Fish',
    'Illusion', 'Insect', 'Machine', 'Plant', 'Psychic', 'Pyro',
    'Reptile', 'Rock', 'Sea Serpent', 'Spellcaster', 'Thunder',
    'Warrior', 'Winged Beast', 'Wyrm', 'Zombie',
];
const EXTRA_TYPES = ['Fusion', 'Synchro', 'Xyz', 'Link', 'Pendulum', 'Ritual'];
const SPELL_TRAP_TYPES = ['Normal', 'Continuous', 'Equip', 'Quick-Play', 'Field', 'Ritual', 'Counter'];

// helpers
function validateEnumField(res, value, allowed, fieldName, optional = false) {
    if (optional && (value === undefined || value === null || value === '')) {
        return true; // skip check, nothing to validate
    }

    if (!allowed.includes(value)) {
        res.status(400).json(
            response(400, 'Validation Error', `Invalid ${fieldName} for Monster card`)
        );
        return false;
    }

    return true;
}
const toNullableNumber = (v) =>
    v === undefined || v === null || v === '' ? null : Number(v);

module.exports = {
    createCard: async (req, res) => {
        try {
            const { name, type, sub_type, attribute, ability, spell_trap_type, rank, attack, defense, effect_monster: rawEffectMonster, extra_type, description, image } = req.body;
            const maxIndex = await Card.max('index');
            const nextIndex = maxIndex + 1;
            const effect_monster = rawEffectMonster === 'true' || rawEffectMonster === '1';
            const schema = {
                name: { type: 'string', min: 3 },
                description: { type: 'string', optional: true },
                type: { type: 'enum', values: ['Monster', 'Spell', 'Trap'] },
                sub_type: { type: 'enum', values: ['Aqua', 'Beast', 'Beast-Warrior', 'Creator God', 'Cyberse', 'Dinosaur', 'Divine-Beast', 'Dragon', 'Fairy', 'Fiend', 'Fish', 'Illusion', 'Insect', 'Machine', 'Plant', 'Psychic', 'Pyro', 'Reptile', 'Rock', 'Sea Serpent', 'Spellcaster', 'Thunder', 'Warrior', 'Winged Beast', 'Wyrm', 'Zombie'], optional: true },
                attribute: { type: 'enum', values: ['Dark', 'Divine', 'Earth', 'Fire', 'Light', 'Water', 'Wind'], optional: true },
                ability: { type: 'enum', values: ['Flip', 'Spirit', 'Union', 'Toon', 'Gemini', 'Tuner'], optional: true },
                effect_monster: { type: 'boolean', optional: true },
                spell_trap_type: { type: 'enum', values: ['Normal', 'Continuous', 'Equip', 'Quick-Play', 'Field', 'Ritual', 'Counter'], optional: true },
                extra_type: { type: 'enum', values: ['Fusion', 'Synchro', 'Xyz', 'Link', 'Pendulum', 'Ritual'], optional: true },
                rank: { type: 'number', optional: true },
                attack: { type: 'number', optional: true },
                defense: { type: 'number', optional: true },
                index: { type: 'number' },
            };
            const data = {
                name: name,
                description: description,
                type: type,
                sub_type: sub_type,
                attribute: attribute,
                ability: ability,
                effect_monster: effect_monster,
                spell_trap_type: spell_trap_type,
                extra_type: extra_type,
                rank: toNullableNumber(rank),
                attack: toNullableNumber(attack),
                defense: toNullableNumber(defense),
                index: nextIndex,
            };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validation Error", validate));
            }
            if (data.type === "Monster") {
                if (!data.name || !data.attribute || !data.sub_type || !data.attack || !data.defense || !data.rank || !data.description) {
                    return res.status(400).json(response(400, "Validation Error", "Missing required fields for Monster type"));
                }
                if (data.effect_monster === undefined || data.effect_monster === null) { // check if effect_monster is not provided
                    return res.status(400).json(response(400, "Validation Error", "Missing required field: effect_monster for Monster type"));
                }
                if (data.effect_monster === false && data.ability) { // check if effect is false but effect is true by its ability
                    return res.status(400).json(response(400, "Validation Error", "Effect is false, ability must be empty for Monster type"));
                }
                if (!validateEnumField(res, data.ability, ABILITIES, 'ability', true)) { // check if ability is valid, but allow empty value
                    return
                }
                if (!validateEnumField(res, data.sub_type, MONSTER_RACES, 'sub_type')) { // check if sub_type is valid
                    return
                }
                if (!validateEnumField(res, data.extra_type, EXTRA_TYPES, 'extra_type', true)) { // check if extra_type is valid, but allow empty value
                    return
                }
                if (data.spell_trap_type) {
                    return res.status(400).json(response(400, "Validation Error", "Invalid field: spell_trap_type for Monster type"));
                }
            }
            if (data.type === "Spell" || data.type === "Trap") {
                if (!data.name || !data.description) {
                    return res.status(400).json(response(400, "Validation Error", "Missing required fields for Spell/Trap type"));
                }
                if (data.type === "Spell" && data.spell_trap_type === "Counter") {
                    return res.status(400).json(response(400, "Validation Error", "Invalid spell_trap_type: Counter is not allowed for Spell type"));
                }
                if (data.type === "Trap" && (data.spell_trap_type === "Equip" || data.spell_trap_type === "Field" || data.spell_trap_type === "Ritual" || data.spell_trap_type === "Quick-Play")) {
                    return res.status(400).json(response(400, "Validation Error", `Invalid spell_trap_type: ${data.spell_trap_type} is not allowed for Trap type`));
                }
                if (data.ability || data.attribute || data.sub_type || data.extra_type || data.rank || data.attack || data.defense || data.effect_monster) {
                        return res.status(400).json(response(400, "Validation Error", "Invalid fields for Spell/Trap type"));
                }
            }
            const createCard = await Card.create({
                name: data.name,
                description: data.description,
                type: data.type,
                sub_type: data.sub_type,
                attribute: data.attribute,
                ability: data.ability,
                effect_monster: data.effect_monster,
                spell_trap_type: data.spell_trap_type,
                extra_type: data.extra_type,
                rank: data.rank,
                attack: data.attack,
                defense: data.defense,
                index: data.index,
                image: req.file ? req.file.filename : null,
            });
            return res.status(201).json(response(201, "Success", createCard));
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    getCards: async (req, res) => {
        const { name, type, attribute, sub_type, ability, spell_trap_type, extra_type, rank, index, sortBy, limit } = req.query;
        const limitData = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
        const offSet = (page - 1) * limitData;

        try {
            const cards = await Card.findAndCountAll({
                where: {
                    ...(name && { name: { [Op.like]: `%${name}%` } }),
                    ...(type && { type: { [Op.like]: `%${type}%` } }),
                    ...(sub_type && { sub_type: { [Op.like]: `%${sub_type}%` } }),
                    ...(attribute && { attribute: { [Op.like]: `%${attribute}%` } }),
                    ...(ability && { ability: { [Op.like]: `%${ability}%` } }),
                    ...(spell_trap_type && { spell_trap_type: { [Op.like]: `%${spell_trap_type}%` } }),
                    ...(extra_type && { extra_type: { [Op.like]: `%${extra_type}%` } }),
                    ...(rank && { rank: Number(rank) }),
                },
                limit: limitData,
                offset: offSet,
                order: sortBy ? [['name', sortBy]] : [],
            })
            const formatOutput = {
                data: cards.rows, //rows dari data yg dimunculkan
                limit: limit,
                currentPage: page,
                // menentukan jumlah halaman yg bisa diakses,  count dari findAndCountAll (jumlah seluruh data di database)
                totalPage: Math.round(cards.count / limit),
                // menentukan data yang dimunculin data ke berapa sampe berapa
                range: (offSet + 1) + " Sampai " + (offSet + cards.rows.length),
                total: cards.count, // jumlah dari seluruh data
            }
            return res.status(200).json(response(200, "Cards found", formatOutput));
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    getCardDetail: async (req, res) => {
        const { id } = req.params;
        try {
            const card = await Card.findByPk(id);
            return res.status(200).json(response(200, "Card found", card))
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    updateCard: async (req, res) => {
        const { id } = req.params;
        const { name, type, sub_type, attribute, ability, spell_trap_type, rank, attack, defense, effect_monster: rawEffectMonster, extra_type, description } = req.body;
        const effect_monster = rawEffectMonster === 'true' || rawEffectMonster === '1';
        const schema = {
                name: { type: 'string', min: 3 },
                description: { type: 'string', optional: true },
                type: { type: 'enum', values: ['Monster', 'Spell', 'Trap'] },
                sub_type: { type: 'enum', values: ['Aqua', 'Beast', 'Beast-Warrior', 'Creator God', 'Cyberse', 'Dinosaur', 'Divine-Beast', 'Dragon', 'Fairy', 'Fiend', 'Fish', 'Illusion', 'Insect', 'Machine', 'Plant', 'Psychic', 'Pyro', 'Reptile', 'Rock', 'Sea Serpent', 'Spellcaster', 'Thunder', 'Warrior', 'Winged Beast', 'Wyrm', 'Zombie'], optional: true },
                attribute: { type: 'enum', values: ['Dark', 'Divine', 'Earth', 'Fire', 'Light', 'Water', 'Wind'], optional: true },
                ability: { type: 'enum', values: ['Flip', 'Spirit', 'Union', 'Toon', 'Gemini', 'Tuner'], optional: true },
                effect_monster: { type: 'boolean', optional: true },
                spell_trap_type: { type: 'enum', values: ['Normal', 'Continuous', 'Equip', 'Quick-Play', 'Field', 'Ritual', 'Counter'], optional: true },
                extra_type: { type: 'enum', values: ['Fusion', 'Synchro', 'Xyz', 'Link', 'Pendulum', 'Ritual'], optional: true },
                rank: { type: 'number', optional: true },
                attack: { type: 'number', optional: true },
                defense: { type: 'number', optional: true },
            };
            const data = {
                name: name,
                description: description,
                type: type,
                sub_type: sub_type,
                attribute: attribute,
                ability: ability,
                effect_monster: effect_monster,
                spell_trap_type: spell_trap_type,
                extra_type: extra_type,
                rank: toNullableNumber(rank),
                attack: toNullableNumber(attack),
                defense: toNullableNumber(defense),
            };
            const validate = v.validate(data, schema);
            if (validate.length) {
                return res.status(400).json(response(400, "Validation Error", validate));
            }
            if (data.type === "Monster") {
                if (!data.name || !data.attribute || !data.sub_type || !data.attack || !data.defense || !data.rank || !data.description) {
                    return res.status(400).json(response(400, "Validation Error", "Missing required fields for Monster type"));
                }
                if (data.effect_monster === undefined || data.effect_monster === null) { // check if effect_monster is not provided
                    return res.status(400).json(response(400, "Validation Error", "Missing required field: effect_monster for Monster type"));
                }
                if (data.effect_monster === false && data.ability) { // check if effect is false but effect is true by its ability
                    return res.status(400).json(response(400, "Validation Error", "Effect is false, ability must be empty for Monster type"));
                }
                if (!validateEnumField(res, data.ability, ABILITIES, 'ability', true)) { // check if ability is valid, but allow empty value
                    return
                }
                if (!validateEnumField(res, data.sub_type, MONSTER_RACES, 'sub_type')) { // check if sub_type is valid
                    return
                }
                if (!validateEnumField(res, data.extra_type, EXTRA_TYPES, 'extra_type', true)) { // check if extra_type is valid, but allow empty value
                    return
                }
                if (data.spell_trap_type) {
                    return res.status(400).json(response(400, "Validation Error", "Invalid field: spell_trap_type for Monster type"));
                }
            }
            if (data.type === "Spell" || data.type === "Trap") {
                if (!data.name || !data.description) {
                    return res.status(400).json(response(400, "Validation Error", "Missing required fields for Spell/Trap type"));
                }
                if (data.type === "Spell" && data.spell_trap_type === "Counter") {
                    return res.status(400).json(response(400, "Validation Error", "Invalid spell_trap_type: Counter is not allowed for Spell type"));
                }
                if (data.type === "Trap" && (data.spell_trap_type === "Equip" || data.spell_trap_type === "Field" || data.spell_trap_type === "Ritual" || data.spell_trap_type === "Quick-Play")) {
                    return res.status(400).json(response(400, "Validation Error", `Invalid spell_trap_type: ${data.spell_trap_type} is not allowed for Trap type`));
                }
                if (data.ability || data.attribute || data.sub_type || data.extra_type || data.rank || data.attack || data.defense || data.effect_monster) {
                        return res.status(400).json(response(400, "Validation Error", "Invalid fields for Spell/Trap type"));
                }
            }
            const previousCard = await Card.findByPk(req.params.id);
            if (req.file) {
                const imageName = await previousCard.getDataValue('image')
                const fileLocation = path.join(__dirname, "../uploads/cards", imageName) 
                if (fs.existsSync(fileLocation)) {
                    fs.unlinkSync(fileLocation)
                }
            }
        try {
            const updateProcess = await Card.update({
                name: data.name,
                description: data.description,
                type: data.type,
                sub_type: data.sub_type,
                attribute: data.attribute,
                ability: data.ability,
                effect_monster: data.effect_monster,
                spell_trap_type: data.spell_trap_type,
                extra_type: data.extra_type,
                rank: data.rank,
                attack: data.attack,
                defense: data.defense,
                index: data.index,
                image: req.file ? req.file.filename : previousCard.getDataValue('image'),
            },
            {
                where: { id }
            }
        );
            const updateCard = await Card.findByPk(id);
            return res.status(200).json(response(200, "Card updated", updateCard));
        } catch (err) {
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
    deleteCard: async (req, res) => {
        const { id } = req.params;
        try {
            const card = await Card.findByPk(id);
            if (!card) {
                return res.status(404).json(response(404, "Card not found"));
            }
            const imageName = await card.getDataValue('image')
            if (imageName) {
                const fileLocation = path.join(__dirname, '../uploads/sets', imageName);
                if (fs.existsSync(fileLocation)) {
                    fs.unlinkSync(fileLocation);
                }
            }
            await Card.destroy({
                where: { id }
            });
            return res.status(200).json(response(200, "Card deleted"));
        } catch (err) {
            if (err.name === 'SequelizeForeignKeyConstraintError') {
                return res.status(400).json(response(400, "Constraint Error: Cannot delete this card because it is referenced by active card prints. Please delete or deactivate the card prints first."));
            }
            return res.status(500).json(response(500, "Server error", err.message));
        }
    },
}