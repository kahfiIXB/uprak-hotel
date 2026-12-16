ALTER TABLE `OtpRequest`
  ADD COLUMN `consumedAt` DATETIME(3) NULL,
  ADD COLUMN `ipHash` VARCHAR(191) NULL;

CREATE INDEX `OtpRequest_ipHash_createdAt_idx`
  ON `OtpRequest`(`ipHash`, `createdAt`);
