/* eslint-disable */
const http = require('http');

async function request(path, body) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(JSON.stringify(body))
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
        });

        req.on('error', (e) => reject(e));
        req.write(JSON.stringify(body));
        req.end();
    });
}

async function testChat() {
    console.log('Testing /api/chat...');
    const response = await request('/api/chat', {
        messages: [{ role: 'user', content: 'My name is Akshat and I live in Dubai' }],
        currentResumeData: {}
    });
    console.log('Response:', JSON.stringify(response.body, null, 2));
    if (response.body.updatedData && response.body.updatedData.personalInfo) {
        console.log('✅ /api/chat: Data extraction working');
    } else {
        console.log('❌ /api/chat: Failed to extract data');
    }
}

async function testGenerate() {
    console.log('\nTesting /api/generate...');
    const response = await request('/api/generate', {
        section: 'workHistory',
        content: [{ company: 'Test Co', title: 'Manager', dates: '2020-2022', bullets: ['Managed a team'] }],
        targetJob: { title: 'Project Manager', industry: 'Tech' },
        fullData: {}
    });
    console.log('Response:', JSON.stringify(response.body, null, 2));
    if (response.body.success && response.body.data) {
        console.log('✅ /api/generate: Rewrite working');
    } else {
        console.log('❌ /api/generate: Rewrite failed');
    }
}

async function run() {
    try {
        await testChat();
        await testGenerate();
    } catch (e) {
        console.error('Test failed:', e);
    }
}

run();
