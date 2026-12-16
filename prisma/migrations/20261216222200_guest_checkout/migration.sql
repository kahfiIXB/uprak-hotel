ALTER TABLE `Customer`
  ADD COLUMN `email` VARCHAR(191) NULL;

UPDATE `Customer` AS customer
INNER JOIN `User` AS user ON user.`id` = customer.`userId`
SET customer.`email` = user.`email`;

ALTER TABLE `Customer`
  MODIFY `userId` VARCHAR(191) NULL,
  DROP INDEX `Customer_phone_key`;

CREATE INDEX `Customer_email_idx` ON `Customer`(`email`);

CREATE TABLE `GuestReservationAccess` (
  `reservationId` VARCHAR(191) NOT NULL,
  `tokenHash` VARCHAR(191) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `GuestReservationAccess_tokenHash_key`(`tokenHash`),
  INDEX `GuestReservationAccess_expiresAt_idx`(`expiresAt`),
  PRIMARY KEY (`reservationId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `GuestReservationAccess`
  ADD CONSTRAINT `GuestReservationAccess_reservationId_fkey`
  FOREIGN KEY (`reservationId`) REFERENCES `Reservation`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
