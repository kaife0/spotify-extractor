# 🎵 Spotify Unclaimed Works Extractor

A Node.js application that cross-references Spotify artist catalogs with unclaimed musical work rights shares to identify potential matches using ISRC codes.

## 📋 Overview

This tool helps identify tracks in an artist's Spotify catalog that may have unclaimed rights in the musical works database. It processes large datasets efficiently and generates comprehensive Excel reports for analysis.

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- Valid Spotify API Bearer token
- Internet connection

### 1. Clone Repository
```bash
git clone https://github.com/kaife0/spotify-extractor.git
cd spotify-extractor
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Download Required Dataset
**Important:** You must download the unclaimed works dataset before running the application.

📥 **Download Link:** https://drive.google.com/file/d/1ZAAgkfhmMaq5r6dfKq4D3qgfBewM0D2x/view?usp=sharing

1. Click the link above
2. Download `unclaimedmusicalworkrightshares.tsv`
3. Place it in the project root directory (same folder as `index.js`)

### 4. Update Spotify Token (if needed)
If the built-in token expires, get a new one:
1. Visit: https://developer.spotify.com/console/get-search-item/
2. Click "Get Token" → Authorize → Copy token
3. Update `DEFAULT_TOKEN` in `index.js` (line 31)

### 5. Run Application
```bash
# Quick test with Drake (built-in example)
npm test

# Default artist (The Weeknd)
npm start

# Custom artist
node index.js "Taylor Swift"

# With custom output path
node index.js "Artist Name" "your_token" "./custom/output.xlsx"
```

## 📊 Sample Results

### Drake Analysis Results:
- **Total Tracks Analyzed:** 355
- **Matches Found:** 178 (50.14%)
- **Processing Time:** ~3 minutes
- **Database Size:** 10.4M unclaimed ISRCs

## 🏗️ Architecture

### Core Components
```
src/
├── tsvParser.js      # Streaming TSV processor (handles 59M+ lines)
├── spotifyAPI.js     # Spotify API client with rate limiting
├── crossReference.js # ISRC matching and analysis logic
└── excelExporter.js  # Professional Excel report generator
```

### Key Optimizations
- **Memory Efficient:** Streams large files instead of loading into memory
- **API Optimized:** Batches requests (50 tracks/call) with smart filtering
- **Fast Lookups:** Uses Set data structure for O(1) ISRC matching
- **Professional Output:** Multi-sheet Excel reports with analysis

## 📈 Output Structure

Generated Excel file contains 4 sheets:

### 1. Artist Catalog
Complete Spotify discography with:
- Track names, albums, release dates
- ISRC codes and metadata
- Duration, popularity, track numbers

### 2. Unclaimed Matches
Tracks found in unclaimed works database:
- Same details as catalog
- Highlighted for easy identification
- Match status indicators

### 3. Summary & Analysis
- Overall statistics and match percentages
- Breakdown by release year/decade
- Key findings and insights

### 4. Notes & Methodology
- Process explanation and data sources
- Important disclaimers
- Technical approach documentation

## ⚡ Performance Features

- **Scalable Processing:** Handles files 100x larger without modification
- **Progress Indicators:** Real-time feedback during processing
- **Error Recovery:** Graceful handling of API limits and bad data
- **Memory Optimized:** ~50MB usage regardless of dataset size

## 🛠️ Available Commands

```bash
npm start          # Run with default artist (The Weeknd)
npm test           # Quick test with Drake
npm run help       # Show help information
node index.js "Artist" "Token" "Output"  # Custom run
```

## 📋 Requirements

### System Requirements
- Node.js 14+
- 100MB free disk space
- Stable internet connection

### API Requirements
- Spotify Developer account
- Valid Bearer token (expires hourly)

### Data Requirements
- `unclaimedmusicalworkrightshares.tsv` file (download required)

## 🔧 Configuration

### Default Settings (in index.js)
```javascript
const DEFAULT_ARTIST = 'The Weeknd';
const DEFAULT_TOKEN = 'your_token_here';
```

### File Paths (in CONFIG)
```javascript
TSV_FILE_PATH: './unclaimedmusicalworkrightshares.tsv'
DEFAULT_OUTPUT_DIR: './output'
```

## 🚨 Important Notes

- **Legal Disclaimer:** Matches indicate potential unclaimed rights, not confirmed ownership
- **Token Expiration:** Spotify tokens expire after 1 hour
- **Rate Limits:** Application includes automatic rate limit handling
- **File Size:** TSV file is ~2GB (too large for Git repositories)
- **Processing Time:** Large catalogs may take 3-10 minutes

## 🐛 Troubleshooting

### Common Issues

**"TSV file not found"**
```
Solution: Download the file from the Google Drive link above
```

**"Token expired/invalid"**
```
Solution: Get new token from Spotify Developer Console
```

**"Network/API errors"**
```
Solution: Check internet connection and try again
```

**"Memory issues"**
```
Solution: Ensure you have enough RAM and close other applications
```

## 📊 Expected Processing Times

- **Small catalog** (50 tracks): 30-60 seconds
- **Medium catalog** (200 tracks): 1-3 minutes
- **Large catalog** (500+ tracks): 3-10 minutes

*Processing time depends on catalog size, API response times, and dataset size*

## 🏆 Success Indicators

Look for these messages:
- ✅ "Token validated successfully"
- ✅ "Extracted X unique ISRC codes"
- ✅ "Found artist: [Artist Name]"
- ✅ "Excel report saved"
- ✅ "Analysis completed successfully"

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Verify all requirements are met
3. Ensure TSV file is properly downloaded
4. Check console output for specific error messages

## 📄 License

MIT License - See LICENSE file for details

---

**Built with:** Node.js, ExcelJS, PapaParse, Node-Fetch  
**Optimized for:** Large-scale data processing and API efficiency  
**Perfect for:** Music industry professionals and rights administrators