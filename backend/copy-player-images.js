const fs = require('fs');
const path = require('path');

// Source directory (generated images)
const sourceDir = 'C:/Users/Diya/.gemini/antigravity/brain/000afc6c-af87-40e6-8cf4-dcc2d442bbc8';
// Destination directory
const destDir = path.join(__dirname, 'public', 'uploads', 'players');

// Create destination directory if it doesn't exist
if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
}

// Mapping of generated images to player names
const imageMappings = [
    { source: 'virat_kohli_1767247036895.png', dest: 'virat-kohli.png' },
    { source: 'rohit_sharma_1767247051741.png', dest: 'rohit-sharma.png' },
    { source: 'jasprit_bumrah_1767247067263.png', dest: 'jasprit-bumrah.png' },
    { source: 'ms_dhoni_1767247082789.png', dest: 'ms-dhoni.png' },
    { source: 'hardik_pandya_1767247099368.png', dest: 'hardik-pandya.png' },
    { source: 'ravindra_jadeja_1767247123731.png', dest: 'ravindra-jadeja.png' }
];

console.log('Copying player images...\n');

let successCount = 0;
let failCount = 0;

imageMappings.forEach(({ source, dest }) => {
    const sourcePath = path.join(sourceDir, source);
    const destPath = path.join(destDir, dest);

    try {
        if (fs.existsSync(sourcePath)) {
            fs.copyFileSync(sourcePath, destPath);
            console.log(`✓ Copied: ${dest}`);
            successCount++;
        } else {
            console.log(`✗ Source not found: ${source}`);
            failCount++;
        }
    } catch (error) {
        console.error(`✗ Failed to copy ${dest}:`, error.message);
        failCount++;
    }
});

console.log(`\n=== Copy Complete ===`);
console.log(`Success: ${successCount}`);
console.log(`Failed: ${failCount}`);
console.log(`Images saved to: ${destDir}`);
