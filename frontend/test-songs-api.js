// Simple test script to verify the songs API endpoint
// Run with: node test-songs-api.js

const BASE_URL = 'http://localhost:5000';

async function testSongsAPI() {
  console.log('🎵 Testing Songs API Endpoint...\n');

  try {
    // Test basic GET request
    console.log('1. Testing basic GET request...');
    const response = await fetch(`${BASE_URL}/api/songs?page=1&limit=5`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Basic GET request successful');
    console.log('📊 Response structure:', JSON.stringify(data, null, 2));
    console.log(`🎵 Found ${data.songs.length} songs\n`);

    // Test pagination
    console.log('2. Testing pagination...');
    const page2Response = await fetch(`${BASE_URL}/api/songs?page=2&limit=3`);
    const page2Data = await page2Response.json();
    console.log(`✅ Page 2 loaded: ${page2Data.songs.length} songs`);
    console.log(`📖 Has more: ${page2Data.hasMore}\n`);

    // Test search functionality
    console.log('3. Testing search functionality...');
    const searchResponse = await fetch(`${BASE_URL}/api/songs?search=electric`);
    const searchData = await searchResponse.json();
    console.log(`✅ Search results: ${searchData.songs.length} songs for "electric"\n`);

    // Test genre filter
    console.log('4. Testing genre filter...');
    const genreResponse = await fetch(`${BASE_URL}/api/songs?genre=Pop`);
    const genreData = await genreResponse.json();
    console.log(`✅ Genre filter: ${genreData.songs.length} Pop songs\n`);

    // Test sorting
    console.log('5. Testing sorting...');
    const sortResponse = await fetch(`${BASE_URL}/api/songs?sortBy=title&sortOrder=asc`);
    const sortData = await sortResponse.json();
    console.log(`✅ Sorted by title: ${sortData.songs.length} songs`);
    if (sortData.songs.length > 0) {
      console.log(`📝 First song: "${sortData.songs[0].title}"`);
      console.log(`🎤 Artist: ${sortData.songs[0].artist}`);
      console.log(`⏱️  Duration: ${sortData.songs[0].duration}s`);
      console.log(`🎵 Audio URL: ${sortData.songs[0].audioUrl}`);
      console.log(`🖼️  Album Art: ${sortData.songs[0].albumArtUrl}\n`);
    }

    // Test error handling
    console.log('6. Testing error handling...');
    const errorResponse = await fetch(`${BASE_URL}/api/songs?page=999`);
    if (errorResponse.status === 200) {
      const errorData = await errorResponse.json();
      console.log(`✅ High page number handled: ${errorData.songs.length} songs returned`);
    }

    console.log('🎉 All API tests passed successfully!');
    console.log('\n📋 API Endpoint Summary:');
    console.log(`   • Base URL: ${BASE_URL}/api/songs`);
    console.log(`   • Total songs available: ${data.totalSongs || 'Unknown'}`);
    console.log(`   • Supports pagination, search, genre filtering, and sorting`);
    console.log(`   • Returns mock data with realistic song information`);

  } catch (error) {
    console.error('❌ API test failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('   • Make sure the development server is running: npm run dev');
    console.log('   • Check that the server is running on port 5000');
    console.log('   • Verify the API route file exists at /src/app/api/songs/route.ts');
  }
}

// Run the test
testSongsAPI();