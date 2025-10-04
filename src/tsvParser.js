const fs = require('fs');
const Papa = require('papaparse');

/**
 * Parses the TSV file containing unclaimed musical work rights shares
 * and extracts ISRC codes into a Set for efficient lookups
 * 
 * @param {string} filePath - Path to the TSV file
 * @returns {Promise<Set<string>>} Set of ISRC codes from unclaimed works
 */
async function parseTSVFile(filePath = './unclaimedmusicalworkrightshares.tsv') {
  const fs = require('fs');
  const readline = require('readline');
  
  try {
    console.log(`Reading TSV file: ${filePath}`);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`TSV file not found at path: ${filePath}`);
    }
    
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });
    
    const isrcSet = new Set();
    let headerLine = null;
    let isrcColumnIndex = -1;
    let lineCount = 0;
    
    for await (const line of rl) {
      lineCount++;
      
      if (!headerLine) {
        // Process header line
        headerLine = line;
        const headers = line.split('\t').map(h => h.trim());
        
        // Find ISRC column
        isrcColumnIndex = headers.findIndex(header => 
          header.toLowerCase().includes('isrc')
        );
        
        if (isrcColumnIndex === -1) {
          console.warn('Available columns:', headers);
          throw new Error('ISRC column not found in TSV file');
        }
        
        console.log(`Found ISRC column at index ${isrcColumnIndex}: "${headers[isrcColumnIndex]}"`);
        continue;
      }
      
      // Process data lines
      const columns = line.split('\t');
      if (columns.length > isrcColumnIndex) {
        const isrc = columns[isrcColumnIndex]?.trim();
        if (isrc && isrc !== '' && validateISRC(isrc)) {
          isrcSet.add(isrc.toUpperCase());
        }
      }
      
      // Progress indicator for large files
      if (lineCount % 50000 === 0) {
        console.log(`Processed ${lineCount} lines, found ${isrcSet.size} unique ISRCs...`);
      }
    }
    
    console.log(`\nProcessed ${lineCount} total lines`);
    console.log(`Extracted ${isrcSet.size} unique valid ISRC codes`);
    
    // Log sample ISRCs
    const sampleISRCs = Array.from(isrcSet).slice(0, 5);
    console.log('Sample ISRC codes:', sampleISRCs);
    
    return isrcSet;
    
  } catch (error) {
    console.error('Error parsing TSV file:', error.message);
    throw error;
  }
}

/**
 * Validates ISRC format (basic validation)
 * ISRC format: CC-XXX-YY-NNNNN (where CC=country, XXX=registrant, YY=year, NNNNN=designation)
 * 
 * @param {string} isrc - ISRC code to validate
 * @returns {boolean} Whether the ISRC format is valid
 */
function validateISRC(isrc) {
  if (!isrc || typeof isrc !== 'string') return false;
  
  // Remove any dashes and check if it's 12 characters
  const cleanIsrc = isrc.replace(/-/g, '');
  return cleanIsrc.length === 12 && /^[A-Z]{2}[A-Z0-9]{3}\d{2}\d{5}$/i.test(cleanIsrc);
}

module.exports = {
  parseTSVFile,
  validateISRC
};