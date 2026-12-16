"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle, Plus, Sparkles } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type HousekeepingStatus = "PENDING" | "IN_PROGRESS" | "CLEAN" | "INSPECTED";
type HousekeepingRow = {
  id: string;
  roomId: string;
  status: HousekeepingStatus;
  notes: string | null;
  assignedTo: string | null;
  createdAt: string;
  room: { roomNumber: string; roomType: { name: string } };
};
type RoomOption = { id: string; roomNumber: string; roomType: { name: string } };
type Feedback = { kind: "success" | "error"; message: string };
const validHousekeepingStatuses = ["PENDING", "IN_PROGRESS", "CLEAN", "INSPECTED"] as const;

function isHousekeepingStatus(value: string): value is HousekeepingStatus {
  return validHousekeepingStatuses.some((status) => status === value);
}

const housekeepingStatuses: Record<HousekeepingStatus, { label: string; tone: "gold" | "green" | "taupe" }> = {
  PENDING: { label: "Menunggu", tone: "gold" },
  IN_PROGRESS: { label: "Sedang dikerjakan", tone: "gold" },
  CLEAN: { label: "Selesai dibersihkan", tone: "green" },
  INSPECTED: { label: "Lulus inspeksi", tone: "green" },
};

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string"
    ? value.error
    : fallback;
}

export function HousekeepingManagement({
  initialTasks,
  roomOptions,
}: {
  initialTasks: HousekeepingRow[];
  roomOptions: RoomOption[];
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [formOpen, setFormOpen] = useState(false);
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking("create");
    setFeedback(null);
    const formData = new FormData(event.currentTarget);
    const payload = {
      roomId: String(formData.get("roomId") ?? ""),
      status: "PENDING",
      assignedTo: String(formData.get("assignedTo") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    };
    try {
      const response = await fetch("/api/hotel/housekeeping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Tugas housekeeping gagal dibuat."));
      if (typeof result !== "object" || result === null || !("id" in result) || typeof result.id !== "string") {
        throw new Error("Respons server tidak valid.");
      }
      const room = roomOptions.find((option) => option.id === payload.roomId);
      if (!room) throw new Error("Kamar yang dipilih tidak lagi tersedia.");
      if (!(
        "roomId" in result
        && typeof result.roomId === "string"
        && "status" in result
        && typeof result.status === "string"
        && isHousekeepingStatus(result.status)
        && "createdAt" in result
        && (typeof result.createdAt === "string" || result.createdAt instanceof Date)
      )) {
        throw new Error("Respons server tidak valid.");
      }
      const task: HousekeepingRow = {
        id: result.id,
        roomId: result.roomId,
        status: result.status,
        notes: "notes" in result && typeof result.notes === "string" ? result.notes : null,
        assignedTo: "assignedTo" in result && typeof result.assignedTo === "string" ? result.assignedTo : null,
        createdAt: result.createdAt instanceof Date ? result.createdAt.toISOString() : result.createdAt,
        room,
      };
      setTasks((current) => [task, ...current]);
      setFormOpen(false);
      setFeedback({ kind: "success", message: `Tugas untuk kamar ${room.roomNumber} berhasil dibuat.` });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Tugas housekeeping gagal dibuat." });
    } finally {
      setWorking("");
    }
  }

  async function updateTask(task: HousekeepingRow, status: HousekeepingStatus) {
    if (working) return;
    setWorking(task.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/housekeeping/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Status tugas gagal diperbarui."));
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status } : item));
      setFeedback({ kind: "success", message: `Tugas kamar ${task.room.roomNumber} diperbarui.` });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Status tugas gagal diperbarui." });
    } finally {
      setWorking("");
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Operasional kamar</p>
          <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Housekeeping</h1>
          <p className="mt-2 text-sm text-taupe">Kelola siklus pembersihan kamar dan inspeksi sebelum siap digunakan.</p>
        </div>
        <button type="button" onClick={() => { setFormOpen((value) => !value); setFeedback(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]">
          <Plus size={17} aria-hidden="true" /> Buat tugas
        </button>
      </header>

      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}

      {formOpen && (
        <form onSubmit={createTask} className="grid gap-4 rounded-2xl border border-[#D8CEBF] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5 text-sm font-medium text-espresso">Kamar
            <select name="roomId" required disabled={roomOptions.length === 0} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3">
              <option value="">Pilih kamar</option>
              {roomOptions.map((room) => <option key={room.id} value={room.id}>Kamar {room.roomNumber} · {room.roomType.name}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium text-espresso">Petugas <span className="font-normal text-taupe">(opsional)</span>
            <input name="assignedTo" maxLength={100} placeholder="Nama petugas" className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-espresso sm:col-span-2">Catatan <span className="font-normal text-taupe">(opsional)</span>
            <input name="notes" maxLength={1000} placeholder="Catatan pekerjaan" className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" />
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            {roomOptions.length === 0 && <p role="status" className="mb-3 text-sm text-taupe">Belum ada kamar tersedia untuk dibuatkan tugas.</p>}
            <button type="submit" disabled={working !== "" || roomOptions.length === 0} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:opacity-50">
              {working === "create" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
              {working === "create" ? "Membuat tugas..." : "Simpan tugas"}
            </button>
          </div>
        </form>
      )}

      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center">
          <Sparkles className="mx-auto text-forest" size={30} aria-hidden="true" />
          <h2 className="mt-4 font-semibold text-espresso">Belum ada tugas housekeeping</h2>
          <p className="mt-2 text-sm text-taupe">Tugas baru akan muncul setelah dibuat oleh staf.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tasks.map((task) => {
            const nextStatus: HousekeepingStatus | null = task.status === "PENDING"
              ? "IN_PROGRESS"
              : task.status === "IN_PROGRESS" ? "CLEAN" : task.status === "CLEAN" ? "INSPECTED" : null;
            const actionLabel = nextStatus === "IN_PROGRESS" ? "Mulai" : nextStatus === "CLEAN" ? "Tandai bersih" : "Lulus inspeksi";
            return (
              <article key={task.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#80603D]">{task.room.roomType.name}</p>
                    <h2 className="mt-1 text-lg font-semibold text-espresso">Kamar {task.room.roomNumber}</h2>
                  </div>
                  <StatusBadge tone={housekeepingStatuses[task.status].tone}>{housekeepingStatuses[task.status].label}</StatusBadge>
                </div>
                <p className="mt-3 min-h-10 text-sm leading-5 text-taupe">{task.notes || "Tidak ada catatan khusus."}</p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F1ECE4] pt-4">
                  <div className="text-xs text-taupe">
                    <p>{task.assignedTo ? `Petugas: ${task.assignedTo}` : "Belum ditugaskan"}</p>
                    <p className="mt-1">{new Date(task.createdAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
                  </div>
                  {nextStatus && (
                    <button type="button" disabled={working !== ""} onClick={() => void updateTask(task, nextStatus)} className="inline-flex min-h-10 items-center gap-2 rounded-md bg-forest px-3 text-xs font-semibold text-white disabled:opacity-50">
                      {working === task.id ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
                      {working === task.id ? "Menyimpan..." : actionLabel}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
