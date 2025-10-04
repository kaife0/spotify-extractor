const ExcelJS = require('exceljs');
const path = require('path');

/**
 * Excel export functionality for Spotify catalog and unclaimed works cross-reference results
 */

/**
 * Creates and saves an Excel workbook with artist catalog and match results
 * 
 * @param {Array} artistTracks - Complete artist catalog from Spotify
 * @param {Array} matchedTracks - Tracks that matched unclaimed ISRCs
 * @param {Object} statistics - Cross-reference statistics
 * @param {Object} analysis - Detailed analysis of matches
 * @param {string} artistName - Name of the artist
 * @param {string} outputPath - Path where to save the Excel file
 * @returns {Promise<string>} Path to the created Excel file
 */
async function exportToExcel(artistTracks, matchedTracks, statistics, analysis, artistName, outputPath = null) {
  try {
    console.log('\n=== Creating Excel Report ===');
    
    // Generate filename if not provided
    if (!outputPath) {
      const sanitizedArtistName = sanitizeFilename(artistName);
      const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      outputPath = `${sanitizedArtistName}_Unclaimed_CrossReference_${timestamp}.xlsx`;
    }
    
    // Create workbook
    const workbook = new ExcelJS.Workbook();
    
    // Set workbook properties
    workbook.creator = 'Spotify Unclaimed Works Extractor';
    workbook.lastModifiedBy = 'Spotify Unclaimed Works Extractor';
    workbook.created = new Date();
    workbook.modified = new Date();
    
    // Create sheets
    await createArtistCatalogSheet(workbook, artistTracks, artistName);
    await createMatchesSheet(workbook, matchedTracks, artistName);
    await createSummarySheet(workbook, statistics, analysis, artistName);
    await createNotesSheet(workbook, artistName);
    
    // Save workbook
    await workbook.xlsx.writeFile(outputPath);
    
    console.log(`✅ Excel report saved: ${path.resolve(outputPath)}`);
    console.log(`File size: ${await getFileSize(outputPath)} KB`);
    
    return outputPath;
    
  } catch (error) {
    console.error('Error creating Excel report:', error.message);
    throw error;
  }
}

/**
 * Creates the Artist Catalog sheet with all Spotify tracks
 */
async function createArtistCatalogSheet(workbook, artistTracks, artistName) {
  const worksheet = workbook.addWorksheet('Artist Catalog');
  
  // Define columns
  worksheet.columns = [
    { header: 'Track Name', key: 'trackName', width: 40 },
    { header: 'Album Name', key: 'albumName', width: 40 },
    { header: 'Release Date', key: 'releaseDate', width: 15 },
    { header: 'ISRC', key: 'isrc', width: 18 },
    { header: 'Duration (ms)', key: 'duration', width: 15 },
    { header: 'Popularity', key: 'popularity', width: 12 },
    { header: 'Track Number', key: 'trackNumber', width: 12 },
    { header: 'Explicit', key: 'explicit', width: 10 },
    { header: 'Track ID', key: 'trackId', width: 25 }
  ];
  
  // Style header row
  styleHeaderRow(worksheet, 1);
  
  // Add data rows
  artistTracks.forEach((track) => {
    worksheet.addRow({
      trackName: track.trackName || '',
      albumName: track.albumName || '',
      releaseDate: track.releaseDate || '',
      isrc: track.isrc || '',
      duration: track.duration || 0,
      popularity: track.popularity || 0,
      trackNumber: track.trackNumber || 0,
      explicit: track.explicit ? 'Yes' : 'No',
      trackId: track.trackId || ''
    });
  });
  
  // Add summary at the top
  worksheet.insertRow(1, {});
  const summaryRow = worksheet.insertRow(1, {
    trackName: `${artistName} - Complete Spotify Catalog`,
    albumName: `Total Tracks: ${artistTracks.length}`,
    releaseDate: `Generated: ${new Date().toLocaleDateString()}`
  });
  styleSummaryRow(summaryRow);
  
  // Add empty row for separation
  worksheet.insertRow(2, {});
  
  // Auto-filter
  worksheet.autoFilter = {
    from: 'A3',
    to: `I${artistTracks.length + 3}`
  };
  
  // Freeze header row
  worksheet.views = [{ state: 'frozen', ySplit: 3 }];
}

/**
 * Creates the Matches sheet with tracks that have unclaimed ISRCs
 */
async function createMatchesSheet(workbook, matchedTracks, artistName) {
  const worksheet = workbook.addWorksheet('Unclaimed Matches');
  
  // Define columns (same as catalog but with additional match info)
  worksheet.columns = [
    { header: 'Track Name', key: 'trackName', width: 40 },
    { header: 'Album Name', key: 'albumName', width: 40 },
    { header: 'Release Date', key: 'releaseDate', width: 15 },
    { header: 'ISRC', key: 'isrc', width: 18 },
    { header: 'Duration (ms)', key: 'duration', width: 15 },
    { header: 'Popularity', key: 'popularity', width: 12 },
    { header: 'Track Number', key: 'trackNumber', width: 12 },
    { header: 'Explicit', key: 'explicit', width: 10 },
    { header: 'Match Status', key: 'matchStatus', width: 15 },
    { header: 'Track ID', key: 'trackId', width: 25 }
  ];
  
  // Style header row
  styleHeaderRow(worksheet, 1);
  
  // Add data rows
  matchedTracks.forEach((track) => {
    const row = worksheet.addRow({
      trackName: track.trackName || '',
      albumName: track.albumName || '',
      releaseDate: track.releaseDate || '',
      isrc: track.isrc || '',
      duration: track.duration || 0,
      popularity: track.popularity || 0,
      trackNumber: track.trackNumber || 0,
      explicit: track.explicit ? 'Yes' : 'No',
      matchStatus: 'UNCLAIMED',
      trackId: track.trackId || ''
    });
    
    // Highlight matched rows
    row.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFE6E6' }
    };
  });
  
  // Add summary at the top
  worksheet.insertRow(1, {});
  const summaryRow = worksheet.insertRow(1, {
    trackName: `${artistName} - Tracks with Unclaimed Rights`,
    albumName: `Matched Tracks: ${matchedTracks.length}`,
    releaseDate: `Generated: ${new Date().toLocaleDateString()}`
  });
  styleSummaryRow(summaryRow);
  
  // Add empty row for separation
  worksheet.insertRow(2, {});
  
  // Auto-filter
  if (matchedTracks.length > 0) {
    worksheet.autoFilter = {
      from: 'A3',
      to: `J${matchedTracks.length + 3}`
    };
  }
  
  // Freeze header row
  worksheet.views = [{ state: 'frozen', ySplit: 3 }];
}

/**
 * Creates the Summary sheet with statistics and analysis
 */
async function createSummarySheet(workbook, statistics, analysis, artistName) {
  const worksheet = workbook.addWorksheet('Summary & Analysis');
  
  let currentRow = 1;
  
  // Title
  const titleRow = worksheet.getRow(currentRow);
  titleRow.getCell(1).value = `${artistName} - Unclaimed Rights Analysis`;
  titleRow.getCell(1).font = { size: 16, bold: true };
  titleRow.getCell(1).alignment = { horizontal: 'center' };
  worksheet.mergeCells(`A${currentRow}:E${currentRow}`);
  currentRow += 2;
  
  // Overall Statistics
  worksheet.getRow(currentRow).getCell(1).value = 'OVERALL STATISTICS';
  worksheet.getRow(currentRow).getCell(1).font = { size: 14, bold: true };
  currentRow++;
  
  const stats = [
    ['Total Spotify Tracks:', statistics.totalSpotifyTracks],
    ['Tracks with Unclaimed Rights:', statistics.matchedTracks],
    ['Match Percentage:', `${statistics.matchPercentage}%`],
    ['Tracks Without Matches:', statistics.unmatchedTracks],
    ['Total Unclaimed ISRCs in Database:', statistics.totalUnclaimedISRCs],
    ['Unique ISRCs Matched:', statistics.uniqueMatchedISRCs]
  ];
  
  stats.forEach(([label, value]) => {
    const row = worksheet.getRow(currentRow);
    row.getCell(1).value = label;
    row.getCell(2).value = value;
    row.getCell(1).font = { bold: true };
    currentRow++;
  });
  
  currentRow += 2;
  
  // Analysis by Year
  if (analysis.byYear.size > 0) {
    worksheet.getRow(currentRow).getCell(1).value = 'MATCHES BY RELEASE YEAR';
    worksheet.getRow(currentRow).getCell(1).font = { size: 14, bold: true };
    currentRow++;
    
    // Sort years and display
    const sortedYears = Array.from(analysis.byYear.entries()).sort((a, b) => a[0] - b[0]);
    sortedYears.forEach(([year, count]) => {
      const row = worksheet.getRow(currentRow);
      row.getCell(1).value = year;
      row.getCell(2).value = count;
      currentRow++;
    });
    
    currentRow += 2;
  }
  
  // Analysis by Decade
  if (analysis.byDecade.size > 0) {
    worksheet.getRow(currentRow).getCell(1).value = 'MATCHES BY DECADE';
    worksheet.getRow(currentRow).getCell(1).font = { size: 14, bold: true };
    currentRow++;
    
    const sortedDecades = Array.from(analysis.byDecade.entries()).sort();
    sortedDecades.forEach(([decade, count]) => {
      const row = worksheet.getRow(currentRow);
      row.getCell(1).value = decade;
      row.getCell(2).value = count;
      currentRow++;
    });
    
    currentRow += 2;
  }
  
  // Key Findings
  worksheet.getRow(currentRow).getCell(1).value = 'KEY FINDINGS';
  worksheet.getRow(currentRow).getCell(1).font = { size: 14, bold: true };
  currentRow++;
  
  const findings = [];
  
  if (analysis.oldestMatch) {
    findings.push(`Oldest unclaimed track: "${analysis.oldestMatch.trackName}" (${analysis.oldestMatch.releaseDate})`);
  }
  
  if (analysis.newestMatch) {
    findings.push(`Newest unclaimed track: "${analysis.newestMatch.trackName}" (${analysis.newestMatch.releaseDate})`);
  }
  
  if (analysis.averagePopularity > 0) {
    findings.push(`Average popularity of unclaimed tracks: ${analysis.averagePopularity}/100`);
  }
  
  findings.forEach(finding => {
    const row = worksheet.getRow(currentRow);
    row.getCell(1).value = '•';
    row.getCell(2).value = finding;
    currentRow++;
  });
  
  // Set column widths
  worksheet.getColumn(1).width = 30;
  worksheet.getColumn(2).width = 50;
}

/**
 * Creates the Notes sheet with methodology and instructions
 */
async function createNotesSheet(workbook, artistName) {
  const worksheet = workbook.addWorksheet('Notes & Methodology');
  
  const content = [
    { text: 'SPOTIFY UNCLAIMED WORKS ANALYSIS', style: { font: { size: 16, bold: true } } },
    { text: '' },
    { text: 'METHODOLOGY:', style: { font: { size: 14, bold: true } } },
    { text: '1. Retrieved complete Spotify catalog for the specified artist' },
    { text: '2. Extracted ISRC codes from all tracks in the artist\'s discography' },
    { text: '3. Cross-referenced these ISRCs with the unclaimed musical works database' },
    { text: '4. Identified tracks where the artist\'s works appear in unclaimed rights' },
    { text: '' },
    { text: 'DATA SOURCES:', style: { font: { size: 14, bold: true } } },
    { text: '• Spotify Web API - Artist catalog and track metadata' },
    { text: '• Unclaimed Musical Work Rights Shares dataset (TSV file)' },
    { text: '' },
    { text: 'SHEET DESCRIPTIONS:', style: { font: { size: 14, bold: true } } },
    { text: '• Artist Catalog: Complete discography from Spotify with ISRCs' },
    { text: '• Unclaimed Matches: Tracks that match unclaimed works in the database' },
    { text: '• Summary & Analysis: Statistical overview and key findings' },
    { text: '• Notes & Methodology: This explanatory sheet' },
    { text: '' },
    { text: 'IMPORTANT NOTES:', style: { font: { size: 14, bold: true } } },
    { text: '• Matches indicate potential unclaimed rights, not confirmed ownership' },
    { text: '• Further legal review may be required for any matched works' },
    { text: '• ISRC codes are used as the primary matching identifier' },
    { text: '• Duplicate tracks across albums/compilations have been deduplicated' },
    { text: '' },
    { text: `GENERATED: ${new Date().toLocaleString()}`, style: { font: { italic: true } } },
    { text: `ARTIST: ${artistName}`, style: { font: { italic: true } } }
  ];
  
  content.forEach((item, index) => {
    const row = worksheet.getRow(index + 1);
    row.getCell(1).value = item.text;
    
    if (item.style) {
      Object.assign(row.getCell(1), item.style);
    }
  });
  
  // Set column width
  worksheet.getColumn(1).width = 80;
}

/**
 * Styling functions for Excel sheets
 */
function styleHeaderRow(worksheet, rowNumber) {
  const row = worksheet.getRow(rowNumber);
  row.font = { bold: true };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF366092' }
  };
  row.font = { color: { argb: 'FFFFFFFF' }, bold: true };
  row.alignment = { horizontal: 'center' };
}

function styleAlternateRow(row) {
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8F9FA' }
  };
}

function styleMatchedRow(row) {
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFFE6E6' } // Light red background
  };
}

function styleSummaryRow(row) {
  row.font = { bold: true, size: 12 };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE8F4FD' }
  };
}

/**
 * Utility functions
 */
function sanitizeFilename(filename) {
  return filename.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

async function getFileSize(filePath) {
  const fs = require('fs').promises;
  try {
    const stats = await fs.stat(filePath);
    return Math.round(stats.size / 1024);
  } catch {
    return 'Unknown';
  }
}

module.exports = {
  exportToExcel
};