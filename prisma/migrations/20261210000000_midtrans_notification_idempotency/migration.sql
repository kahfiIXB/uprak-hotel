ALTER TABLE `PaymentStatusHistory`
  ADD COLUMN `notificationKey` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `PaymentStatusHistory_notificationKey_key`
  ON `PaymentStatusHistory`(`notificationKey`);
