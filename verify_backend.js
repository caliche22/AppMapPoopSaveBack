const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testBackend() {
    console.log('--- Starting Backend Verification ---');


    const email = `test_${Date.now()}@example.com`;
    let token;
    try {
        console.log(`Testing Registration with ${email}...`);
        const regRes = await axios.post(`${API_URL}/auth/register`, {
            name: 'Test User',
            email: email,
            password: 'password123'
        });
        if (regRes.status === 201 && regRes.data.token) {
            console.log('✅ Registration Successful');
            token = regRes.data.token;
        } else {
            console.error('❌ Registration Failed', regRes.data);
            return;
        }
    } catch (e) {
        console.error('❌ Registration Error', e.message);
        return;
    }


    let placeId;
    try {
        console.log('Testing Create Place...');
        const placeRes = await axios.post(`${API_URL}/places`, {
            name: 'Test Restroom',
            latitude: 37.7749,
            longitude: -122.4194,
            description: 'Clean and safe'
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (placeRes.status === 201) {
            console.log('✅ Create Place Successful');
            placeId = placeRes.data.id;
        } else {
            console.error('❌ Create Place Failed');
        }
    } catch (e) {
        console.error('❌ Create Place Error', e.message);
    }


    try {
        console.log('Testing Get Places...');
        const getRes = await axios.get(`${API_URL}/places`);
        if (getRes.status === 200 && Array.isArray(getRes.data)) {
            console.log(`✅ Get Places Successful. Found ${getRes.data.length} places.`);
        } else {
            console.error('❌ Get Places Failed');
        }
    } catch (e) {
        console.error('❌ Get Places Error', e.message);
    }


    if (placeId) {
        try {
            console.log('Testing Toggle Favorite...');
            const favRes = await axios.post(`${API_URL}/places/favorite`, {
                placeId: placeId
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (favRes.status === 200) {
                console.log(`✅ Favorite Toggle Successful: ${favRes.data.message}`);
            }
        } catch (e) {
            console.error('❌ Favorite Error', e.message);
        }
    }

    console.log('--- Verification Finished ---');
}

testBackend();
