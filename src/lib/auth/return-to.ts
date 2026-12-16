const RETURN_TO_ORIGIN = "https://uprakhotel.invalid";

export function getSafeCustomerReturnTo(value: string | null | undefined) {
  if (!value) return null;

  try {
    const destination = new URL(value, RETURN_TO_ORIGIN);
    if (
      destination.origin !== RETURN_TO_ORIGIN ||
      destination.pathname !== "/rooms" ||
      (destination.hash !== "" && destination.hash !== "#room-search")
    ) {
      return null;
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
}
