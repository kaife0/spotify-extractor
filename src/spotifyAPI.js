const fetch = require('node-fetch');

/**
 * Spotify API client for fetching artist catalog data
 */
class SpotifyAPI {
  constructor(token) {
    this.token = token;
    this.baseUrl = 'https://api.spotify.com/v1';
    this.requestDelay = 100; // Delay between requests to avoid rate limiting
  }

  /**
   * Makes a request to the Spotify API with proper headers and error handling
   * 
   * @param {string} endpoint - API endpoint (without base URL)
   * @param {Object} options - Additional fetch options
   * @returns {Promise<Object>} API response data
   */
  async makeRequest(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    
    const requestOptions = {
      method: 'GET',
      ...options,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    try {
      const response = await fetch(url, requestOptions);
      
      if (response.status === 429) {
        // Rate limited - wait and retry
        const retryAfter = response.headers.get('retry-after') || 1;
        console.log(`⏳ Rate limited. Waiting ${retryAfter}s...`);
        await this.sleep(parseInt(retryAfter) * 1000);
        return this.makeRequest(endpoint, options);
      }
      
      if (response.status === 401) {
        throw new Error('Spotify token is invalid or expired. Please get a new token from Spotify Developer Dashboard.');
      }
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API error ${response.status}: ${errorData.error?.message || response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      if (error.message.includes('fetch')) {
        throw new Error('Network error - please check your internet connection');
      }
      throw error;
    }
  }

  /**
   * Utility function to add delay between requests
   * 
   * @param {number} ms - Milliseconds to sleep
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Search for an artist by name
   * 
   * @param {string} artistName - Name of the artist to search for
   * @returns {Promise<Object>} Artist object with id, name, etc.
   */
  async searchArtist(artistName) {
    console.log(`Searching for artist: ${artistName}`);
    
    const encodedName = encodeURIComponent(artistName);
    const endpoint = `/search?q=${encodedName}&type=artist&limit=10`;
    
    const data = await this.makeRequest(endpoint);
    
    if (!data.artists || data.artists.items.length === 0) {
      throw new Error(`Artist "${artistName}" not found`);
    }
    
    // Return the first (most relevant) artist
    const artist = data.artists.items[0];
    console.log(`Found artist: ${artist.name} (ID: ${artist.id})`);
    
    return artist;
  }

  /**
   * Get all albums for an artist with pagination handling
   * 
   * @param {string} artistId - Spotify artist ID
   * @returns {Promise<Array>} Array of album objects
   */
  async getArtistAlbums(artistId) {
    console.log(`Fetching albums for artist ID: ${artistId}`);
    
    let allAlbums = [];
    let nextUrl = `/artists/${artistId}/albums?include_groups=album,single,compilation&market=US&limit=50`;
    
    while (nextUrl) {
      const data = await this.makeRequest(nextUrl.replace(this.baseUrl, ''));
      allAlbums = allAlbums.concat(data.items);
      
      // Handle pagination
      nextUrl = data.next ? data.next.replace(this.baseUrl, '') : null;
      
      console.log(`Fetched ${data.items.length} albums. Total: ${allAlbums.length}`);
      
      // Add delay to avoid rate limiting
      if (nextUrl) {
        await this.sleep(this.requestDelay);
      }
    }
    
    console.log(`Total albums found: ${allAlbums.length}`);
    return allAlbums;
  }

  /**
   * Get all tracks for an album
   * 
   * @param {string} albumId - Spotify album ID
   * @returns {Promise<Array>} Array of track objects with album info
   */
  async getAlbumTracks(albumId, albumInfo) {
    let allTracks = [];
    let nextUrl = `/albums/${albumId}/tracks?market=US&limit=50`;
    
    while (nextUrl) {
      const data = await this.makeRequest(nextUrl.replace(this.baseUrl, ''));
      
      // Add album information to each track
      const tracksWithAlbumInfo = data.items.map(track => ({
        ...track,
        album: albumInfo
      }));
      
      allTracks = allTracks.concat(tracksWithAlbumInfo);
      
      // Handle pagination
      nextUrl = data.next ? data.next.replace(this.baseUrl, '') : null;
      
      // Add delay to avoid rate limiting
      if (nextUrl) {
        await this.sleep(this.requestDelay);
      }
    }
    
    return allTracks;
  }

  /**
   * Get detailed track information including ISRCs for multiple tracks
   * 
   * @param {Array<string>} trackIds - Array of Spotify track IDs (max 50)
   * @returns {Promise<Array>} Array of detailed track objects
   */
  async getTracksDetails(trackIds) {
    if (trackIds.length === 0) return [];
    
    // Spotify allows max 50 tracks per request
    const chunks = [];
    for (let i = 0; i < trackIds.length; i += 50) {
      chunks.push(trackIds.slice(i, i + 50));
    }
    
    let allTrackDetails = [];
    
    for (const chunk of chunks) {
      const idsParam = chunk.join(',');
      const endpoint = `/tracks?ids=${idsParam}&market=US`;
      
      const data = await this.makeRequest(endpoint);
      allTrackDetails = allTrackDetails.concat(data.tracks);
      
      // Add delay between chunk requests
      if (chunks.indexOf(chunk) < chunks.length - 1) {
        await this.sleep(this.requestDelay);
      }
    }
    
    return allTrackDetails;
  }

  /**
   * Fetch complete artist catalog with ISRCs (optimized version)
   * 
   * @param {string} artistName - Name of the artist
   * @returns {Promise<Array>} Array of track objects with ISRC codes
   */
  async fetchArtistTracks(artistName) {
    try {
      console.log(`\n=== Fetching catalog for artist: ${artistName} ===`);
      
      // Step 1: Search for artist
      const artist = await this.searchArtist(artistName);
      
      // Step 2: Get all albums (filter out duplicates and focus on main releases)
      const albums = await this.getArtistAlbums(artist.id);
      
      // Filter albums to reduce duplicates (prioritize albums over singles when they contain same tracks)
      const filteredAlbums = this.filterAlbums(albums);
      console.log(`Filtered to ${filteredAlbums.length} main releases from ${albums.length} total releases`);
      
      // Step 3: Get all tracks from filtered albums
      let allTracks = [];
      let processedAlbums = 0;
      
      for (const album of filteredAlbums) {
        console.log(`Processing: ${album.name} (${processedAlbums + 1}/${filteredAlbums.length})`);
        
        const albumTracks = await this.getAlbumTracks(album.id, album);
        allTracks = allTracks.concat(albumTracks);
        
        processedAlbums++;
        await this.sleep(this.requestDelay);
      }
      
      console.log(`\nTotal tracks found: ${allTracks.length}`);
      
      // Step 4: Get detailed track information with ISRCs (batch processing)
      console.log('Fetching ISRCs...');
      
      const trackIds = allTracks.map(track => track.id);
      const detailedTracks = await this.getTracksDetails(trackIds);
      
      // Step 5: Process and deduplicate
      const catalogTracks = [];
      const seenISRCs = new Set();
      let tracksWithISRC = 0;
      
      for (let i = 0; i < allTracks.length; i++) {
        const track = allTracks[i];
        const detailedTrack = detailedTracks[i];
        
        if (!detailedTrack) continue;
        
        const isrc = detailedTrack.external_ids?.isrc;
        
        if (isrc) {
          tracksWithISRC++;
          
          // Only add unique ISRCs to avoid duplicates
          if (!seenISRCs.has(isrc)) {
            seenISRCs.add(isrc);
            
            catalogTracks.push({
              trackName: track.name.trim(),
              albumName: track.album.name.trim(),
              releaseDate: track.album.release_date,
              isrc: isrc.trim(),
              duration: detailedTrack.duration_ms,
              popularity: detailedTrack.popularity || 0,
              explicit: detailedTrack.explicit || false,
              trackNumber: track.track_number || 0
            });
          }
        }
      }
      
      console.log(`\n=== Results ===`);
      console.log(`Artist: ${artist.name}`);
      console.log(`Albums: ${filteredAlbums.length}`);
      console.log(`Total tracks: ${allTracks.length}`);
      console.log(`Tracks with ISRC: ${tracksWithISRC}`);
      console.log(`Unique tracks: ${catalogTracks.length}`);
      
      return catalogTracks;
      
    } catch (error) {
      console.error('Error fetching artist tracks:', error.message);
      throw error;
    }
  }

  /**
   * Filter albums to reduce duplicates and focus on main releases
   */
  filterAlbums(albums) {
    // Group by album name to identify potential duplicates
    const albumGroups = new Map();
    
    albums.forEach(album => {
      const baseName = album.name.toLowerCase()
        .replace(/\s*\(.*?\)\s*/g, '') // Remove parentheses content
        .replace(/\s*-.*$/g, '')       // Remove dashes and everything after
        .trim();
      
      if (!albumGroups.has(baseName)) {
        albumGroups.set(baseName, []);
      }
      albumGroups.get(baseName).push(album);
    });
    
    // For each group, prefer albums over singles, and newer releases over older
    const filteredAlbums = [];
    
    albumGroups.forEach(group => {
      // Sort by: album type priority, then by release date (newest first)
      group.sort((a, b) => {
        const typeOrder = { album: 1, single: 2, compilation: 3 };
        const aOrder = typeOrder[a.album_type] || 4;
        const bOrder = typeOrder[b.album_type] || 4;
        
        if (aOrder !== bOrder) return aOrder - bOrder;
        return new Date(b.release_date) - new Date(a.release_date);
      });
      
      // Take the best option from each group
      filteredAlbums.push(group[0]);
    });
    
    return filteredAlbums;
  }
}

module.exports = SpotifyAPI;