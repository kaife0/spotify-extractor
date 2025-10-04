/**
 * Cross-reference module for matching Spotify tracks with unclaimed musical work rights
 */

/**
 * Cross-references Spotify tracks with unclaimed ISRC codes
 * 
 * @param {Array} artistTracks - Array of track objects from Spotify
 * @param {Set} unclaimedISRCs - Set of ISRC codes from unclaimed works
 * @returns {Object} Object containing matched tracks and statistics
 */
function findUnclaimedTracks(artistTracks, unclaimedISRCs) {
  console.log('\n=== Cross-referencing ISRCs ===');
  console.log(`Spotify tracks to check: ${artistTracks.length}`);
  console.log(`Unclaimed ISRCs in dataset: ${unclaimedISRCs.size}`);
  
  const matchedTracks = [];
  const unmatchedTracks = [];
  const matchedISRCs = new Set();
  
  // Process each track from the artist's catalog
  for (const track of artistTracks) {
    if (!track.isrc) {
      console.warn(`Track "${track.trackName}" has no ISRC code`);
      unmatchedTracks.push(track);
      continue;
    }
    
    // Normalize ISRC for comparison (uppercase, no special characters)
    const normalizedISRC = normalizeISRC(track.isrc);
    
    // Check if this ISRC exists in unclaimed works
    if (unclaimedISRCs.has(normalizedISRC)) {
      matchedTracks.push({
        ...track,
        normalizedISRC
      });
      matchedISRCs.add(normalizedISRC);
      
      console.log(`✓ MATCH: "${track.trackName}" - ISRC: ${track.isrc}`);
    } else {
      unmatchedTracks.push(track);
    }
  }
  
  // Calculate statistics
  const statistics = {
    totalSpotifyTracks: artistTracks.length,
    totalUnclaimedISRCs: unclaimedISRCs.size,
    matchedTracks: matchedTracks.length,
    unmatchedTracks: unmatchedTracks.length,
    uniqueMatchedISRCs: matchedISRCs.size,
    matchPercentage: ((matchedTracks.length / artistTracks.length) * 100).toFixed(2)
  };
  
  console.log('\n=== Cross-reference Results ===');
  console.log(`Total matches found: ${statistics.matchedTracks}`);
  console.log(`Match percentage: ${statistics.matchPercentage}%`);
  console.log(`Unique ISRCs matched: ${statistics.uniqueMatchedISRCs}`);
  
  return {
    matchedTracks,
    unmatchedTracks,
    matchedISRCs,
    statistics
  };
}

/**
 * Normalizes ISRC codes for consistent comparison
 * 
 * @param {string} isrc - Raw ISRC code
 * @returns {string} Normalized ISRC code
 */
function normalizeISRC(isrc) {
  if (!isrc || typeof isrc !== 'string') {
    return '';
  }
  
  // Remove dashes, spaces, and convert to uppercase
  return isrc.replace(/[-\s]/g, '').toUpperCase().trim();
}

/**
 * Validates and analyzes ISRC data quality
 * 
 * @param {Array} tracks - Array of track objects
 * @returns {Object} Data quality report
 */
function analyzeISRCQuality(tracks) {
  const report = {
    totalTracks: tracks.length,
    tracksWithISRC: 0,
    tracksWithoutISRC: 0,
    validISRCFormat: 0,
    invalidISRCFormat: 0,
    duplicateISRCs: 0,
    uniqueISRCs: 0
  };
  
  const seenISRCs = new Map(); // Map to track ISRC occurrences
  
  for (const track of tracks) {
    if (!track.isrc) {
      report.tracksWithoutISRC++;
      continue;
    }
    
    report.tracksWithISRC++;
    
    // Validate ISRC format
    const normalizedISRC = normalizeISRC(track.isrc);
    if (isValidISRCFormat(normalizedISRC)) {
      report.validISRCFormat++;
    } else {
      report.invalidISRCFormat++;
      console.warn(`Invalid ISRC format: ${track.isrc} for track "${track.trackName}"`);
    }
    
    // Track duplicates
    if (seenISRCs.has(normalizedISRC)) {
      const existingTrack = seenISRCs.get(normalizedISRC);
      console.warn(`Duplicate ISRC ${track.isrc}:`);
      console.warn(`  - First: "${existingTrack.trackName}" (${existingTrack.albumName})`);
      console.warn(`  - Duplicate: "${track.trackName}" (${track.albumName})`);
      report.duplicateISRCs++;
    } else {
      seenISRCs.set(normalizedISRC, track);
    }
  }
  
  report.uniqueISRCs = seenISRCs.size;
  
  return report;
}

/**
 * Basic ISRC format validation
 * ISRC format: 12 characters - 2 country code + 3 registrant + 2 year + 5 designation
 * 
 * @param {string} isrc - Normalized ISRC code
 * @returns {boolean} Whether the ISRC format is valid
 */
function isValidISRCFormat(isrc) {
  if (!isrc || isrc.length !== 12) {
    return false;
  }
  
  // Pattern: 2 letters + 3 alphanumeric + 2 digits + 5 digits
  const isrcPattern = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/;
  return isrcPattern.test(isrc);
}

/**
 * Groups matched tracks by various criteria for analysis
 * 
 * @param {Array} matchedTracks - Array of matched track objects
 * @returns {Object} Grouped analysis results
 */
function analyzeMatches(matchedTracks) {
  const analysis = {
    byAlbum: new Map(),
    byYear: new Map(),
    byDecade: new Map(),
    oldestMatch: null,
    newestMatch: null,
    averagePopularity: 0
  };
  
  let totalPopularity = 0;
  let validPopularityCount = 0;
  
  for (const track of matchedTracks) {
    // Group by album
    const albumKey = `${track.albumName} (${track.releaseDate})`;
    if (!analysis.byAlbum.has(albumKey)) {
      analysis.byAlbum.set(albumKey, []);
    }
    analysis.byAlbum.get(albumKey).push(track);
    
    // Group by year
    const year = track.releaseDate ? track.releaseDate.substring(0, 4) : 'Unknown';
    if (!analysis.byYear.has(year)) {
      analysis.byYear.set(year, 0);
    }
    analysis.byYear.set(year, analysis.byYear.get(year) + 1);
    
    // Group by decade
    if (year !== 'Unknown') {
      const decade = `${Math.floor(parseInt(year) / 10) * 10}s`;
      if (!analysis.byDecade.has(decade)) {
        analysis.byDecade.set(decade, 0);
      }
      analysis.byDecade.set(decade, analysis.byDecade.get(decade) + 1);
    }
    
    // Track oldest and newest
    if (track.releaseDate) {
      if (!analysis.oldestMatch || track.releaseDate < analysis.oldestMatch.releaseDate) {
        analysis.oldestMatch = track;
      }
      if (!analysis.newestMatch || track.releaseDate > analysis.newestMatch.releaseDate) {
        analysis.newestMatch = track;
      }
    }
    
    // Calculate average popularity
    if (track.popularity !== undefined && track.popularity !== null) {
      totalPopularity += track.popularity;
      validPopularityCount++;
    }
  }
  
  if (validPopularityCount > 0) {
    analysis.averagePopularity = (totalPopularity / validPopularityCount).toFixed(1);
  }
  
  return analysis;
}

module.exports = {
  findUnclaimedTracks,
  normalizeISRC,
  analyzeISRCQuality,
  analyzeMatches,
  isValidISRCFormat
};