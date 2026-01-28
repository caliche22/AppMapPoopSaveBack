import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {

    const emailPattern = 'test_176894';

    console.log(`Searching for users with email containing: "${emailPattern}"...`);

    const users = await prisma.user.findMany({
        where: {
            email: {
                contains: emailPattern
            }
        },
        include: {
            places: true
        }
    });

    if (users.length === 0) {
        console.log('No users found matching that pattern.');
    } else {
        console.log(`Found ${users.length} user(s). Proceeding with cascade delete.`);

        for (const user of users) {
            console.log(`\n--- Processing User: ${user.email} (${user.id}) ---`);


            const deletedFavs = await prisma.favorite.deleteMany({
                where: { userId: user.id }
            });
            console.log(`Deleted ${deletedFavs.count} favorites made by user.`);


            const userPlaceIds = user.places.map(p => p.id);

            if (userPlaceIds.length > 0) {
                const deletedPlaceFavs = await prisma.favorite.deleteMany({
                    where: { placeId: { in: userPlaceIds } }
                });
                console.log(`Deleted ${deletedPlaceFavs.count} favorites on user's places.`);

                const deletedPlaces = await prisma.place.deleteMany({
                    where: { id: { in: userPlaceIds } }
                });
                console.log(`Deleted ${deletedPlaces.count} places created by user.`);
            }


            await prisma.user.delete({ where: { id: user.id } });
            console.log(`✅ Deleted user: ${user.email}`);
        }
    }
}

main()
    .catch((e) => {
        console.error('Error deleting user:', e);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
