const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');

const OUTPUT_DIR = './output';
const DATA_DIR = './data';
const MAPPING_FILE = path.join(DATA_DIR, 'card_images.json');
const BUFFER_SIZE = 4096; // Only read the first 4KB of each file   

async function extractImages() {
    let writeStream;
    try {
        console.log('Starting optimized image extraction and validation...');
        
        // Ensure data directory exists
        if (!fs.existsSync(DATA_DIR)) {
            await fsPromises.mkdir(DATA_DIR, { recursive: true });
        }

        const dir = await fsPromises.opendir(OUTPUT_DIR);
        
        // Prepare to write as a JSON object manually to handle large data
        writeStream = fs.createWriteStream(MAPPING_FILE);
        writeStream.write('{\n');

        const ogImageRegex = /<meta property=['"]og:image['"] content=['"](.*?)['"]/;
        const titleRegex = /<title>(.*?) \| Card Details/;

        let totalProcessed = 0;
        let validatedCount = 0;
        let mismatchCount = 0;
        let firstEntry = true;

        for await (const dirent of dir) {
            if (!dirent.name.endsWith('.html')) continue;

            const cardFileName = path.basename(dirent.name, '.html');
            const filePath = path.join(OUTPUT_DIR, dirent.name);

            // Optimization: Read only a small chunk from the start of the file
            const content = await fsPromises.readFile(filePath, 'utf-8');
            
            const imageMatch = content.match(ogImageRegex);
            const titleMatch = content.match(titleRegex);

            if (imageMatch && imageMatch[1]) {
                const imageUrl = imageMatch[1];
                
                // Extract cid from URL to validate
                const urlObj = new URL(imageUrl);
                const urlCid = urlObj.searchParams.get('cid');

                if (urlCid === cardFileName) {
                    const name = titleMatch ? titleMatch[1].trim() : 'Unknown';
                    
                    // Construct small record
                    const record = {
                        url: imageUrl,
                        name: name
                    };

                    // Write to stream
                    if (!firstEntry) {
                        writeStream.write(',\n');
                    }
                    writeStream.write(`  "${cardFileName}": ${JSON.stringify(record)}`);
                    
                    firstEntry = false;
                    validatedCount++;
                } else {
                    mismatchCount++;
                    // Optional: log mismatch every 100 occurrences to avoid stdout flooding
                    if (mismatchCount % 100 === 0) {
                        console.log(`Log: ${mismatchCount} mismatches found so far...`);
                    }
                }
            }

            totalProcessed++;
            if (totalProcessed % 1000 === 0) {
                console.log(`Processed ${totalProcessed} files... (Heap: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB)`);
                
                // Allow GC to run more effectively by breaking the loop execution slightly
                await new Promise(resolve => setImmediate(resolve));
            }
        }

        writeStream.write('\n}');
        writeStream.end();

        writeStream.on('finish', () => {
            console.log('\n--- Extraction Summary ---');
            console.log(`Total files processed: ${totalProcessed}`);
            console.log(`Successfully validated and mapped: ${validatedCount}`);
            console.log(`Mismatches found (not mapped): ${mismatchCount}`);
            console.log(`Mapping saved to ${MAPPING_FILE}`);
        });

    } catch (error) {
        console.error('Error during extraction:', error);
        if (writeStream) writeStream.end();
    }
}

extractImages();
