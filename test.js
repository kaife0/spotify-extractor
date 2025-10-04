#!/usr/bin/env node

/**
 * Quick Test Script for Spotify Unclaimed Works Extractor
 * 
 * This script runs a quick test to verify everything is working
 */

const { main } = require('./index.js');

console.log('🧪 QUICK TEST - Spotify Extractor');
console.log('==================================');
console.log('Running test with The Weeknd...\n');

// Override process.argv to simulate command line arguments
process.argv = ['node', 'test.js']; // No additional arguments = use defaults

main().then(() => {
  console.log('\n✅ Test completed successfully!');
  console.log('Check the generated Excel file in the current directory.');
}).catch((error) => {
  console.log('\n❌ Test failed:', error.message);
  
  if (error.message.includes('token')) {
    console.log('\n💡 Token might be expired. Update the token in index.js');
    console.log('   Get new token: https://developer.spotify.com/console/get-search-item/');
  }
  
  if (error.message.includes('TSV') || error.message.includes('file')) {
    console.log('\n💡 TSV file issue - the app will create a sample file automatically');
  }
});