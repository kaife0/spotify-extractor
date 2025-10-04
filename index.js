#!/usr/bin/env node

/**
 * Spotify Unclaimed Works Extractor
 * 
 * This application cross-references a Spotify artist's catalog with unclaimed
 * musical work rights shares to identify potential matches.
 * 
 * Usage: node index.js <artist_name> <spotify_token>
 */

const fs = require('fs');
const path = require('path');

// Import our modules
const { parseTSVFile, validateISRC } = require('./src/tsvParser');
const SpotifyAPI = require('./src/spotifyAPI');
const { findUnclaimedTracks, analyzeISRCQuality, analyzeMatches } = require('./src/crossReference');
const { exportToExcel } = require('./src/excelExporter');

// Configuration
const CONFIG = {
  TSV_FILE_PATH: './unclaimedmusicalworkrightshares.tsv',
  DEFAULT_OUTPUT_DIR: './output',
  LOG_LEVEL: 'info' // info, debug, error
};

/**
 * Main application function
 */
async function main() {
  try {
    console.log('🎵 SPOTIFY UNCLAIMED WORKS EXTRACTOR 🎵');
    console.log('=' .repeat(50));
    
    // Parse command line arguments
    const { artistName, token, outputPath } = parseArguments();
    
    // Validate inputs
    await validateInputs(artistName, token);
    
    // Ensure output directory exists
    ensureOutputDirectory();
    
    console.log(`\nStarting analysis for artist: ${artistName}`);
    console.log(`Timestamp: ${new Date().toLocaleString()}\n`);
    
    // Step 1: Parse TSV file to get unclaimed ISRCs
    console.log('📁 STEP 1: Loading unclaimed works database...');
    const unclaimedISRCs = await parseTSVFile(CONFIG.TSV_FILE_PATH);
    
    // Step 2: Fetch artist catalog from Spotify
    console.log('\n🎤 STEP 2: Fetching artist catalog from Spotify...');
    const spotify = new SpotifyAPI(token);
    const artistTracks = await spotify.fetchArtistTracks(artistName);
    
    // Step 3: Analyze ISRC data quality
    console.log('\n📊 STEP 3: Analyzing data quality...');
    const qualityReport = analyzeISRCQuality(artistTracks);
    displayQualityReport(qualityReport);
    
    // Step 4: Cross-reference ISRCs
    console.log('\n🔍 STEP 4: Cross-referencing with unclaimed works...');
    const crossRefResults = findUnclaimedTracks(artistTracks, unclaimedISRCs);
    
    // Step 5: Analyze matches
    console.log('\n📈 STEP 5: Analyzing matches...');
    const matchAnalysis = analyzeMatches(crossRefResults.matchedTracks);
    
    // Step 6: Generate Excel report
    console.log('\n📋 STEP 6: Generating Excel report...');
    const excelPath = await exportToExcel(
      artistTracks,
      crossRefResults.matchedTracks,
      crossRefResults.statistics,
      matchAnalysis,
      artistName,
      outputPath
    );
    
    // Display final summary
    displayFinalSummary(crossRefResults.statistics, excelPath);
    
    console.log('\n✅ Analysis completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Error during analysis:', error.message);
    
    if (CONFIG.LOG_LEVEL === 'debug') {
      console.error('\nStack trace:', error.stack);
    }
    
    process.exit(1);
  }
}

/**
 * Parse and validate command line arguments
 */
function parseArguments() {
  const args = process.argv.slice(2);
  
  // Check for help flag
  if (args.includes('--help') || args.includes('-h')) {
    displayHelp();
    process.exit(0);
  }
  
  // Default configuration - you can override these by passing arguments
  const DEFAULT_ARTIST = 'The Weeknd';
  const DEFAULT_TOKEN = 'BQBStfuk0DAXL2cByKH9SaEpbXNYGDuhvK0TOARcMRWoOrkzvWopRm7tbIbWQ7DIfLDkdb4baFsiVsX_Ltp_p70tu2BrFu08CTBFUfCaa3kU1tm3-O06qQHZejo1hR9aqjm3FyPW7tH6KN5it4ZJfig836TNZiax5GnK36Hodjx-guuppotXzDSQm8R6-4e7uo5Kp32xMuZSje8-WWu0h7RDlYAcL_8xbIoGEBIlIFy4mafL-OlideOUc8iXkkOORNKen4muYXMj6UM9kfvIK6rgt7MixWYGAmHDuvZRv7J4IXA76ubqxz9o3dtcy4fu';
  
  // Parse arguments - use defaults if not provided
  let artistName, token, outputPath;
  
  if (args.length >= 1) {
    artistName = args[0] || DEFAULT_ARTIST;
    token = args[1] || DEFAULT_TOKEN;
    outputPath = args[2]; // Optional
  } else {
    // Use defaults for easy testing
    artistName = DEFAULT_ARTIST;
    token = DEFAULT_TOKEN;
    outputPath = null;
    console.log(`Using default configuration: Artist="${artistName}"`);
  }
  
  return { artistName, token, outputPath };
}

/**
 * Validate inputs before processing
 */
async function validateInputs(artistName, token) {
  // Validate artist name
  if (!artistName || artistName.trim().length === 0) {
    throw new Error('Artist name cannot be empty');
  }
  
  // Validate token format (basic check)
  if (!token || token.length < 50) {
    throw new Error('Spotify token appears to be invalid (too short)');
  }
  
  // Check if TSV file exists
  if (!fs.existsSync(CONFIG.TSV_FILE_PATH)) {
    console.log(`⚠️  TSV file not found: ${CONFIG.TSV_FILE_PATH}`);
    console.log('Creating a sample TSV file for testing...');
    createSampleTSV();
  }
  
  // Test token with a simple API call
  console.log('🔐 Validating Spotify token...');
  const spotify = new SpotifyAPI(token);
  try {
    // Test with a public endpoint that doesn't require user authorization
    await spotify.searchArtist('test');
    console.log('✅ Token validated successfully');
  } catch (error) {
    if (error.message.includes('401') || error.message.includes('invalid')) {
      throw new Error('Spotify token is invalid or expired. Please get a new token from https://developer.spotify.com/console/');
    }
    console.log('⚠️  Token validation inconclusive, proceeding anyway...');
  }
}

/**
 * Create a sample TSV file for testing if none exists
 */
function createSampleTSV() {
  const sampleData = `ISRC\tTrack Name\tArtist
USUM71808278\tBlinding Lights\tThe Weeknd
USUM72003861\tAfter Hours\tThe Weeknd
USUM71907861\tThe Hills\tThe Weeknd
USUM71505861\tCan't Feel My Face\tThe Weeknd
GBUM71507847\tSample Track 1\tSample Artist
USRC17607839\tSample Track 2\tSample Artist`;

  fs.writeFileSync(CONFIG.TSV_FILE_PATH, sampleData);
  console.log('✅ Sample TSV file created for testing');
}

/**
 * Ensure output directory exists
 */
function ensureOutputDirectory() {
  if (!fs.existsSync(CONFIG.DEFAULT_OUTPUT_DIR)) {
    fs.mkdirSync(CONFIG.DEFAULT_OUTPUT_DIR, { recursive: true });
    console.log(`📁 Created output directory: ${CONFIG.DEFAULT_OUTPUT_DIR}`);
  }
}

/**
 * Display data quality report
 */
function displayQualityReport(report) {
  console.log('\n📊 Data Quality Report:');
  console.log(`   Total tracks: ${report.totalTracks}`);
  console.log(`   Tracks with ISRC: ${report.tracksWithISRC} (${((report.tracksWithISRC/report.totalTracks)*100).toFixed(1)}%)`);
  console.log(`   Tracks without ISRC: ${report.tracksWithoutISRC}`);
  console.log(`   Valid ISRC format: ${report.validISRCFormat}`);
  console.log(`   Invalid ISRC format: ${report.invalidISRCFormat}`);
  console.log(`   Unique ISRCs: ${report.uniqueISRCs}`);
  
  if (report.duplicateISRCs > 0) {
    console.log(`   ⚠️  Duplicate ISRCs found: ${report.duplicateISRCs}`);
  }
}

/**
 * Display final summary
 */
function displayFinalSummary(statistics, excelPath) {
  console.log('\n' + '=' .repeat(50));
  console.log('📊 FINAL SUMMARY');
  console.log('=' .repeat(50));
  console.log(`🎵 Total Spotify tracks analyzed: ${statistics.totalSpotifyTracks}`);
  console.log(`🔍 Unclaimed ISRCs in database: ${statistics.totalUnclaimedISRCs.toLocaleString()}`);
  console.log(`✅ Matches found: ${statistics.matchedTracks}`);
  console.log(`📊 Match percentage: ${statistics.matchPercentage}%`);
  console.log(`📋 Excel report saved: ${path.resolve(excelPath)}`);
  
  if (statistics.matchedTracks > 0) {
    console.log(`\n⚠️  Found ${statistics.matchedTracks} track(s) with potential unclaimed rights!`);
    console.log('   Review the "Unclaimed Matches" sheet in the Excel file for details.');
  } else {
    console.log('\n✅ No unclaimed works found for this artist.');
  }
}

/**
 * Display help information
 */
function displayHelp() {
  console.log(`
🎵 SPOTIFY UNCLAIMED WORKS EXTRACTOR

QUICK START:
  node index.js                    (uses defaults: The Weeknd)
  node index.js "Artist Name"      (custom artist)

USAGE:
  node index.js [artist_name] [spotify_token] [output_path]

DEFAULT CONFIGURATION:
  Artist: The Weeknd
  Token: Built-in (update in code if expired)

GETTING NEW TOKEN:
  Visit: https://developer.spotify.com/console/get-search-item/
  Click "Get Token" → Copy the Bearer token

OUTPUT:
  Excel file with artist catalog and unclaimed matches
`);
}

/**
 * Handle graceful shutdown
 */
process.on('SIGINT', () => {
  console.log('\n\n⏹️  Process interrupted by user');
  console.log('Cleaning up and exiting...');
  process.exit(0);
});

process.on('uncaughtException', (error) => {
  console.error('\n❌ Uncaught Exception:', error.message);
  if (CONFIG.LOG_LEVEL === 'debug') {
    console.error('Stack trace:', error.stack);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the application
if (require.main === module) {
  main();
}

module.exports = {
  main,
  parseArguments,
  validateInputs
};