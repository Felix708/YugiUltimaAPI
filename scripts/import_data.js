'use strict';

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');
console.log('Running import script from:', __filename);

const { Set, Card, CardPrint, sequelize } = require('../models');

const DEFAULT_CSV_PATH = path.join(__dirname, '../data/ygo_index_expanded_clean.csv');

// Will collect unique rarity codes we see in the CSV
const raritySet = new Set();

async function importCsv(filePath) {
    const parser = fs
        .createReadStream(filePath)
        .pipe(
            parse({
                relax_column_count: true,
                skip_empty_lines: true,
            })
        );

    let rowCount = 0;

    for await (const row of parser) {
        rowCount += 1;

        if (rowCount === 1 && isHeaderRow(row)) {
            continue;
        }

        const name = cleanString(row[2]);
        const description = cleanString(row[3]);
        const rawType = cleanString(row[4]);
        const typeLine = cleanString(row[5]);
        const attribute = normalizeAttribute(row[6]);
        const levelRankLink = parseLevelRankLink(row[7]);
        const attack = toNullableInt(row[8]);
        const defense = toNullableInt(row[9]);

        const set_name_raw = cleanString(row[10]);
        const rawSetCodeIdx = cleanString(row[11]);
        const set_code_idx = rawSetCodeIdx;
        const set_code = rawSetCodeIdx ? rawSetCodeIdx.split('-')[0] : null;
        const set_release = toNullableDate(row[12]);

        const rarityRaw = cleanString(row[13]);
        const rarity = normalizeRarity(rarityRaw);
        // console.log(
        //     'DEBUG raritySet type:',
        //     typeof raritySet,
        //     'constructor:',
        //     raritySet && raritySet.constructor && raritySet.constructor.name
        // );
        // console.log('DEBUG rarity value:', rarity);
        // if (rarity) {
        //     raritySet.add(rarity);
        // }

        if (!name || !set_name_raw) {
            console.warn(`Row ${rowCount}: missing name or set_name, skipping.`);
            continue;
        }

        const type = normalizeCardType(rawType);
        if (!type) {
            console.warn(`Row ${rowCount}: unknown or missing type "${rawType}", skipping.`);
            continue;
        }

        let sub_type = null;
        let spell_trap_type = null;
        let ability = null;
        let extra_type = null;
        let effect_monster = false;

        if (type === 'Monster') {
            const parsed = parseMonsterTypeLine(typeLine);
            sub_type = parsed.sub_type;
            ability = parsed.ability;
            extra_type = parsed.extra_type;
            effect_monster = parsed.effect_monster;
        } else if (type === 'Spell' || type === 'Trap') {
            spell_trap_type = normalizeSpellTrapType(typeLine);
        }

        const [set] = await Set.findOrCreate({
            where: {
                set_name: set_name_raw,
                set_code: set_code,
            },
            defaults: {
                set_name: set_name_raw,
                set_code: set_code,
                set_release: set_release,
            },
        });

        const cardDefaults = {
            name,
            index: row[1] || null,
            description,
            type,
            attribute,
            rank: type === 'Monster' ? levelRankLink : null,
            attack: type === 'Monster' ? attack : null,
            defense: type === 'Monster' ? defense : null,
            image: null,
            sub_type,
            spell_trap_type,
            ability,
            extra_type,
            effect_monster,
        };

        const [card] = await Card.findOrCreate({
            where: { name },
            attributes: [
                'id',
                'name',
                'index',
                'description',
                'type',
                'attribute',
                'rank',
                'attack',
                'defense',
                'image',
                'sub_type',
                'spell_trap_type',
                'ability',
                'extra_type',
                'effect_monster',
                'createdAt',
                'updatedAt',
            ],
            defaults: cardDefaults,
        });

        await CardPrint.findOrCreate({
            where: {
                card_id: card.id,
                set_id: set.id,
            },
            defaults: {
                card_id: card.id,
                set_id: set.id,
                rarity: rarity,
            },
        });

        if (rowCount % 100 === 0) {
            console.log(`Processed ${rowCount} rows...`);
        }
    }

    console.log(`Finished. Processed ${rowCount} rows.`);
    // console.log('Distinct rarity codes found in CSV:', Array.from(raritySet).sort());
}

// Helpers: (unchanged from your version)
function cleanString(value) {
    if (value == null) return null;
    const v = String(value).trim();
    return v === '' ? null : v;
}

function normalizeAttribute(raw) {
    const v = cleanString(raw);
    if (!v) return null;
    const upper = v.toUpperCase();
    if (upper === 'DARK') return 'Dark';
    if (upper === 'DIVINE') return 'Divine';
    if (upper === 'EARTH') return 'Earth';
    if (upper === 'FIRE') return 'Fire';
    if (upper === 'LIGHT') return 'Light';
    if (upper === 'WATER') return 'Water';
    if (upper === 'WIND') return 'Wind';
    console.warn('Unknown attribute:', raw);
    return null;
}

function toNullableInt(value) {
    const v = cleanString(value);
    if (!v) return null;
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
}

function toNullableDate(value) {
    const v = cleanString(value);
    if (!v) return null;
    const date = new Date(v);
    return Number.isNaN(date.getTime()) ? null : date;
}

function isHeaderRow(row) {
    const first = row[0];
    if (!first) return false;
    const asNumber = parseInt(first, 10);
    if (Number.isNaN(asNumber)) return true;
    if (String(first).toLowerCase() === 'index') return true;
    return false;
}

function normalizeCardType(rawType) {
    const v = cleanString(rawType);
    if (!v) return null;
    const upper = v.toUpperCase();
    if (upper.includes('MONSTER')) return 'Monster';
    if (upper.includes('SPELL')) return 'Spell';
    if (upper.includes('TRAP')) return 'Trap';
    console.warn('Unknown card type:', rawType);
    return null;
}

function parseLevelRankLink(value) {
    const v = cleanString(value);
    if (!v) return null;
    const match = v.match(/(\d+)/);
    if (!match) return null;
    const n = parseInt(match[1], 10);
    return Number.isNaN(n) ? null : n;
}

function parseMonsterTypeLine(raw) {
    const result = {
        sub_type: null,
        ability: null,
        extra_type: null,
        effect_monster: false,
    };

    const v = cleanString(raw);
    if (!v) return result;

    const inner = v.replace(/^\[/, '').replace(/\]$/, '').replace(/／/g, '/');

    const parts = inner
        .split('/')
        .map((p) => p.trim())
        .filter(Boolean);

    const abilityKeywords = ['Flip', 'Spirit', 'Union', 'Toon', 'Gemini', 'Tuner'];
    const extraTypeKeywords = ['Fusion', 'Ritual', 'Xyz', 'Synchro', 'Link', 'Pendulum'];

    let race = null;
    let ability = null;
    let extraType = null;
    let isEffect = false;

    for (const p of parts) {
        if (p === 'Effect') {
            isEffect = true;
            continue;
        }
        if (abilityKeywords.includes(p)) {
            if (!ability) ability = p;
            continue;
        }
        if (extraTypeKeywords.includes(p)) {
            extraType = p;
            continue;
        }
        if (!race) {
            race = p;
            continue;
        }
    }

    result.sub_type = race;
    result.ability = ability;
    result.extra_type = extraType;
    result.effect_monster = isEffect;

    return result;
}

function normalizeSpellTrapType(raw) {
    const v = cleanString(raw);
    if (!v) return null;
    const upper = v.toUpperCase();
    if (upper === 'NORMAL') return 'Normal';
    if (upper.startsWith('CONTINUOUS')) return 'Continuous';
    if (upper.startsWith('EQUIP')) return 'Equip';
    if (upper.startsWith('QUICK-PLAY') || upper.startsWith('QUICK PLAY')) return 'Quick-Play';
    if (upper.startsWith('FIELD')) return 'Field';
    if (upper.startsWith('RITUAL')) return 'Ritual';
    if (upper.startsWith('COUNTER')) return 'Counter';
    console.warn('Unknown spell_trap_type:', raw);
    return null;
}

function normalizeRarity(raw) {
    const v = cleanString(raw);
    if (!v) return null;
    if (v.toLowerCase() === 'rarity') return null; // header cell
    const firstPart = v.split(' ')[0].trim();
    const upper = firstPart.toUpperCase();
    const knownCodes = ['C', 'R', 'SR', 'UR', 'GR', 'SSR', 'SCR', 'PR'];
    if (knownCodes.includes(upper)) {
        return upper;
    }
    console.warn('Unknown rarity code, using raw firstPart:', firstPart, 'from raw:', raw);
    return firstPart;
}

if (require.main === module) {
    const filePath = DEFAULT_CSV_PATH;

    console.log('Using CSV file:', filePath);

    sequelize
        .authenticate()
        .then(() => {
            console.log('DB connection OK. Starting import...');
            return importCsv(filePath);
        })
        .then(() => {
            console.log('Import done.');
            return sequelize.close();
        })
        .catch((err) => {
            console.error('Import failed:', err);
            sequelize.close();
        });
}