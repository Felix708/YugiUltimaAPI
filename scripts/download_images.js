const fs = require('fs');
const https = require('https');
const path = require('path');

const MAPPING_FILE = './data/card_images.json';
const DOWNLOAD_DIR = './data/card-images';
const MAX_IMAGES = 2500;
const CONCURRENT_DOWNLOADS = 5;

async function downloadImages() {
    try {
        console.log('Starting images download...');
        
        // Ensure download directory exists
        if (!fs.existsSync(DOWNLOAD_DIR)) {
            fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
        }

        // Read the mapping file (we can read it fully since it's just meta info)
        const mapping = JSON.parse(fs.readFileSync(MAPPING_FILE, 'utf-8'));
        const cardIds = Object.keys(mapping).slice(0, MAX_IMAGES);
        
        console.log(`Plan to download ${cardIds.length} images.`);

        let downloadedCount = 0;
        let failedCount = 0;

        // Process in batches to limit concurrent requests and memory usage
        for (let i = 0; i < cardIds.length; i += CONCURRENT_DOWNLOADS) {
            const batch = cardIds.slice(i, i + CONCURRENT_DOWNLOADS);
            
            await Promise.all(batch.map(cardId => {
                const { url, name } = mapping[cardId];
                const dest = path.join(DOWNLOAD_DIR, `${cardId}.jpg`);
                
                return downloadFile(url, dest)
                    .then(() => {
                        downloadedCount++;
                    })
                    .catch(err => {
                        console.error(`Failed to download ${cardId} (${name}):`, err.message);
                        failedCount++;
                    });
            }));

            if (downloadedCount % 100 === 0 || i + CONCURRENT_DOWNLOADS >= cardIds.length) {
                console.log(`Downloaded ${downloadedCount}/${cardIds.length} images...`);
            }
        }

        console.log('\n--- Download Summary ---');
        console.log(`Successfully downloaded: ${downloadedCount}`);
        console.log(`Failed: ${failedCount}`);
        console.log(`Images saved to: ${DOWNLOAD_DIR}`);

    } catch (error) {
        console.error('Error during download process:', error);
    }
}

function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Status Code: ${response.statusCode}`));
                return;
            }

            response.pipe(file);

            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => {}); // Delete the file on error
            reject(err);
        });
    });
}

downloadImages();
