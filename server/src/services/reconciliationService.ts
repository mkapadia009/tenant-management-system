import { PrismaClient, TransactionStatus, LedgerStatus } from '@prisma/client';

const prisma = new PrismaClient();

interface PaymentResult {
    ledgerId: string;
    allocatedCount: number;
    remainingCredit: number;
}

export const processPayment = async (
    clientId: string,
    amount: number,
    description: string,
    externalId?: string
): Promise<PaymentResult> => {
    // Round to 2 decimals to avoid floating point issues
    const paymentAmount = Number(amount.toFixed(2));

    if (paymentAmount <= 0) {
        throw new Error('Payment amount must be positive');
    }

    return await prisma.$transaction(async (tx) => {
        // 1. Create Ledger Entry (initially UNALLOCATED)
        const ledger = await tx.ledger.create({
            data: {
                clientId,
                description,
                amount: paymentAmount,
                type: 'CREDIT',
                status: LedgerStatus.UNALLOCATED,
                unallocatedAmount: paymentAmount,
                transactionDate: new Date()
            }
        });

        // 2. Fetch Open Transactions (FIFO: Oldest First)
        // We look for UNPAID or PARTIAL status
        const openTransactions = await tx.transaction.findMany({
            where: {
                clientId,
                status: {
                    in: [TransactionStatus.UNPAID, TransactionStatus.PARTIAL]
                }
            },
            orderBy: {
                transactionDate: 'asc' // FIFO
            }
        });

        let remainingToAllocate = paymentAmount;
        let allocatedCount = 0;

        for (const transaction of openTransactions) {
            if (remainingToAllocate <= 0) break;

            const balanceDue = Number(transaction.balanceDue);

            // Determine how much we can allocate to this specific transaction
            // It's the minimum of what we have left AND what is owed
            const allocationAmount = Math.min(remainingToAllocate, balanceDue);

            if (allocationAmount > 0) {
                // A. Create Allocation Record
                await tx.transactionAllocation.create({
                    data: {
                        transactionId: transaction.id,
                        ledgerId: ledger.id,
                        amount: allocationAmount
                    }
                });

                // B. Update Transaction State
                const newAmountPaid = Number(transaction.amountPaid) + allocationAmount;
                const newBalanceDue = Number(transaction.balanceDue) - allocationAmount;
                const newStatus = newBalanceDue === 0 ? TransactionStatus.PAID : TransactionStatus.PARTIAL;

                await tx.transaction.update({
                    where: { id: transaction.id },
                    data: {
                        amountPaid: newAmountPaid,
                        balanceDue: newBalanceDue,
                        status: newStatus
                    }
                });

                // C. Update Loop State
                remainingToAllocate -= allocationAmount;
                allocatedCount++;
            }
        }

        // 3. Finalize Ledger Status
        // If we used up all the money, it's FULLY allocated.
        // If we used some but not all, it's PARTIAL.
        // If we used none (no open invoices), it remains UNALLOCATED.

        let finalLedgerStatus: LedgerStatus = LedgerStatus.UNALLOCATED;
        if (remainingToAllocate === 0) {
            finalLedgerStatus = LedgerStatus.ALLOCATED;
        } else if (remainingToAllocate < paymentAmount) {
            finalLedgerStatus = LedgerStatus.PARTIAL;
        }

        await tx.ledger.update({
            where: { id: ledger.id },
            data: {
                unallocatedAmount: remainingToAllocate,
                status: finalLedgerStatus
            }
        });

        return {
            ledgerId: ledger.id,
            allocatedCount,
            remainingCredit: remainingToAllocate
        };
    });
};
