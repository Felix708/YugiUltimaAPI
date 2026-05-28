// scripts/import_data.js
'use strict';

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');
console.log('Running import script from:', __filename);

// Adjust to match your models/index.js exports
const { Set, Card, CardPrint, Inventory, sequelize } = require('../models');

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

        // Skip header row if your CSV has one
        if (rowCount === 1 && isHeaderRow(row)) {
            continue;
        }

        // Map CSV columns to variables (adjust indices to your real CSV)
        const cardIndex = row[1];                 // optional
        const externalId = row[0];                // optional, currently unused
        const name = cleanString(row[2]);
        const description = cleanString(row[3]);
        const rawType = cleanString(row[4]);      // "SPELL" / "TRAP" / "MONSTER"
        const typeLine = cleanString(row[5]);     // "[Beast／Flip／Effect]" etc.
        const attribute = cleanString(row[6]);    // may be empty
        const levelRankLink = parseLevelRankLink(row[7]);       // Level/Rank/Link, may be empty
        const attack = toNullableInt(row[8]);     // may be empty
        const defense = toNullableInt(row[9]);    // may be empty

        const set_name_raw = cleanString(row[10]);     // Set name from CSV
        const rawSetCodeIdx = cleanString(row[11]);    // e.g. "JUSH-EN040"
        const set_code_idx = rawSetCodeIdx;            // full code "JUSH-EN040"
        const set_code = rawSetCodeIdx ? rawSetCodeIdx.split('-')[0] : null; // "JUSH"
        const set_release = toNullableDate(row[12]);
        const rarity = cleanString(row[13]);

        if (!name || !set_name_raw) {
            console.warn(`Row ${rowCount}: missing name or set_name, skipping.`);
            continue;
        }

        // Normalize type to match ENUM('Monster','Spell','Trap')
        const type = normalizeCardType(rawType);

        // If type is unknown or missing, skip this row
        if (!type) {
            console.warn(`Row ${rowCount}: unknown or missing type "${rawType}", skipping.`);
            continue;
        }

        // Derive monster vs spell/trap specific fields
        let sub_type = null;          // monster race
        let spell_trap_type = null;   // enum for spell/trap type
        let ability = null;           // enum ability for monsters
        let effect_monster = false;   // boolean, only meaningful for monsters

        if (type === 'Monster') {
            const parsed = parseMonsterTypeLine(typeLine);
            sub_type = parsed.sub_type;
            ability = parsed.ability;
            effect_monster = parsed.effect_monster;
        } else if (type === 'Spell' || type === 'Trap') {
            // For spells/traps, typeLine (or CSV "race") carries the subtype like Normal / Continuous / Equip / etc
            spell_trap_type = normalizeSpellTrapType(typeLine);
        }

        // 1) Find or create the Set (snake_case fields)
        const [set] = await Set.findOrCreate({
            where: {
                set_name: set_name_raw,
                set_code: set_code,
            },
            defaults: {
                set_name: set_name_raw,
                set_code: set_code,
                set_release: set_release,
                // set_image: null, // optional, fill later
            },
        });

        // 2) Find or create the Card (base card, NO set_id, NO rarity)
        const cardDefaults = {
            name,
            index: cardIndex || null,
            description,

            // New enum type on the table: ENUM('Monster','Spell','Trap')
            type,

            attribute: attribute || null,
            rank: type === 'Monster' ? levelRankLink : null,
            attack: type === 'Monster' ? attack : null,
            defense: type === 'Monster' ? defense : null,
            image: null, // or leave undefined; you will update images later

            // New schema fields
            sub_type,          // monster race only (Pyro, Machine, etc)
            spell_trap_type,   // enum for spells/traps only
            ability,           // enum ability for monsters (Flip, Tuner, etc)
            effect_monster,    // boolean, true if "Effect" in type line for monsters
        };

        const [card] = await Card.findOrCreate({
            where: { name },
            // Only these columns, no set_id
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
                'effect_monster',
                'createdAt',
                'updatedAt',
            ],
            defaults: cardDefaults,
        });

        // 3) Find or create the CardPrint (printing info)
        const [cardPrint] = await CardPrint.findOrCreate({
            where: {
                card_id: card.id,
                set_id: set.id,
                set_code: set_code_idx, // full code like "JUSH-EN040"
            },
            defaults: {
                card_id: card.id,
                set_id: set.id,
                set_code: set_code_idx,
                rarity: rarity,
            },
        });

        // 4) Create Inventory row for this printing
        await Inventory.create({
            card_print_id: cardPrint.id,
            quantity: 0,    // or 1 if you want initial stock
            price: null,
            condition: null,
        });

        if (rowCount % 100 === 0) {
            console.log(`Processed ${rowCount} rows...`);
        }
    }

    console.log(`Finished. Processed ${rowCount} rows.`);
}

// -------- Helpers --------

function cleanString(value) {
    if (value == null) return null;
    const v = String(value).trim();
    return v === '' ? null : v;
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
    // Simple heuristic: if first cell is not a number or equals 'index', treat as header
    const first = row[0];
    if (!first) return false;
    const asNumber = parseInt(first, 10);
    if (Number.isNaN(asNumber)) return true;
    if (String(first).toLowerCase() === 'index') return true;
    return false;
}

// Normalize main type to match ENUM('Monster','Spell','Trap')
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

    // Match the first number in the string: "Level 3" -> 3, "Link 2 P13" -> 2
    const match = v.match(/(\d+)/);
    if (!match) return null;

    const n = parseInt(match[1], 10);
    return Number.isNaN(n) ? null : n;
}

// Parse "[Insect／Flip／Effect]" into sub_type, ability, effect_monster
function parseMonsterTypeLine(raw) {
    const result = {
        sub_type: null,        // monster race
        ability: null,         // Flip, Tuner, etc
        effect_monster: false, // Effect or not
    };

    const v = cleanString(raw);
    if (!v) return result;

    // Remove [ ] if present, and normalize Japanese full-width slash
    const inner = v
        .replace(/^\[/, '')
        .replace(/\]$/, '')
        .replace(/／/g, '/');

    const parts = inner
        .split('/')
        .map((p) => p.trim())
        .filter(Boolean);

    const abilityKeywords = ['Flip', 'Spirit', 'Union', 'Toon', 'Gemini', 'Tuner'];
    const abilities = [];
    let race = null;
    let isEffect = false;
    console.log('DEBUG abilityKeywords type:', typeof abilityKeywords, 'isSet:', abilityKeywords instanceof Set);
    console.log('DEBUG abilityKeywords value:', abilityKeywords);

    for (const p of parts) {
        if (p === 'Effect') {
            isEffect = true;
            continue;
        }
        if (abilityKeywords.includes(p)) {
            abilities.push(p);
            continue;
        }
        // Anything else is assumed to be the monster race/type, e.g. Insect, Pyro, Warrior
        race = p;
    }

    result.sub_type = race;
    result.ability = abilities.length ? abilities[0] : null; // pick first; adjust if you want multiple
    result.effect_monster = isEffect;

    return result;
}

// Map spell/trap type text -> ENUM('NORMAL','CONTINUOUS','EQUIP','QUICK-PLAY','FIELD','RITUAL','COUNTER')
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

// Run script directly
if (require.main === module) {
    const fileArg = process.argv[2];
    if (!fileArg) {
        console.error('Usage: node scripts/import_data.js path/to/cards.csv');
        process.exit(1);
    }

    const filePath = path.resolve(fileArg);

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