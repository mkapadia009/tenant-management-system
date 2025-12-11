
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({
        where: { email: 'admin@example.com' }
    });

    if (user) {
        console.log('User found:', user.email);
        console.log('Role:', user.role);
        console.log('Password Hash:', user.password); // Identifying if hash is present (but not logging value if sensitive context, though here it is hash)
    } else {
        console.log('User NOT found');
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
