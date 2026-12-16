"use client";

import { useState } from "react";

const fieldLabelClass = "grid min-w-0 grid-rows-[20px_44px] gap-1.5 text-sm font-semibold leading-5 text-espresso";
const fieldControlClass = "h-11 min-w-0 w-full rounded-md border border-[#D8CEBF] bg-[#FBF9F5] px-3 text-sm text-espresso outline-none focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/20";

type RoomSearchFormProps = {
  today: string;
  checkIn?: string;
  checkOut?: string;
  adults?: string;
  childCount?: string;
};

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function nextDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString().slice(0, 10);
}

export function RoomSearchForm({
  today,
  checkIn = "",
  checkOut = "",
  adults = "2",
  childCount = "0",
}: RoomSearchFormProps) {
  const [checkInValue, setCheckInValue] = useState(
    isValidDate(checkIn) && checkIn >= today ? checkIn : "",
  );
  const [checkOutValue, setCheckOutValue] = useState(
    isValidDate(checkOut) && checkOut > checkIn && checkOut > today ? checkOut : "",
  );
  const [adultsValue, setAdultsValue] = useState(
    /^\d+$/.test(adults) && Number(adults) >= 1 && Number(adults) <= 20 ? adults : "2",
  );
  const initialChildren = Number(childCount);
  const [childrenValue, setChildrenValue] = useState(
    /^\d+$/.test(childCount) &&
      initialChildren >= 0 &&
      initialChildren <= 20 - Number(adultsValue)
      ? childCount
      : "0",
  );
  const minimumCheckOut = nextDate(checkInValue || today);

  return (
    <form
      action="/rooms"
      method="get"
      id="room-search"
      aria-label="Cari kamar berdasarkan tanggal dan jumlah tamu"
      className="grid items-end gap-3 rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-[0_16px_40px_rgba(51,44,37,0.08)] sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.1fr_1.1fr_0.8fr_0.8fr_auto]"
    >
      <label htmlFor="hotel-check-in" className={fieldLabelClass}>
        <span>Check-in</span>
        <input
          id="hotel-check-in"
          type="date"
          name="checkIn"
          required
          min={today}
          value={checkInValue}
          onChange={(event) => {
            const nextCheckIn = event.target.value;
            setCheckInValue(nextCheckIn);
            const nextMinimumCheckOut = nextDate(nextCheckIn || today);
            if (!checkOutValue || checkOutValue < nextMinimumCheckOut) {
              setCheckOutValue(nextMinimumCheckOut);
            }
          }}
          className={fieldControlClass}
        />
      </label>
      <label htmlFor="hotel-check-out" className={fieldLabelClass}>
        <span>Check-out</span>
        <input
          id="hotel-check-out"
          type="date"
          name="checkOut"
          required
          min={minimumCheckOut}
          value={checkOutValue}
          onChange={(event) => setCheckOutValue(event.target.value)}
          className={fieldControlClass}
        />
      </label>
      <label htmlFor="hotel-adults" className={fieldLabelClass}>
        <span>Dewasa</span>
        <select
          id="hotel-adults"
          name="adults"
          value={adultsValue}
          onChange={(event) => {
            const nextAdults = event.target.value;
            setAdultsValue(nextAdults);
            if (Number(childrenValue) > 20 - Number(nextAdults)) {
              setChildrenValue(String(20 - Number(nextAdults)));
            }
          }}
          className={fieldControlClass}
        >
          {Array.from({ length: 20 }, (_, index) => String(index + 1)).map((count) => (
            <option key={count} value={count}>{count}</option>
          ))}
        </select>
      </label>
      <label htmlFor="hotel-children" className={fieldLabelClass}>
        <span>Anak-anak</span>
        <select
          id="hotel-children"
          name="children"
          value={childrenValue}
          onChange={(event) => setChildrenValue(event.target.value)}
          className={fieldControlClass}
        >
          {Array.from({ length: 21 - Number(adultsValue) }, (_, index) => String(index)).map((count) => (
            <option key={count} value={count}>{count}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="min-h-11 self-end rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32]"
      >
        Cari kamar
      </button>
    </form>
  );
}
