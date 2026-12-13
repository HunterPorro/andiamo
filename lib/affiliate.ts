export type OutProvider =
  | "booking"
  | "airbnb"
  | "hostel"
  | "expedia"
  | "vrbo"
  | "skyscanner"
  | "google"
  | "gyg"
  | "viator"
  | "ferryhopper"
  | "trainline"
  | "italo";

export type OutQuery = {
  provider: string;
  city?: string;
  checkin?: string;
  checkout?: string;
  adults?: string;
  origin?: string;
  destination?: string;
  depart?: string;
  ret?: string;
  returnFrom?: string;
  q?: string;
};

function yymmdd(iso: string) {
  return iso.slice(2).replace(/-/g, "");
}

function marker(url: URL) {
  const value = process.env.TRAVELPAYOUTS_MARKER?.trim();
  if (value) url.searchParams.set("marker", value);
  return url.toString();
}

export function feePercent() {
  const n = Number(process.env.PLATFORM_FEE_PERCENT || 0);
  return Number.isFinite(n) && n > 0 ? Math.min(30, n) : 0;
}

export function affiliateFlags() {
  return {
    stripe: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    feePercent: feePercent(),
    travelpayouts: Boolean(process.env.TRAVELPAYOUTS_TOKEN?.trim()),
    booking: Boolean(process.env.BOOKING_AID?.trim()),
    expedia: Boolean(process.env.EXPEDIA_AFFILIATE?.trim()),
    gyg: Boolean(process.env.GYG_PARTNER_ID?.trim()),
    viator: Boolean(process.env.VIATOR_PID?.trim()),
  };
}

export function outbound(query: OutQuery) {
  const provider = query.provider as OutProvider;
  const city = query.city || "Rome";
  const checkin = query.checkin || "2027-06-05";
  const checkout = query.checkout || "2027-06-12";
  const adults = query.adults || "4";
  const origin = (query.origin || "PHL").toLowerCase();
  const destination = (query.destination || "FCO").toLowerCase();
  const depart = query.depart || checkin;
  const ret = query.ret || checkout;
  const returnFrom = (query.returnFrom || "").toLowerCase();
  const q = query.q || city;

  if (provider === "booking") {
    const url = new URL("https://www.booking.com/searchresults.html");
    url.searchParams.set("ss", city);
    url.searchParams.set("checkin", checkin);
    url.searchParams.set("checkout", checkout);
    url.searchParams.set("group_adults", adults);
    url.searchParams.set("no_rooms", "1");
    const aid = process.env.BOOKING_AID?.trim();
    if (aid) url.searchParams.set("aid", aid);
    return { url: url.toString(), commissioned: Boolean(aid), label: "Booking.com" };
  }
  if (provider === "airbnb") {
    const url = new URL(`https://www.airbnb.com/s/${encodeURIComponent(city)}/homes`);
    url.searchParams.set("checkin", checkin);
    url.searchParams.set("checkout", checkout);
    url.searchParams.set("adults", adults);
    return { url: url.toString(), commissioned: false, label: "Airbnb" };
  }
  if (provider === "hostel") {
    const url = new URL("https://www.hostelworld.com/s");
    url.searchParams.set("q", city);
    url.searchParams.set("from", checkin);
    url.searchParams.set("to", checkout);
    url.searchParams.set("guests", "1");
    return { url: url.toString(), commissioned: false, label: "Hostelworld" };
  }
  if (provider === "expedia" || provider === "vrbo") {
    const host = provider === "vrbo" ? "https://www.vrbo.com/search" : "https://www.expedia.com/Hotel-Search";
    const url = new URL(host);
    url.searchParams.set("destination", city);
    url.searchParams.set("startDate", checkin);
    url.searchParams.set("endDate", checkout);
    url.searchParams.set("adults", adults);
    const camref = process.env.EXPEDIA_AFFILIATE?.trim();
    if (camref) url.searchParams.set("camref", camref);
    return { url: url.toString(), commissioned: Boolean(camref), label: provider === "vrbo" ? "Vrbo" : "Expedia" };
  }
  if (provider === "google") {
    const openJaw = returnFrom && returnFrom !== destination;
    const text = openJaw
      ? `Flights from ${origin.toUpperCase()} to ${destination.toUpperCase()} on ${depart} and from ${returnFrom.toUpperCase()} to ${origin.toUpperCase()} on ${ret}`
      : `Flights from ${origin.toUpperCase()} to ${destination.toUpperCase()} on ${depart} through ${ret}`;
    const url = new URL("https://www.google.com/travel/flights");
    url.searchParams.set("q", text);
    url.searchParams.set("curr", "USD");
    return { url: url.toString(), commissioned: false, label: "Google Flights" };
  }
  if (provider === "skyscanner") {
    const path =
      returnFrom && returnFrom !== destination
        ? `${origin}/${destination}/${yymmdd(depart)}/${returnFrom}/${origin}/${yymmdd(ret)}`
        : `${origin}/${destination}/${yymmdd(depart)}/${yymmdd(ret)}`;
    const url = new URL(`https://www.skyscanner.com/transport/flights/${path}/`);
    url.searchParams.set("adultsv2", adults);
    url.searchParams.set("currency", "USD");
    return { url: marker(url), commissioned: Boolean(process.env.TRAVELPAYOUTS_MARKER?.trim()), label: "Skyscanner" };
  }
  if (provider === "gyg") {
    const url = new URL("https://www.getyourguide.com/s/");
    url.searchParams.set("q", q);
    const partner = process.env.GYG_PARTNER_ID?.trim();
    if (partner) url.searchParams.set("partner_id", partner);
    return { url: url.toString(), commissioned: Boolean(partner), label: "GetYourGuide" };
  }
  if (provider === "viator") {
    const url = new URL("https://www.viator.com/searchResults/all");
    url.searchParams.set("text", q);
    const pid = process.env.VIATOR_PID?.trim();
    if (pid) url.searchParams.set("pid", pid);
    return { url: url.toString(), commissioned: Boolean(pid), label: "Viator" };
  }
  if (provider === "ferryhopper") {
    return { url: "https://www.ferryhopper.com/en", commissioned: false, label: "Ferryhopper" };
  }
  if (provider === "trainline") {
    return { url: "https://www.thetrainline.com/", commissioned: false, label: "Trainline" };
  }
  return { url: "https://www.italotreno.com/en", commissioned: false, label: "Italo" };
}
