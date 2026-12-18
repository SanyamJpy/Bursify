import { useState } from "react";
import "./App.css";

const rooms = [
  { id: "room-1", name: "Room 01", detail: "Ground floor · Piano" },
  { id: "room-2", name: "Room 02", detail: "Ground floor · Guitar" },
  { id: "room-3", name: "Room 03", detail: "First floor · Drums" },
  { id: "room-4", name: "Room 04", detail: "First floor · Open space" },
];

const today = new Date();
const pad = (value) => String(value).padStart(2, "0");
const dateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const addDays = (date, amount) => {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
};
const formatTime = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
};
const formatDuration = (start, end) => {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  const minutes = endHour * 60 + endMinute - startHour * 60 - startMinute;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `${hours ? `${hours}h` : ""}${remainder ? ` ${remainder}m` : ""}`.trim();
};
const formatDay = (date, options) => date.toLocaleDateString("en-US", options);

const initialBookings = [
  {
    id: 1,
    roomId: "room-1",
    date: dateKey(today),
    start: "09:00",
    end: "10:30",
    name: "Alex Morgan",
    mine: false,
  },
  {
    id: 2,
    roomId: "room-1",
    date: dateKey(today),
    start: "14:00",
    end: "15:30",
    name: "Jamie Lee",
    mine: false,
  },
  {
    id: 3,
    roomId: "room-1",
    date: dateKey(today),
    start: "17:00",
    end: "18:30",
    name: "Sam Rivera",
    mine: false,
  },
  {
    id: 4,
    roomId: "room-2",
    date: dateKey(today),
    start: "10:00",
    end: "11:00",
    name: "Taylor Kim",
    mine: false,
  },
  {
    id: 5,
    roomId: "room-2",
    date: dateKey(today),
    start: "13:00",
    end: "14:30",
    name: "You",
    mine: true,
  },
  {
    id: 6,
    roomId: "room-3",
    date: dateKey(today),
    start: "11:30",
    end: "13:00",
    name: "Jordan Park",
    mine: false,
  },
  {
    id: 7,
    roomId: "room-3",
    date: dateKey(today),
    start: "16:00",
    end: "17:00",
    name: "Casey Jones",
    mine: false,
  },
  {
    id: 8,
    roomId: "room-4",
    date: dateKey(today),
    start: "15:00",
    end: "16:00",
    name: "Riley Chen",
    mine: false,
  },
  {
    id: 9,
    roomId: "room-3",
    date: dateKey(addDays(today, 1)),
    start: "10:00",
    end: "11:30",
    name: "Alex Morgan",
    mine: false,
  },
  {
    id: 10,
    roomId: "room-2",
    date: dateKey(addDays(today, 2)),
    start: "14:00",
    end: "15:00",
    name: "Taylor Kim",
    mine: false,
  },
];

const initialUpdates = [
  {
    id: 1,
    text: "Jamie Lee extended their Room 01 session",
    time: "Today · 2:15 PM",
  },
  {
    id: 2,
    text: "Room 03 booking cancelled by Jordan Park",
    time: "Yesterday · 6:40 PM",
  },
];

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "user")
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c.7-3.1 3.2-5 7-5s6.3 1.9 7 5" />
      </svg>
    );
  if (name === "chevron")
    return (
      <svg {...common}>
        <path d="m8 10 4 4 4-4" />
      </svg>
    );
  if (name === "clock")
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  if (name === "calendar")
    return (
      <svg {...common}>
        <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
        <path d="M8 3v4M16 3v4M3.5 10h17" />
      </svg>
    );
  if (name === "home")
    return (
      <svg {...common}>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" />
      </svg>
    );
  if (name === "plus")
    return (
      <svg {...common}>
        <path d="M12 5v14M5 12h14" />
      </svg>
    );
  if (name === "list")
    return (
      <svg {...common}>
        <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
      </svg>
    );
  if (name === "close")
    return (
      <svg {...common}>
        <path d="m18 6-12 12M6 6l12 12" />
      </svg>
    );
  return null;
}

function App() {
  const todayKey = dateKey(today);
  const weekStart = addDays(today, -((today.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedRoom, setSelectedRoom] = useState(rooms[0].id);
  const [bookings, setBookings] = useState(initialBookings);
  const [updates, setUpdates] = useState(initialUpdates);
  const [activeTab, setActiveTab] = useState("rooms");
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");

  const currentDate = new Date(`${selectedDate}T12:00:00`);
  const dayBookings = bookings
    .filter(
      (booking) =>
        booking.roomId === selectedRoom && booking.date === selectedDate,
    )
    .sort((a, b) => a.start.localeCompare(b.start));
  const myBookings = bookings
    .filter((booking) => booking.mine && booking.date === selectedDate)
    .sort((a, b) => a.start.localeCompare(b.start));

  function openBooking(booking = null) {
    const nextStart = new Date();
    nextStart.setMinutes(0, 0, 0);
    nextStart.setHours(nextStart.getHours() + 1);
    if (nextStart.getHours() === 23) {
      nextStart.setDate(nextStart.getDate() + 1);
      nextStart.setHours(9);
    }
    const requestedDate = selectedDate < todayKey ? todayKey : selectedDate;
    const useNextHour = !booking && requestedDate === todayKey;
    setDialog({
      id: booking?.id ?? null,
      roomId: booking?.roomId ?? selectedRoom,
      date: booking?.date ?? (useNextHour ? dateKey(nextStart) : requestedDate),
      start:
        booking?.start ??
        (useNextHour ? `${pad(nextStart.getHours())}:00` : "09:00"),
      end:
        booking?.end ??
        (useNextHour ? `${pad((nextStart.getHours() + 1) % 24)}:00` : "10:00"),
    });
    setNotice("");
  }

  function saveBooking(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const next = {
      id: dialog.id ?? Date.now(),
      roomId: formData.get("roomId"),
      date: formData.get("date"),
      start: formData.get("start"),
      end: formData.get("end"),
      name: "You",
      mine: true,
    };

    if (next.start >= next.end) {
      setNotice("Choose an end time that comes after the start time.");
      return;
    }
    if (
      next.date < todayKey ||
      (next.date === todayKey &&
        next.start <= `${pad(today.getHours())}:${pad(today.getMinutes())}`)
    ) {
      setNotice("Choose a time later than now.");
      return;
    }
    const overlaps = bookings.some(
      (booking) =>
        booking.id !== next.id &&
        booking.roomId === next.roomId &&
        booking.date === next.date &&
        next.start < booking.end &&
        next.end > booking.start,
    );
    if (overlaps) {
      setNotice(
        "That room is already booked during this time. Try another time or room.",
      );
      return;
    }

    setBookings((current) =>
      dialog.id
        ? current.map((booking) => (booking.id === dialog.id ? next : booking))
        : [...current, next],
    );
    setSelectedDate(next.date);
    setSelectedRoom(next.roomId);
    setActiveTab("rooms");
    setDialog(null);
    setUpdates((current) => [
      {
        id: Date.now(),
        text: `${dialog.id ? "Booking updated" : "New booking"} · ${rooms.find((room) => room.id === next.roomId).name}`,
        time: `Today · ${formatTime(next.start)}`,
      },
      ...current,
    ]);
  }

  function cancelBooking(booking) {
    setBookings((current) => current.filter((item) => item.id !== booking.id));
    setUpdates((current) => [
      {
        id: Date.now(),
        text: `Booking cancelled · ${rooms.find((room) => room.id === booking.roomId).name}`,
        time: "Just now",
      },
      ...current,
    ]);
  }

  function getRoomAvailability(roomId) {
    const nowTime = `${pad(today.getHours())}:${pad(today.getMinutes())}`;
    const roomBookings = bookings
      .filter(
        (booking) => booking.roomId === roomId && booking.date === todayKey,
      )
      .sort((a, b) => a.start.localeCompare(b.start));
    const ongoing = roomBookings.find(
      (booking) => booking.start <= nowTime && booking.end > nowTime,
    );
    if (ongoing) return null;
    const next = roomBookings.find((booking) => booking.start > nowTime);
    return next
      ? `Free until ${formatTime(next.start)}`
      : "Free for the rest of today";
  }

  const selectedRoomInfo = rooms.find((room) => room.id === selectedRoom);

  return (
    <div className="app-shell">
      <main className="page">
        <header className="topbar">
          <a
            className="brand"
            href="#rooms"
            onClick={() => setActiveTab("rooms")}
            aria-label="Roomly home"
          >
            <span className="brand-mark">b</span>
            <span>
              Bursify<span className="brand-period">.</span>
            </span>
          </a>
          <button
            className="profile-button"
            onClick={() => setDialog({ profile: true })}
            aria-label="Open profile"
          >
            <span className="profile-avatar">S</span>
            <span className="profile-name">Sanyam</span>
            <Icon name="chevron" size={16} />
          </button>
        </header>

        <section
          className={
            activeTab === "bookings" ? "rooms-content-hidden" : "welcome"
          }
        >
          <div>
            <p className="eyebrow">
              {formatDay(today, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
            <h1>
              Find your <span>flow.</span>
            </h1>
            <p className="welcome-copy">Music is a language without words.</p>
            <b className="welcome-copy">- a wise man</b>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <span className="art-sun" />
            <span className="art-note">♪</span>
            <span className="art-wave art-wave-one" />
            <span className="art-wave art-wave-two" />
          </div>
        </section>

        <section
          className={
            activeTab === "bookings" ? "rooms-content-hidden" : "day-section"
          }
          aria-label="Choose a day"
        >
          <div className="section-heading">
            <h2>This week</h2>
            <span className="month-label">
              {formatDay(currentDate, { month: "long", year: "numeric" })}
            </span>
          </div>
          <div className="day-picker">
            {week.map((date) => {
              const key = dateKey(date);
              const selected = key === selectedDate;
              return (
                <button
                  className={`day-button${selected ? " is-selected" : ""}${key === todayKey ? " is-today" : ""}`}
                  key={key}
                  onClick={() => {
                    setSelectedDate(key);
                    setActiveTab("rooms");
                  }}
                  aria-pressed={selected}
                >
                  <span>{formatDay(date, { weekday: "short" })}</span>
                  <strong>{date.getDate()}</strong>
                  {key === todayKey && <i />}
                </button>
              );
            })}
          </div>
        </section>

        <section
          className={
            activeTab === "bookings"
              ? "rooms-content-hidden"
              : "availability-section"
          }
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">A spot is waiting</p>
              <h2>Free right now</h2>
            </div>
            <span className="live-indicator">
              <i /> Live
            </span>
          </div>
          <div className="availability-list">
            {rooms.map((room, index) => {
              const availability = getRoomAvailability(room.id);
              return (
                availability && (
                  <button
                    key={room.id}
                    className={`availability-card${selectedRoom === room.id ? " room-active" : ""}`}
                    onClick={() => {
                      setSelectedRoom(room.id);
                      setActiveTab("rooms");
                    }}
                  >
                    <span className={`room-icon room-color-${index + 1}`}>
                      <Icon name="home" size={19} />
                    </span>
                    <span className="room-info">
                      <strong>{room.name}</strong>
                      <small>{room.detail}</small>
                    </span>
                    <span className="free-until">
                      <i />
                      {availability}
                    </span>
                  </button>
                )
              );
            })}
            {!rooms.some((room) => getRoomAvailability(room.id)) && (
              <p className="empty-note">
                All rooms are booked right now. Check back soon.
              </p>
            )}
          </div>
        </section>

        <section
          className={
            activeTab === "bookings"
              ? "rooms-content-hidden"
              : "schedule-section"
          }
          id="rooms"
        >
          <div className="section-heading schedule-heading">
            <div>
              <p className="eyebrow">
                {selectedDate === todayKey
                  ? "Here's the plan"
                  : formatDay(currentDate, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
              </p>
              <h2>Room schedule</h2>
            </div>
            <button className="book-button" onClick={() => openBooking()}>
              <Icon name="plus" size={17} /> Book time
            </button>
          </div>
          <div className="room-tabs" aria-label="Choose a room">
            {rooms.map((room) => (
              <button
                key={room.id}
                className={`room-tab${selectedRoom === room.id ? " is-active" : ""}`}
                onClick={() => setSelectedRoom(room.id)}
                aria-pressed={selectedRoom === room.id}
              >
                {room.name}
              </button>
            ))}
          </div>
          <div className="schedule-card">
            <div className="schedule-card-head">
              <div>
                <strong>{selectedRoomInfo.name}</strong>
                <span>{selectedRoomInfo.detail}</span>
              </div>
              <span className="schedule-date">
                <Icon name="calendar" size={15} />
                {formatDay(currentDate, { month: "short", day: "numeric" })}
              </span>
            </div>
            {dayBookings.length ? (
              <div className="timeline">
                {dayBookings.map((booking) => (
                  <div
                    className={`timeline-row${booking.mine ? " is-mine" : ""}`}
                    key={booking.id}
                  >
                    <div className="time-label">
                      <strong>{formatTime(booking.start)}</strong>
                      <span>{formatTime(booking.end)}</span>
                    </div>
                    <div className="timeline-track">
                      <i />
                    </div>
                    <div className="booking-detail">
                      <strong>
                        {booking.name === "You"
                          ? "My practice"
                          : `${booking.name}`}
                      </strong>
                      <span>
                        <Icon name="clock" size={13} />{" "}
                        {formatTime(booking.start)} – {formatTime(booking.end)}
                      </span>
                    </div>
                    <span className="booking-duration">
                      {formatDuration(booking.start, booking.end)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="schedule-empty">
                <span className="empty-icon">
                  <Icon name="clock" size={20} />
                </span>
                <strong>A clear day ahead</strong>
                <span>No bookings yet. Make this room yours for a while.</span>
                <button onClick={() => openBooking()}>Book this room</button>
              </div>
            )}
          </div>
        </section>

        <section
          className={`${activeTab === "bookings" ? "rooms-content-hidden" : "updates-card"}${updatesOpen ? " updates-expanded" : ""}`}
        >
          <button
            className="updates-toggle"
            onClick={() => setUpdatesOpen((open) => !open)}
            aria-expanded={updatesOpen}
          >
            <span className="updates-icon">
              <Icon name="calendar" size={18} />
            </span>
            <span className="updates-copy">
              <strong>Booking updates</strong>
              <small>Recent changes around your rooms</small>
            </span>
            <span className="updates-count">{updates.length}</span>
            <Icon name="chevron" size={18} />
          </button>
          {updatesOpen && (
            <div className="updates-list">
              {updates.slice(0, 4).map((update) => (
                <div className="update-item" key={update.id}>
                  <span className="update-dot" />
                  <span>
                    <strong>{update.text}</strong>
                    <small>{update.time}</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {activeTab === "bookings" && (
          <section className="my-bookings-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Your practice time</p>
                <h2>My bookings</h2>
              </div>
              <span className="booking-count">
                {myBookings.length}{" "}
                {selectedDate === todayKey ? "today" : "this day"}
              </span>
            </div>
            {myBookings.length ? (
              myBookings.map((booking) => (
                <article className="my-booking-card" key={booking.id}>
                  <span className="my-booking-date">
                    {formatTime(booking.start).replace(/ [AP]M$/, "")}
                    <small>{formatTime(booking.start).slice(-2)}</small>
                  </span>
                  <div className="my-booking-info">
                    <strong>
                      {rooms.find((room) => room.id === booking.roomId).name}
                    </strong>
                    <span>
                      {formatTime(booking.start)} – {formatTime(booking.end)}
                    </span>
                  </div>
                  <button
                    onClick={() => openBooking(booking)}
                    className="text-button"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => cancelBooking(booking)}
                    className="text-button cancel-button"
                  >
                    Cancel
                  </button>
                </article>
              ))
            ) : (
              <div className="no-bookings">
                <span>
                  No bookings for{" "}
                  {selectedDate === todayKey
                    ? "today"
                    : formatDay(currentDate, { weekday: "long" })}
                  .
                </span>
                <button onClick={() => openBooking()}>Book a room</button>
              </div>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          className={activeTab === "rooms" ? "nav-active" : ""}
          onClick={() => setActiveTab("rooms")}
        >
          <Icon name="home" size={20} />
          <span>Rooms</span>
        </button>
        <button
          className="nav-book"
          onClick={() => openBooking()}
          aria-label="Book time"
        >
          <span>
            <Icon name="plus" size={23} />
          </span>
        </button>
        <button
          className={activeTab === "bookings" ? "nav-active" : ""}
          onClick={() => {
            setSelectedDate(todayKey);
            setActiveTab("bookings");
          }}
        >
          <Icon name="list" size={20} />
          <span>My bookings</span>
        </button>
      </nav>

      {dialog?.profile && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialog(null);
          }}
        >
          <section
            className="dialog profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-title"
          >
            <button
              className="dialog-close"
              onClick={() => setDialog(null)}
              aria-label="Close"
            >
              <Icon name="close" />
            </button>
            <span className="large-avatar">S</span>
            <p className="eyebrow">Your account</p>
            <h2 id="profile-title">Sanyam Jain</h2>
            <p className="profile-placeholder">
              Your profile settings will live here. For now, you're signed in as
              a practice-room member.
            </p>
            <button className="dialog-primary" onClick={() => setDialog(null)}>
              Sounds good
            </button>
          </section>
        </div>
      )}

      {dialog && !dialog.profile && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialog(null);
          }}
        >
          <form className="dialog booking-dialog" onSubmit={saveBooking}>
            <div className="dialog-header">
              <div>
                <p className="eyebrow">
                  {dialog.id ? "Make a change" : "Your next session"}
                </p>
                <h2>{dialog.id ? "Edit booking" : "Book a room"}</h2>
              </div>
              <button
                type="button"
                className="dialog-close"
                onClick={() => setDialog(null)}
                aria-label="Close"
              >
                <Icon name="close" />
              </button>
            </div>
            <label className="field-label" htmlFor="booking-room">
              Room
            </label>
            <select
              id="booking-room"
              name="roomId"
              defaultValue={dialog.roomId}
            >
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} · {room.detail.split("· ")[1]}
                </option>
              ))}
            </select>
            <label className="field-label" htmlFor="booking-date">
              Day
            </label>
            <input
              id="booking-date"
              name="date"
              type="date"
              min={todayKey}
              defaultValue={dialog.date}
              required
            />
            <div className="time-fields">
              <div>
                <label className="field-label" htmlFor="booking-start">
                  From
                </label>
                <input
                  id="booking-start"
                  name="start"
                  type="time"
                  defaultValue={dialog.start}
                  required
                />
              </div>
              <div>
                <label className="field-label" htmlFor="booking-end">
                  Until
                </label>
                <input
                  id="booking-end"
                  name="end"
                  type="time"
                  defaultValue={dialog.end}
                  required
                />
              </div>
            </div>
            <p className="form-hint">
              <Icon name="clock" size={15} /> Pick any time that works. No fixed
              slots.
            </p>
            {notice && (
              <p className="form-error" role="alert">
                {notice}
              </p>
            )}
            <button className="dialog-primary" type="submit">
              {dialog.id ? "Save changes" : "Confirm booking"} <span>→</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
