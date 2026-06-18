// scripts/scan_rarities.js
'use strict';

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');

console.log('Running rarity scan from:', __filename);

// Adjust this path to your CSV file
const CSV_PATH = path.join(__dirname, '../data/ygo_index_expanded_clean.csv');

async function scanRarities(filePath) {
    const parser = fs
        .createReadStream(filePath)
        .pipe(
            parse({
                relax_column_count: true,
                skip_empty_lines: true,
            })
        );

    let rowCount = 0;
    // Map of shortCode -> Set of full rarity strings
    const rarityMap = new Map();

    for await (const row of parser) {
        rowCount += 1;

        // Skip header row
        if (rowCount === 1 && isHeaderRow(row)) {
            continue;
        }

        const rawRarity = cleanString(row[13]);
        if (!rawRarity) continue;

        const shortCode = getShortRarityCode(rawRarity);
        if (!shortCode) continue;

        if (!rarityMap.has(shortCode)) {
            rarityMap.set(shortCode, new Set());
        }
        rarityMap.get(shortCode).add(rawRarity);
    }

    console.log(`Scanned ${rowCount} rows.`);
    console.log('Rarity codes and their full strings:');

    // Sort by short code
    const sortedCodes = Array.from(rarityMap.keys()).sort();
    for (const code of sortedCodes) {
        const fullStrings = Array.from(rarityMap.get(code)).sort();
        // Print each full string in the format: "C common"
        for (const full of fullStrings) {
            console.log(`${code} ${full.toLowerCase().replace(code.toLowerCase(), '').trim() || ''}`.trim());
        }
    }
}

// -------- Helpers --------

function cleanString(value) {
    if (value == null) return null;
    const v = String(value).trim();
    return v === '' ? null : v;
}

// Decide what the short rarity code is from the raw text.
// Examples: "C common" -> "C", "SR Super Rare" -> "SR"
function getShortRarityCode(raw) {
    const v = cleanString(raw);
    if (!v) return null;

    // If header cell
    if (v.toLowerCase() === 'rarity') return null;

    const firstPart = v.split(' ')[0].trim();
    return firstPart.toUpperCase(); // e.g. "C", "R", "SR", "UR"
}

function isHeaderRow(row) {
    const first = row[0];
    if (!first) return false;
    const asNumber = parseInt(first, 10);
    if (Number.isNaN(asNumber)) return true;
    if (String(first).toLowerCase() === 'index') return true;
    return false;
}

// Run directly
if (require.main === module) {
    const filePath = CSV_PATH;

    console.log('Using CSV file:', filePath);

    scanRarities(filePath)
        .then(() => {
            console.log('Rarity scan done.');
        })
        .catch((err) => {
            console.error('Rarity scan failed:', err);
        });
}