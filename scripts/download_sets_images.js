// scripts/download_set_images.js

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { Set, sequelize } = require('../models'); // adjust path to models

const OUTPUT_DIR = path.join(__dirname, '../uploads/sets');
const CONCURRENCY = 2;

// Ensure output dir exists
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function fetchCardFromSet(setName) {
    const baseUrl = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';
    const url = `${baseUrl}?cardset=${encodeURIComponent(setName)}`;

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`API error for set "${setName}": ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    if (!data.data || !data.data[0] || !data.data[0].card_images) {
        throw new Error(`No card_images for set "${setName}"`);
    }
    return data.data[0]; // first card in the set
}

async function downloadImage(url, destPath) {
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Failed to fetch image ${url}: ${res.status} ${res.statusText}`);
    }

    const fileStream = fs.createWriteStream(destPath);
    return new Promise((resolve, reject) => {
        res.body.pipe(fileStream);
        res.body.on('error', reject);
        fileStream.on('finish', resolve);
    });
}

async function main() {
    await sequelize.authenticate();
    console.log('DB OK, loading sets...');

    const sets = await Set.findAll(); // only ~25 sets in your case [web:865]
    console.log(`Found ${sets.length} sets`);

    const tasks = sets.map(set => ({
        id: set.id,
        name: set.set_name,
        code: set.set_code,
    }));

    let completed = 0;
    let failed = 0;

    async function worker(workerId) {
        while (tasks.length > 0) {
            const task = tasks.shift();
            const fileName = `${task.code || 'set_' + task.id}.jpg`;
            const destPath = path.join(OUTPUT_DIR, fileName);

            if (fs.existsSync(destPath)) {
                console.log(`[Worker ${workerId}] Skipping existing ${fileName}`);
                completed++;
                continue;
            }

            try {
                console.log(`[Worker ${workerId}] Fetching set "${task.name}" (code=${task.code})`);

                const card = await fetchCardFromSet(task.name);
                const imageUrl = card.card_images[0].image_url; // [web:800]
                console.log(`[Worker ${workerId}] Downloading ${imageUrl} -> ${fileName}`);

                await downloadImage(imageUrl, destPath);
                completed++;
            } catch (err) {
                failed++;
                console.error(`[Worker ${workerId}] Failed set "${task.name}" (code=${task.code}):`, err.message);
            }
        }
    }

    const workers = [];
    for (let i = 0; i < CONCURRENCY; i++) {
        workers.push(worker(i + 1));
    }

    await Promise.all(workers);

    console.log('Done.');
    console.log('Completed:', completed);
    console.log('Failed   :', failed);

    await sequelize.close();
}

main().catch(err => {
    console.error('Fatal error:', err);
    sequelize.close();
    process.exit(1);
});