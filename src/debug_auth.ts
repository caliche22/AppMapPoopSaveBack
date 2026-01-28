import prisma from './config/prisma';

async function main() {
    console.log('Attempting to connect to database...');
    try {
        const userCount = await prisma.user.count();
        console.log(`Connection successful! User count: ${userCount}`);

        // Attempt a dummy query that mimics registration check
        const testEmail = 'test_debug@example.com';
        const user = await prisma.user.findUnique({ where: { email: testEmail } });
        console.log('User query successful:', user);

    } catch (error) {
        console.error('Error connecting to database or querying:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
