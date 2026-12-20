import { Temporal } from "@js-temporal/polyfill";
import {
  addBerlinDays,
  berlinClockTime,
  berlinDateKey,
  berlinStartOfDay,
} from "./berlinTime";
import { supabase } from "./supabase";

const eventLabels = {
  booking_created: "New booking",
  booking_updated: "Booking updated",
  booking_cancelled: "Booking cancelled",
  room_freed_early: "Room freed early",
};

function mapBooking(row, mine = false) {
  return {
    id: row.id,
    roomId: row.room_id,
    name: row.display_name,
    date: berlinDateKey(row.starts_at),
    endDate: berlinDateKey(row.ends_at),
    start: berlinClockTime(row.starts_at),
    end: berlinClockTime(row.ends_at),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    note: row.note ?? "",
    status: row.status,
    done: row.status === "released_early",
    mine,
  };
}

export async function loadBookingData() {
  const today = berlinDateKey();
  const rangeStart = berlinStartOfDay(addBerlinDays(today, -7)).toString();
  const rangeEnd = berlinStartOfDay(addBerlinDays(today, 22)).toString();
  const eventsSince = Temporal.Now.instant()
    .subtract({ hours: 24 })
    .toString();

  const [roomsResult, bookingsResult, ownBookingsResult, eventsResult] =
    await Promise.all([
      supabase
        .from("rooms")
        .select("id, name, details, sort_order")
        .order("sort_order"),
      supabase
        .from("bookings")
        .select(
          "id, room_id, display_name, starts_at, ends_at, note, status",
        )
        .lt("starts_at", rangeEnd)
        .gt("ends_at", rangeStart)
        .order("starts_at"),
      supabase.rpc("get_my_bookings"),
      supabase
        .from("booking_events")
        .select(
          "id, room_id, actor_display_name, event_type, booking_starts_at, booking_ends_at, created_at",
        )
        .gte("created_at", eventsSince)
        .order("created_at", { ascending: false }),
    ]);

  const firstFailure = [
    ["Rooms", roomsResult.error],
    ["Shared schedule", bookingsResult.error],
    ["My bookings", ownBookingsResult.error],
    ["Booking updates", eventsResult.error],
  ].find(([, error]) => error);
  if (firstFailure) {
    const [request, error] = firstFailure;
    return {
      data: null,
      error: new Error(`${request} (${error.code ?? "unknown"}): ${error.message}`),
    };
  }

  const rooms = roomsResult.data.map((room) => ({
    id: room.id,
    name: room.name,
    detail: room.details,
  }));
  const roomNames = new Map(rooms.map((room) => [room.id, room.name]));
  const myBookingRows = ownBookingsResult.data ?? [];
  const myBookingIds = new Set(myBookingRows.map((booking) => booking.id));
  const bookings = (bookingsResult.data ?? []).map((booking) =>
    mapBooking(booking, myBookingIds.has(booking.id)),
  );
  const myBookings = myBookingRows.map((booking) =>
    mapBooking(booking, true),
  );
  const updates = (eventsResult.data ?? []).map((event) => ({
    id: event.id,
    action: eventLabels[event.event_type] ?? "Booking update",
    roomName: roomNames.get(event.room_id) ?? "Practice room",
    person: event.actor_display_name,
    bookingDate: berlinDateKey(event.booking_starts_at),
    bookingEndDate: berlinDateKey(event.booking_ends_at),
    bookingStart: berlinClockTime(event.booking_starts_at),
    bookingEnd: berlinClockTime(event.booking_ends_at),
    createdAt: Date.parse(event.created_at),
  }));

  return {
    data: { rooms, bookings, myBookings, updates },
    error: null,
  };
}
