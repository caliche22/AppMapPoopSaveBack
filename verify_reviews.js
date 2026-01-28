const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function verifyReviews() {
    console.log('--- Starting Review Verification ---');

    // 1. Register/Login Reviewer
    const email = `review_tester_${Date.now()}@test.com`;
    let token;
    try {
        const authRes = await axios.post(`${API_URL}/auth/register`, {
            name: 'Review Tester',
            email: email,
            password: 'password123'
        });
        token = authRes.data.token;
        console.log('✅ Auth Successful');
    } catch (e) {
        console.error('❌ Auth Failed', e.message);
        return;
    }

    // 2. Create a Place to Review
    let placeId;
    try {
        const placeRes = await axios.post(`${API_URL}/places`, {
            name: 'Reviewable Restroom',
            latitude: 34.0522,
            longitude: -118.2437,
            description: 'Needs rating'
        }, { headers: { Authorization: `Bearer ${token}` } });
        placeId = placeRes.data.id;
        console.log('✅ Created Place');
    } catch (e) {
        console.error('❌ Create Place Failed', e.message);
        return;
    }

    // 3. Add Review (5 Stars)
    try {
        await axios.post(`${API_URL}/places/review`, {
            placeId: placeId,
            rating: 5,
            comment: 'Excellent poop experience!'
        }, { headers: { Authorization: `Bearer ${token}` } });
        console.log('✅ Added 5 Star Review');
    } catch (e) {
        console.error('❌ Add Review Failed', e.response?.data || e.message);
    }

    // 4. Add Another Review (user can review multiple times currently, or we test with another user)
    // Let's test checking the average rating
    try {
        const getRes = await axios.get(`${API_URL}/places`);
        const place = getRes.data.find(p => p.id === placeId);

        if (place && place.averageRating === 5) {
            console.log(`✅ Verification Passed: Place has rating ${place.averageRating} (${place.reviewCount} reviews)`);
        } else {
            console.error(`❌ Verification Failed: Rating is ${place?.averageRating}, expected 5`);
        }
    } catch (e) {
        console.error('❌ Get Places Failed', e.message);
    }
}

verifyReviews();
