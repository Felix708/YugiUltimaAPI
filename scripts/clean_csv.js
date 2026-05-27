// clean_csv.js - Run ONCE in your project folder
const fs = require('fs');
const csvParser = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

const inputFile = './data/ygo_index_expanded.csv';
const outputFile = './data/ygo_index_expanded_clean.csv';

const rows = [];

// Clean function: remove \r\n\t + extra whitespace
function cleanText(text) {
    if (!text) return '';
    return text
        .replace(/[\r\n\t]+/g, ' ')  // \r\n\t → single space
        .replace(/\s+/g, ' ')        // Multiple spaces → single space
        .trim();                     // Remove leading/trailing spaces
}

fs.createReadStream(inputFile)
    .pipe(csvParser())
    .on('data', (row) => {
        // Clean ALL text fields (adjust column names as needed)
        rows.push({
            ...row,
            name: cleanText(row.name),
            // Add other fields: cleanText(row.attribute), etc.
            // Or clean ALL: Object.keys(row).forEach(key => row[key] = cleanText(row[key]));
        });
    })
    .on('end', () => {
        // Write cleaned CSV
        const csvWriter = createCsvWriter({
            path: outputFile,
            header: Object.keys(rows[0]).map(key => ({ id: key, title: key }))
        });
        
        csvWriter.writeRecords(rows)
            .then(() => console.log(`✅ Cleaned ${rows.length} cards → ${outputFile}`));
    });