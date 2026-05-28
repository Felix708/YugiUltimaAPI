// scripts/find_max_index.js

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');

const CSV_PATH = path.join(__dirname, '../data/ygo_index_expanded_clean.csv'); // adjust path if needed

async function findMaxIndex(filePath) {
    return new Promise((resolve, reject) => {
        const parser = fs
            .createReadStream(filePath)
            .pipe(
                parse({
                    relax_column_count: true,
                    skip_empty_lines: true,
                })
            );

        let rowCount = 0;
        let maxIndex = Number.NEGATIVE_INFINITY;

        parser.on('data', (row) => {
            rowCount += 1;

            // Skip header row
            if (rowCount === 1) return;

            // In your CSV:
            // row[0] = row counter (0,1,2,...)
            // row[1] = Kaggle index (21385, 7128, ...)
            const rawIndex = row[1];
            if (!rawIndex) return;

            const n = parseInt(rawIndex, 10);
            if (!Number.isNaN(n) && n > maxIndex) {
                maxIndex = n;
            }
        });

        parser.on('end', () => {
            resolve(maxIndex);
        });

        parser.on('error', (err) => {
            reject(err);
        });
    });
}

async function main() {
    const maxIndex = await findMaxIndex(CSV_PATH);
    console.log('Highest index value in CSV:', maxIndex);
}

main().catch((err) => {
    console.error('Error:', err);
    process.exit(1);
});