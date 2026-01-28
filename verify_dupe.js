const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function verifyDupe() {
    console.log('--- Starting Duplicate Verification ---');

    // 1. Register/Login Temp User
    const email = `dupe_tester_${Date.now()}@test.com`;
    let token;
    try {
        const authRes = await axios.post(`${API_URL}/auth/register`, {
            name: 'Dupe Tester',
            email: email,
            password: 'password123'
        });
        token = authRes.data.token;
        console.log('✅ Auth Successful');
    } catch (e) {
        console.error('❌ Auth Failed', e.message);
        return;
    }

    // 2. Create First Place
    const lat = 40.7128; // New York
    const lon = -74.0060;

    try {
        await axios.post(`${API_URL}/places`, {
            name: 'Original Place',
            latitude: lat,
            longitude: lon,
            description: 'The original'
        }, { headers: { Authorization: `Bearer ${token}` } });
        console.log('✅ Created First Place');
    } catch (e) {
        console.error('❌ Failed to create first place', e.response?.data || e.message);
        // Proceeding anyway might fail, but let's try
    }

    // 3. Create Duplicate Place (Same Coords)
    try {
        console.log('Attempting to create duplicate place...');
        await axios.post(`${API_URL}/places`, {
            name: 'Duplicate Place',
            latitude: lat, // Exact same
            longitude: lon,
            description: 'The copy'
        }, { headers: { Authorization: `Bearer ${token}` } });

        console.error('❌ FAILED: Duplicate place was created! The check did not work.');
    } catch (e) {
        if (e.response && e.response.status === 400) {
            console.log('✅ SUCCESS: Duplicate place rejected with 400.');
            console.log('Message:', e.response.data.message);
        } else {
            console.error('❌ ERROR: Request failed but not with 400.', e.message);
        }
    }
}

verifyDupe();
