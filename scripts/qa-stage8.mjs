import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const baseUrl = process.env.QA_BASE_URL ?? "http://localhost:3000";
const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
if (!["localhost", "127.0.0.1"].includes(databaseUrl.hostname) || databaseUrl.pathname !== "/uprak_hotel") {
  throw new Error("QA Stage 8 hanya boleh dijalankan pada database lokal uprak_hotel");
}

const prisma = new PrismaClient();
const tag = `${Date.now()}`.slice(-7);
const password = "Stage8Test!2026";
const outcomes = [];
const fixture = {
  users: [],
  customers: [],
  rooms: [],
  roomTypes: [],
  facilities: [],
  reservations: [],
  payments: [],
  housekeeping: [],
};

function check(name, passed, detail = "") {
  outcomes.push({ name, passed, ...(detail ? { detail } : {}) });
}

async function call(path, { method = "GET", body, cookie, origin = true, headers = {} } = {}) {
  const requestHeaders = new Headers(headers);
  if (body !== undefined) requestHeaders.set("content-type", "application/json");
  if (origin) requestHeaders.set("origin", baseUrl);
  if (cookie) requestHeaders.set("cookie", cookie);
  const response = await fetch(new URL(path, baseUrl), {
    method,
    headers: requestHeaders,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    redirect: "manual",
  });
  let data = null;
  try {
    data = await response.json();
  } catch {}
  return { response, data };
}

function expectStatus(name, result, expected) {
  check(name, result.response.status === expected, `expected ${expected}, received ${result.response.status}`);
}

async function createCustomer(name, email, phone) {
  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      passwordHash: await bcrypt.hash(password, 4),
      role: "CUSTOMER",
      status: "ACTIVE",
    },
  });
  fixture.users.push(user.id);
  const customer = await prisma.customer.create({
    data: { userId: user.id, fullName: name, phone },
  });
  fixture.customers.push(customer.id);
  return customer;
}

async function runTests() {
  const sessions = {};
  const users = {};
  for (const role of ["ADMIN", "MANAGER", "STAFF"]) {
    const user = await prisma.user.create({
      data: {
        name: `Stage 8 ${role}`,
        email: `stage8-${tag}-${role.toLowerCase()}@local.test`,
        phone: `0812${tag}${role === "ADMIN" ? "01" : role === "MANAGER" ? "02" : "03"}`,
        passwordHash: await bcrypt.hash(password, 4),
        role,
        status: "ACTIVE",
      },
    });
    users[role] = user;
    fixture.users.push(user.id);
    const login = await call("/api/auth/login", {
      method: "POST",
      body: { email: user.email, password },
    });
    expectStatus(`${role} login`, login, 200);
    sessions[role] = login.response.headers.get("set-cookie")?.split(";")[0];
    check(`${role} session cookie`, Boolean(sessions[role]));
  }

  const guest = await createCustomer(
    `Stage 8 Guest ${tag}`,
    `stage8-${tag}-guest@local.test`,
    `0813${tag}01`,
  );
  const guestLogin = await call("/api/auth/customer/login", {
    method: "POST",
    body: { email: `stage8-${tag}-guest@local.test`, password },
  });
  expectStatus("Customer login", guestLogin, 200);
  sessions.CUSTOMER = guestLogin.response.headers.get("set-cookie")?.split(";")[0];
  const wrongPassword = await call("/api/auth/login", {
    method: "POST",
    body: { email: users.ADMIN.email, password: "wrong-password" },
  });
  expectStatus("Wrong password denied", wrongPassword, 401);
  const wrongStaffRole = await call("/api/auth/login", {
    method: "POST",
    body: { email: `stage8-${tag}-guest@local.test`, password },
  });
  expectStatus("Customer denied staff login", wrongStaffRole, 403);
  const wrongCustomerRole = await call("/api/auth/customer/login", {
    method: "POST",
    body: { email: users.ADMIN.email, password },
  });
  expectStatus("Staff denied customer login", wrongCustomerRole, 401);
  const noOrigin = await call("/api/auth/login", {
    method: "POST",
    body: { email: users.ADMIN.email, password },
    origin: false,
  });
  expectStatus("Login without same-origin header denied", noOrigin, 403);

  const getMatrix = [
    ["/api/hotel/rooms", ["ADMIN", "MANAGER", "STAFF"]],
    ["/api/hotel/room-types", ["ADMIN", "MANAGER", "STAFF"]],
    ["/api/hotel/facilities", ["ADMIN", "MANAGER", "STAFF"]],
    ["/api/hotel/reservations", ["ADMIN", "MANAGER", "STAFF"]],
    ["/api/hotel/housekeeping", ["ADMIN", "MANAGER", "STAFF"]],
    ["/api/hotel/customers", ["ADMIN", "MANAGER"]],
    ["/api/hotel/payments", ["ADMIN", "MANAGER"]],
  ];
  for (const [path, allowed] of getMatrix) {
    expectStatus(`Anonymous denied ${path}`, await call(path), 401);
    for (const role of ["ADMIN", "MANAGER", "STAFF", "CUSTOMER"]) {
      expectStatus(`${role} RBAC ${path}`, await call(path, { cookie: sessions[role] }), allowed.includes(role) ? 200 : 403);
    }
  }
  for (const path of ["/dashboard", "/dashboard/rooms", "/dashboard/reservations", "/dashboard/customers", "/dashboard/payments", "/dashboard/reports"]) {
    expectStatus(`ADMIN page ${path}`, await call(path, { cookie: sessions.ADMIN }), 200);
  }
  for (const path of ["/dashboard/customers", "/dashboard/payments", "/dashboard/reports"]) {
    const page = await call(path, { cookie: sessions.STAFF });
    check(`STAFF denied page ${path}`, [307, 308].includes(page.response.status), `received ${page.response.status}`);
  }
  const customerDashboard = await call("/dashboard", { cookie: sessions.CUSTOMER });
  check("Customer denied dashboard", [307, 308].includes(customerDashboard.response.status), `received ${customerDashboard.response.status}`);

  const roomType = await prisma.roomType.findFirst({ orderBy: { name: "asc" } });
  if (!roomType) throw new Error("Seeded room type required for QA");
  expectStatus("STAFF cannot create room", await call("/api/hotel/rooms", {
    method: "POST", cookie: sessions.STAFF, body: { roomNumber: `Q${tag}X`, roomTypeId: roomType.id },
  }), 403);
  expectStatus("STAFF cannot create facility", await call("/api/hotel/facilities", {
    method: "POST", cookie: sessions.STAFF, body: { name: `Forbidden ${tag}` },
  }), 403);
  expectStatus("Invalid room input rejected", await call("/api/hotel/rooms", {
    method: "POST", cookie: sessions.MANAGER, body: { roomNumber: "", roomTypeId: roomType.id },
  }), 400);

  const facility = await call("/api/hotel/facilities", {
    method: "POST", cookie: sessions.MANAGER, body: { name: `Stage8 Facility ${tag}`, icon: "wifi" },
  });
  expectStatus("Facility create", facility, 201);
  fixture.facilities.push(facility.data.id);
  expectStatus("Facility update", await call(`/api/hotel/facilities/${facility.data.id}`, {
    method: "PATCH", cookie: sessions.MANAGER, body: { icon: "spa" },
  }), 200);
  expectStatus("Facility delete", await call(`/api/hotel/facilities/${facility.data.id}`, {
    method: "DELETE", cookie: sessions.ADMIN,
  }), 200);
  fixture.facilities = fixture.facilities.filter((id) => id !== facility.data.id);

  const newType = await call("/api/hotel/room-types", {
    method: "POST", cookie: sessions.MANAGER,
    body: { name: `Stage8 Room Type ${tag}`, basePrice: 125000, capacity: 2 },
  });
  expectStatus("Room type create", newType, 201);
  fixture.roomTypes.push(newType.data.id);
  expectStatus("Room type update", await call(`/api/hotel/room-types/${newType.data.id}`, {
    method: "PATCH", cookie: sessions.MANAGER, body: { description: "Updated QA type" },
  }), 200);
  const typeRoom = await call("/api/hotel/rooms", {
    method: "POST", cookie: sessions.ADMIN,
    body: { roomNumber: `QT${tag}`, floor: 1, roomTypeId: newType.data.id },
  });
  expectStatus("Room create for room type", typeRoom, 201);
  fixture.rooms.push(typeRoom.data.id);
  expectStatus("Room type deletion blocked while in use", await call(`/api/hotel/room-types/${newType.data.id}`, {
    method: "DELETE", cookie: sessions.ADMIN,
  }), 409);
  expectStatus("Delete unreserved room", await call(`/api/hotel/rooms/${typeRoom.data.id}`, {
    method: "DELETE", cookie: sessions.ADMIN,
  }), 200);
  fixture.rooms = fixture.rooms.filter((id) => id !== typeRoom.data.id);
  expectStatus("Delete unused room type", await call(`/api/hotel/room-types/${newType.data.id}`, {
    method: "DELETE", cookie: sessions.ADMIN,
  }), 200);
  fixture.roomTypes = fixture.roomTypes.filter((id) => id !== newType.data.id);

  const roomAResponse = await call("/api/hotel/rooms", {
    method: "POST", cookie: sessions.MANAGER,
    body: { roomNumber: `QA${tag}`, floor: 2, roomTypeId: roomType.id },
  });
  const roomBResponse = await call("/api/hotel/rooms", {
    method: "POST", cookie: sessions.MANAGER,
    body: { roomNumber: `QB${tag}`, floor: 2, roomTypeId: roomType.id },
  });
  expectStatus("Room create", roomAResponse, 201);
  expectStatus("Second room create", roomBResponse, 201);
  const roomA = roomAResponse.data;
  const roomB = roomBResponse.data;
  fixture.rooms.push(roomA.id, roomB.id);
  expectStatus("STAFF room update", await call(`/api/hotel/rooms/${roomA.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { floor: 3 },
  }), 200);
  expectStatus("STAFF room delete denied", await call(`/api/hotel/rooms/${roomB.id}`, {
    method: "DELETE", cookie: sessions.STAFF,
  }), 403);

  const customerCrud = await call("/api/hotel/customers", {
    method: "POST", cookie: sessions.MANAGER,
    body: { fullName: `Stage8 Customer ${tag}`, phone: `0814${tag}01`, email: `stage8-${tag}-crud@local.test` },
  });
  expectStatus("Customer create", customerCrud, 201);
  fixture.customers.push(customerCrud.data.id);
  expectStatus("Customer update", await call(`/api/hotel/customers/${customerCrud.data.id}`, {
    method: "PATCH", cookie: sessions.MANAGER, body: { fullName: `Updated ${tag}` },
  }), 200);
  expectStatus("Customer delete without reservation history", await call(`/api/hotel/customers/${customerCrud.data.id}`, {
    method: "DELETE", cookie: sessions.ADMIN,
  }), 200);
  fixture.customers = fixture.customers.filter((id) => id !== customerCrud.data.id);

  const checkIn = new Date(Date.now() + 14 * 86400000);
  checkIn.setUTCHours(15, 0, 0, 0);
  const checkOut = new Date(checkIn.getTime() + 2 * 86400000);
  const booking = {
    customerId: guest.id,
    roomId: roomA.id,
    checkIn: checkIn.toISOString(),
    checkOut: checkOut.toISOString(),
    adults: 2,
  };
  const concurrentBookings = await Promise.all([
    call("/api/hotel/reservations", { method: "POST", cookie: sessions.STAFF, body: booking }),
    call("/api/hotel/reservations", { method: "POST", cookie: sessions.MANAGER, body: booking }),
  ]);
  const winners = concurrentBookings.filter((item) => item.response.status === 201);
  const conflicts = concurrentBookings.filter((item) => item.response.status === 409);
  check("Concurrent double booking prevented", winners.length === 1 && conflicts.length === 1, `201=${winners.length}, 409=${conflicts.length}`);
  if (!winners[0]) throw new Error("Concurrent booking test did not create its expected reservation");
  const reservation = winners[0].data;
  fixture.reservations.push(...winners.map((item) => item.data.id));
  const availability = await call(`/api/hotel/availability?roomTypeId=${roomType.id}&checkIn=${encodeURIComponent(checkIn.toISOString())}&checkOut=${encodeURIComponent(checkOut.toISOString())}`, {
    cookie: sessions.STAFF,
  });
  check("Reserved room excluded from availability", availability.response.status === 200 && !availability.data.some((item) => item.id === roomA.id));
  expectStatus("Invalid reservation rejected", await call("/api/hotel/reservations", {
    method: "POST", cookie: sessions.STAFF, body: { ...booking, checkIn: "invalid" },
  }), 400);
  expectStatus("Cannot check out a pending reservation", await call(`/api/hotel/reservations/${reservation.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CHECKED_OUT" },
  }), 409);

  const amount = Number(reservation.totalAmount);
  expectStatus("Client-supplied payment amount rejected", await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.STAFF,
    body: { reservationId: reservation.id, provider: "CASH", grossAmount: amount + 1 },
  }), 400);
  expectStatus("Payment creation requires same origin", await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.STAFF, origin: false,
    body: { reservationId: reservation.id, provider: "CASH" },
  }), 403);
  const paymentResult = await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.STAFF,
    body: { reservationId: reservation.id, provider: "CASH" },
  });
  expectStatus("Manual payment created", paymentResult, 201);
  const payment = paymentResult.data;
  fixture.payments.push(payment.id);
  check("Payment amount comes from reservation", Number(payment.grossAmount) === amount);
  const duplicatePayment = await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.STAFF,
    body: { reservationId: reservation.id, provider: "CASH" },
  });
  expectStatus("Duplicate pending payment is idempotent", duplicatePayment, 200);
  check("Duplicate request reuses the same payment", duplicatePayment.data.id === payment.id);
  expectStatus("Cannot change a pending payment method", await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.STAFF,
    body: { reservationId: reservation.id, provider: "TRANSFER" },
  }), 409);
  expectStatus("Cross-origin payment update denied", await call(`/api/hotel/payments/${payment.id}`, {
    method: "PATCH", cookie: sessions.ADMIN, origin: false, body: { status: "SETTLEMENT" },
  }), 403);
  expectStatus("Staff confirms manual settlement", await call(`/api/hotel/payments/${payment.id}`, {
    method: "PATCH", cookie: sessions.ADMIN, body: { status: "SETTLEMENT" },
  }), 200);
  expectStatus("Settled payment cannot be downgraded", await call(`/api/hotel/payments/${payment.id}`, {
    method: "PATCH", cookie: sessions.ADMIN, body: { status: "PENDING" },
  }), 409);
  const paymentState = await prisma.payment.findUnique({ where: { id: payment.id } });
  check("Settlement remains unchanged after rejected downgrade", paymentState?.status === "SETTLEMENT");
  check("Payment history records creation and settlement", await prisma.paymentStatusHistory.count({ where: { paymentId: payment.id } }) === 2);
  expectStatus("Paid reservation cannot be cancelled before refund", await call(`/api/hotel/reservations/${reservation.id}`, {
    method: "DELETE", cookie: sessions.STAFF,
  }), 409);
  expectStatus("Paid reservation status cancellation denied", await call(`/api/hotel/reservations/${reservation.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CANCELLED" },
  }), 409);
  expectStatus("Confirmed reservation check-in", await call(`/api/hotel/reservations/${reservation.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CHECKED_IN" },
  }), 200);
  check("Check-in marks room occupied", (await prisma.room.findUnique({
    where: { id: roomA.id },
  }))?.status === "OCCUPIED");
  expectStatus("Checked-in reservation check-out", await call(`/api/hotel/reservations/${reservation.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CHECKED_OUT" },
  }), 200);
  check("Check-out marks room cleaning", (await prisma.room.findUnique({
    where: { id: roomA.id },
  }))?.status === "CLEANING");
  check("Check-out creates housekeeping task", await prisma.housekeeping.count({
    where: { roomId: roomA.id, status: "PENDING" },
  }) === 1);
  expectStatus("Checked-out reservation cannot be cancelled", await call(`/api/hotel/reservations/${reservation.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CANCELLED" },
  }), 409);
  expectStatus("Refund records without changing completed stay", await call(`/api/hotel/payments/${payment.id}`, {
    method: "PATCH", cookie: sessions.ADMIN, body: { status: "REFUND" },
  }), 200);
  expectStatus("Refunded payment cannot be reopened", await call(`/api/hotel/payments/${payment.id}`, {
    method: "PATCH", cookie: sessions.ADMIN, body: { status: "PENDING" },
  }), 409);
  const refunded = await prisma.payment.findUnique({
    where: { id: payment.id },
    include: { reservation: true },
  });
  check("Refund preserves checked-out reservation state", refunded?.status === "REFUND" && refunded.reservation.status === "CHECKED_OUT");
  check("Payment history records refund", await prisma.paymentStatusHistory.count({ where: { paymentId: payment.id } }) === 3);

  const laterCheckIn = new Date(checkOut.getTime() + 3 * 86400000);
  const secondBooking = await call("/api/hotel/reservations", {
    method: "POST", cookie: sessions.MANAGER,
    body: { ...booking, roomId: roomB.id, checkIn: laterCheckIn.toISOString(), checkOut: new Date(laterCheckIn.getTime() + 86400000).toISOString() },
  });
  expectStatus("Second room booking", secondBooking, 201);
  fixture.reservations.push(secondBooking.data.id);
  const deniedPayment = await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.MANAGER,
    body: { reservationId: secondBooking.data.id, provider: "TRANSFER" },
  });
  expectStatus("Second manual payment", deniedPayment, 201);
  fixture.payments.push(deniedPayment.data.id);
  expectStatus("Denied payment can be retried", await call(`/api/hotel/payments/${deniedPayment.data.id}`, {
    method: "PATCH", cookie: sessions.MANAGER, body: { status: "DENY" },
  }), 200);
  check("Denied payment leaves reservation pending", (await prisma.reservation.findUnique({
    where: { id: secondBooking.data.id },
  }))?.status === "PENDING");
  const retryPayment = await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.MANAGER,
    body: { reservationId: secondBooking.data.id, provider: "CARD" },
  });
  expectStatus("Retry uses a new payment method", retryPayment, 201);
  fixture.payments.push(retryPayment.data.id);
  expectStatus("Pending payment cancellation", await call(`/api/hotel/payments/${retryPayment.data.id}`, {
    method: "PATCH", cookie: sessions.MANAGER, body: { status: "CANCEL" },
  }), 200);
  const cancelledState = await prisma.payment.findUnique({
    where: { id: retryPayment.data.id },
    include: { reservation: true },
  });
  check("Cancelled payment cancels pending reservation", cancelledState?.status === "CANCEL" && cancelledState.reservation.status === "CANCELLED");
  const customerCancellableBooking = await call("/api/hotel/reservations", {
    method: "POST", cookie: sessions.MANAGER,
    body: { ...booking, roomId: roomB.id, checkIn: laterCheckIn.toISOString(), checkOut: new Date(laterCheckIn.getTime() + 86400000).toISOString() },
  });
  expectStatus("Customer cancellation fixture booking", customerCancellableBooking, 201);
  fixture.reservations.push(customerCancellableBooking.data.id);
  const customerCancellablePayment = await call("/api/hotel/payments", {
    method: "POST", cookie: sessions.MANAGER,
    body: { reservationId: customerCancellableBooking.data.id, provider: "TRANSFER" },
  });
  expectStatus("Customer cancellation fixture pending payment", customerCancellablePayment, 201);
  fixture.payments.push(customerCancellablePayment.data.id);
  expectStatus("Staff cannot use customer cancellation endpoint", await call(
    `/api/hotel/reservations/${customerCancellableBooking.data.id}/cancel`,
    { method: "POST", cookie: sessions.STAFF },
  ), 403);
  expectStatus("Customer cancellation requires same origin", await call(
    `/api/hotel/reservations/${customerCancellableBooking.data.id}/cancel`,
    { method: "POST", cookie: sessions.CUSTOMER, origin: false },
  ), 403);
  expectStatus("Reservation owner can cancel booking", await call(
    `/api/hotel/reservations/${customerCancellableBooking.data.id}/cancel`,
    { method: "POST", cookie: sessions.CUSTOMER },
  ), 200);
  expectStatus("Repeated customer cancellation is idempotent", await call(
    `/api/hotel/reservations/${customerCancellableBooking.data.id}/cancel`,
    { method: "POST", cookie: sessions.CUSTOMER },
  ), 200);
  const customerCancelled = await prisma.reservation.findUnique({
    where: { id: customerCancellableBooking.data.id },
    include: { payments: true },
  });
  check("Customer cancellation releases reservation and pending payment", customerCancelled?.status === "CANCELLED" && customerCancelled.payments[0]?.status === "CANCEL");
  check("Customer cancellation creates audit record", await prisma.auditLog.count({
    where: { reservationId: customerCancellableBooking.data.id, action: "CUSTOMER_CANCEL_RESERVATION" },
  }) === 1);
  expectStatus("Cancelled reservation cannot check in", await call(`/api/hotel/reservations/${secondBooking.data.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CHECKED_IN" },
  }), 409);

  const task = await call("/api/hotel/housekeeping", {
    method: "POST", cookie: sessions.STAFF,
    body: { roomId: roomB.id, status: "IN_PROGRESS", assignedTo: "QA" },
  });
  expectStatus("Housekeeping task create", task, 201);
  fixture.housekeeping.push(task.data.id);
  expectStatus("Housekeeping task clean", await call(`/api/hotel/housekeeping/${task.data.id}`, {
    method: "PATCH", cookie: sessions.STAFF, body: { status: "CLEAN" },
  }), 200);
  check("Housekeeping marks room available", (await prisma.room.findUnique({ where: { id: roomB.id } })).status === "AVAILABLE");

  const registrationPhone = `0815${tag}88`;
  const registered = await call("/api/auth/customer/register", {
    method: "POST",
    body: { name: `Customer QA ${tag}`, email: `stage8-${tag}-customer@local.test`, phone: registrationPhone, password },
  });
  expectStatus("Customer registration without OTP", registered, 201);
  const registeredUser = await prisma.user.findUnique({ where: { email: `stage8-${tag}-customer@local.test` } });
  if (registeredUser) fixture.users.push(registeredUser.id);
  const registeredCustomer = registeredUser ? await prisma.customer.findUnique({ where: { userId: registeredUser.id } }) : null;
  if (registeredCustomer) fixture.customers.push(registeredCustomer.id);

  const logout = await call("/api/auth/logout", { method: "POST", cookie: sessions.ADMIN });
  expectStatus("Logout", logout, 200);
}

async function cleanFixtures() {
  await prisma.paymentStatusHistory.deleteMany({ where: { paymentId: { in: fixture.payments } } });
  await prisma.auditLog.deleteMany({
    where: {
      OR: [
        ...(fixture.reservations.length ? [{ reservationId: { in: fixture.reservations } }] : []),
        ...(fixture.users.length ? [{ actorId: { in: fixture.users } }] : []),
      ],
    },
  });
  await prisma.housekeeping.deleteMany({
    where: {
      OR: [
        { id: { in: fixture.housekeeping } },
        { roomId: { in: fixture.rooms } },
      ],
    },
  });
  await prisma.payment.deleteMany({ where: { id: { in: fixture.payments } } });
  await prisma.reservation.deleteMany({ where: { id: { in: fixture.reservations } } });
  await prisma.customer.deleteMany({ where: { id: { in: fixture.customers } } });
  await prisma.user.deleteMany({ where: { id: { in: fixture.users } } });
  await prisma.room.deleteMany({ where: { id: { in: fixture.rooms } } });
  await prisma.roomType.deleteMany({ where: { id: { in: fixture.roomTypes } } });
  await prisma.facility.deleteMany({ where: { id: { in: fixture.facilities } } });
}

try {
  await runTests();
} finally {
  try {
    await cleanFixtures();
  } finally {
    await prisma.$disconnect();
  }
}

const failed = outcomes.filter((outcome) => !outcome.passed);
console.log(JSON.stringify({ total: outcomes.length, passed: outcomes.length - failed.length, failed }, null, 2));
if (failed.length) process.exitCode = 1;
