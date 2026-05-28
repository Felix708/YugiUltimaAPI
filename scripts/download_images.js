// scripts/download_images_by_name.js

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const fetch = require('node-fetch');

const CSV_PATH = path.join(__dirname, '../data/ygo_index_expanded_clean.csv'); // adjust to your CSV path
const OUTPUT_DIR = path.join(__dirname, '../public/card-images');

// Keep concurrency low to respect YGOPRODeck API limits
const CONCURRENCY = 2;

// Max number of cards to process (you said ~2500)
const MAX_CARDS = 2500;

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function readCsv(filePath) {
    return new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => resolve(results))
            .on('error', reject);
    });
}

async function fetchCardInfoByName(name) {
    const baseUrl = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';
    const url = `${baseUrl}?name=${encodeURIComponent(name)}`;

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`API error ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    return data;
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
    console.log('Reading CSV:', CSV_PATH);

    const rows = await readCsv(CSV_PATH);
    console.log(`Found ${rows.length} rows in CSV`);

    // Your header is: ,index,name,description,...
    // With csv-parser, the card "index" (like 21385) will be row.index
    // and the card name (human name) will be row.name
    const ID_FIELD = 'index'; // numeric ID you want to use as filename (21385, 7128, etc.)
    const NAME_FIELD = 'name'; // human-readable card name ("A Case for K9")

    const tasks = [];
    for (const row of rows) {
        if (!row[ID_FIELD] || !row[NAME_FIELD]) continue;

        const id = row[ID_FIELD].trim();
        const name = row[NAME_FIELD].trim();

        tasks.push({ id, name });

        if (tasks.length >= MAX_CARDS) break;
    }

    console.log(`Prepared ${tasks.length} tasks (up to MAX_CARDS = ${MAX_CARDS})`);

    let completed = 0;
    let failed = 0;

    async function worker(workerId) {
        while (tasks.length > 0) {
            const task = tasks.shift();
            const fileName = `${task.id}.jpg`;
            const destPath = path.join(OUTPUT_DIR, fileName);

            if (fs.existsSync(destPath)) {
                console.log(`[Worker ${workerId}] Skipping existing ${fileName}`);
                completed++;
                continue;
            }

            try {
                console.log(`[Worker ${workerId}] Fetching card info for "${task.name}" (id=${task.id})`);

                const cardData = await fetchCardInfoByName(task.name);
                if (!cardData || !cardData.data || !cardData.data[0] || !cardData.data[0].card_images) {
                    throw new Error('No card_images in API response');
                }

                const imageUrl = cardData.data[0].card_images[0].image_url; // main image [web:800]
                console.log(`[Worker ${workerId}] Downloading image from ${imageUrl} -> ${fileName}`);

                await downloadImage(imageUrl, destPath);
                completed++;
            } catch (err) {
                failed++;
                console.error(`[Worker ${workerId}] Failed "${task.name}" (id=${task.id}):`, err.message);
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
}

main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});