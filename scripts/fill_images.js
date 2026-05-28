// scripts/fill_image_urls.js

const path = require('path');
const { Card, sequelize } = require('../models'); // adjust path if needed

// Set your dev port here (same one your backend uses)
const PORT = 3000; // change to your actual port

async function main() {
    await sequelize.authenticate();
    console.log('DB connection OK. Starting image_url fill...');

    const limit = 500;
    let offset = 0;
    let updated = 0;

    while (true) {
        const cards = await Card.findAll({ limit, offset }); // [web:865]
        if (cards.length === 0) break;

        for (const card of cards) {
            if (card.index == null) continue; // skip if no index

            const url = `${card.index}.jpg`;

            // Only update if empty or different
            if (card.image !== url) {
                await card.update({ image: url }); // [web:779]
                updated++;
            }
        }

        offset += limit;
        console.log(`Processed ${offset} cards so far...`);
    }

    console.log('Done. Updated image_url for', updated, 'cards');
    await sequelize.close();
}

main().catch(err => {
    console.error('Fatal error:', err);
    sequelize.close();
    process.exit(1);
});