const https = require('https');
const fs = require('fs');
const path = require('path');

// Create uploads/players directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'public', 'uploads', 'players');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('Created directory:', uploadsDir);
}

// Player names and their corresponding image URLs (using placeholder cricket images)
// Note: These are placeholder URLs. In production, you'd use actual player photos.
const playerImages = {
    'Virat Kohli': 'https://picsum.photos/seed/virat-kohli/400/400',
    'Rohit Sharma': 'https://picsum.photos/seed/rohit-sharma/400/400',
    'Jasprit Bumrah': 'https://picsum.photos/seed/jasprit-bumrah/400/400',
    'MS Dhoni': 'https://picsum.photos/seed/ms-dhoni/400/400',
    'Hardik Pandya': 'https://picsum.photos/seed/hardik-pandya/400/400',
    'Ravindra Jadeja': 'https://picsum.photos/seed/ravindra-jadeja/400/400',
    'KL Rahul': 'https://picsum.photos/seed/kl-rahul/400/400',
    'Shubman Gill': 'https://picsum.photos/seed/shubman-gill/400/400',
    'Shreyas Iyer': 'https://picsum.photos/seed/shreyas-iyer/400/400',
    'Rishabh Pant': 'https://picsum.photos/seed/rishabh-pant/400/400',
    'Suryakumar Yadav': 'https://picsum.photos/seed/suryakumar-yadav/400/400',
    'Mohammed Shami': 'https://picsum.photos/seed/mohammed-shami/400/400',
    'Mohammed Siraj': 'https://picsum.photos/seed/mohammed-siraj/400/400',
    'Ishan Kishan': 'https://picsum.photos/seed/ishan-kishan/400/400',
    'Yuzvendra Chahal': 'https://picsum.photos/seed/yuzvendra-chahal/400/400',
    'Kuldeep Yadav': 'https://picsum.photos/seed/kuldeep-yadav/400/400',
    'Axar Patel': 'https://picsum.photos/seed/axar-patel/400/400',
    'Sanju Samson': 'https://picsum.photos/seed/sanju-samson/400/400',
    'Ravichandran Ashwin': 'https://picsum.photos/seed/ravichandran-ashwin/400/400',
    'Shikhar Dhawan': 'https://picsum.photos/seed/shikhar-dhawan/400/400',
    'Bhuvneshwar Kumar': 'https://picsum.photos/seed/bhuvneshwar-kumar/400/400',
    'Arshdeep Singh': 'https://picsum.photos/seed/arshdeep-singh/400/400',
    'Ruturaj Gaikwad': 'https://picsum.photos/seed/ruturaj-gaikwad/400/400',
    'Yashasvi Jaiswal': 'https://picsum.photos/seed/yashasvi-jaiswal/400/400',
    'Rinku Singh': 'https://picsum.photos/seed/rinku-singh/400/400'
};

// Function to download image
function downloadImage(url, filepath) {
    return new Promise((resolve, reject) => {
        https.get(url, (response) => {
            if (response.statusCode === 200) {
                const fileStream = fs.createWriteStream(filepath);
                response.pipe(fileStream);
                fileStream.on('finish', () => {
                    fileStream.close();
                    resolve();
                });
                fileStream.on('error', reject);
            } else {
                reject(new Error(`Failed to download: ${response.statusCode}`));
            }
        }).on('error', reject);
    });
}

// Download all images
async function downloadAllImages() {
    console.log('Starting to download player images...\n');

    let successCount = 0;
    let failCount = 0;

    for (const [playerName, imageUrl] of Object.entries(playerImages)) {
        const filename = playerName.toLowerCase().replace(/\s+/g, '-') + '.jpg';
        const filepath = path.join(uploadsDir, filename);

        try {
            await downloadImage(imageUrl, filepath);
            console.log(`✓ Downloaded: ${playerName}`);
            successCount++;
        } catch (error) {
            console.error(`✗ Failed to download ${playerName}:`, error.message);
            failCount++;
        }
    }

    console.log(`\n=== Download Complete ===`);
    console.log(`Success: ${successCount}`);
    console.log(`Failed: ${failCount}`);
    console.log(`Images saved to: ${uploadsDir}`);
}

downloadAllImages().catch(console.error);
