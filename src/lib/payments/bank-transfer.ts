export type BankTransferDetails = {
  bankName: string;
  accountName: string;
  accountNumber: string;
};

export function getBankTransferDetails(): BankTransferDetails | null {
  const bankName = process.env.BANK_TRANSFER_BANK_NAME?.trim();
  const accountName = process.env.BANK_TRANSFER_ACCOUNT_NAME?.trim();
  const accountNumber = process.env.BANK_TRANSFER_ACCOUNT_NUMBER?.trim();

  if (!bankName || !accountName || !accountNumber) return null;

  return { bankName, accountName, accountNumber };
}
