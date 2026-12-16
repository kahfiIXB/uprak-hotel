import { getSession } from "@/src/lib/auth/session";
import { SiteNavigation } from "@/src/components/public/site-navigation";

export async function SiteHeader() {
  const session = await getSession();
  const commonLinks = [
    { href: "/rooms", label: "Kamar" },
    { href: "/facilities", label: "Fasilitas" },
    { href: "/gallery", label: "Galeri" },
  ];
  const accountLinks = session?.role === "CUSTOMER"
    ? [
        { href: "/account", label: "Akun saya" },
        { href: "/reservations", label: "Reservasi" },
        { href: "/rooms#room-search", label: "Pesan kamar", primary: true },
      ]
    : session && ["ADMIN", "MANAGER", "STAFF"].includes(session.role)
      ? [{ href: "/dashboard", label: "Dashboard" }]
      : [
          { href: "/login", label: "Masuk" },
          { href: "/register", label: "Daftar", primary: true },
        ];
  return <SiteNavigation links={[...commonLinks, ...accountLinks]} showLogout={session?.role === "CUSTOMER"} />;
}
