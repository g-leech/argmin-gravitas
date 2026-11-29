const fs = require('fs');
const path = require('path');

function testBountyClaims() {
  const testData = require(path.join(__dirname, './files/data/community-note-api-test-note.js')).window.YTD.community_note_api_test_note.part0;
  
  if (testData.length === 0) {
    throw new Error("No test data found for bounty claims");
  }
  
  console.log(`✓ Found ${testData.length} test claims in community notes`);
  console.log(`✓ Test claim content: ${testData[0].content}`);
  console.log(`✓ Test claim user: @${testData[0].user.username}`);
}

testBountyClaims();