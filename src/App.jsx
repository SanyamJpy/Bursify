import { Temporal } from "@js-temporal/polyfill";
import { useEffect, useRef, useState } from "react";
import { AuthGate } from "./auth/AuthGate";
import { loadBookingData } from "./lib/bookingData";
import {
  addBerlinDays,
  berlinClockTime,
  berlinDateForDisplay,
  berlinDateKey,
  berlinStartOfDay,
  berlinWallTimeToInstant,
  BERLIN_TIME_ZONE,
} from "./lib/berlinTime";
import { supabase } from "./lib/supabase";
import { useSupabaseAuth } from "./auth/useSupabaseAuth";
import { LanguagePicker } from "./lib/LanguagePicker";
import { PasswordInput } from "./lib/PasswordInput";
import { useLanguage } from "./lib/useLanguage";
import "./App.css";

const pad = (value) => String(value).padStart(2, "0");
const dateKey = berlinDateKey;
const addDays = (date, amount) =>
  berlinDateForDisplay(addBerlinDays(dateKey(date), amount));
const localeFor = (language) => (language === "de" ? "de-DE" : "en-US");
const formatTime = (time, language = "en") => {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(Date.UTC(2000, 0, 1, hours, minutes)).toLocaleTimeString(
    localeFor(language),
    {
      hour: language === "de" ? "2-digit" : "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    },
  );
};
const formatDuration = (start, end, language = "en") => {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  const minutes = endHour * 60 + endMinute - startHour * 60 - startMinute;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return language === "de"
    ? `${hours ? `${hours} Std.` : ""}${remainder ? ` ${remainder} Min.` : ""}`.trim()
    : `${hours ? `${hours}h` : ""}${remainder ? ` ${remainder}m` : ""}`.trim();
};
const formatDay = (date, options, language = "en") =>
  date.toLocaleDateString(localeFor(language), { ...options, timeZone: "UTC" });
const formatBookingClockRange = (booking, language = "en") =>
  `${formatTime(booking.start, language)} – ${formatTime(booking.end, language)}${
    booking.endDate !== booking.date
      ? ` (+${formatDay(
          berlinDateForDisplay(booking.endDate),
          {
            weekday: "short",
          },
          language,
        )})`
      : ""
  }`;
const formatBookingPeriod = (date, start, end, endDate = date, language, t) => {
  const dateLabel =
    date === berlinDateKey()
      ? t("Today")
      : formatDay(
          berlinDateForDisplay(date),
          {
            weekday: "short",
            month: "short",
            day: "numeric",
          },
          language,
        );
  const endLabel =
    endDate !== date
      ? ` (+${formatDay(
          berlinDateForDisplay(endDate),
          {
            weekday: "short",
            month: "short",
            day: "numeric",
          },
          language,
        )})`
      : "";
  return `${dateLabel} · ${formatTime(start, language)} – ${formatTime(end, language)}${endLabel}`;
};
const formatUpdateAge = (createdAt, currentTime, language, t) => {
  const minutes = Math.floor((currentTime - createdAt) / 60000);
  if (minutes < 1) return t("Just now");
  if (minutes < 60) return t("{count}m ago", { count: minutes });
  return t("{count}h ago", { count: Math.floor(minutes / 60) });
};

const updateRetentionMs = 24 * 60 * 60 * 1000;
const scheduleHours = Array.from({ length: 24 }, (_, hour) => hour);
const fullDayHourHeight = 52;

const initialClockTime = Date.now();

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
  if (name === "sun")
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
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
  if (name === "refresh")
    return (
      <svg {...common}>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
      </svg>
    );
  return null;
}

function DataStatus({ title, message, onRetry }) {
  const { t } = useLanguage();
  return (
    <main className="auth-page">
      <section className="auth-card" role="status">
        <span className="auth-brand-mark">B</span>
        <p className="eyebrow">BursiFrei · {t("Practice rooms")}</p>
        <h1>{title}</h1>
        <p className="auth-message">{message}</p>
        {onRetry && (
          <button className="dialog-primary" onClick={onRetry}>
            {t("Retry")}
          </button>
        )}
      </section>
    </main>
  );
}

function App() {
  const auth = useSupabaseAuth();
  const { language, setLanguage, t } = useLanguage();
  const [languageError, setLanguageError] = useState("");
  const currentUserName = auth.profile?.display_name || t("Resident");
  const firstName = currentUserName.split(/\s+/)[0];
  const [currentTime, setCurrentTime] = useState(initialClockTime);
  const todayKey = berlinDateKey(currentTime);
  const today = berlinDateForDisplay(todayKey);
  const maxBookingDate = dateKey(addDays(today, 21));
  const weekStart = addDays(
    today,
    -(Temporal.PlainDate.from(todayKey).dayOfWeek - 1),
  );
  const week = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedRoom, setSelectedRoom] = useState("room-1");
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [myBookingRows, setMyBookings] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [dataUserId, setDataUserId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [mutationLoading, setMutationLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [activeTab, setActiveTab] = useState("rooms");
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [fullDayOpen, setFullDayOpen] = useState(false);
  const fullDayGridRef = useRef(null);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");
  const [profileName, setProfileName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [confirmAccountPassword, setConfirmAccountPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const time = (value) => formatTime(value, language);
  const day = (value, options) => formatDay(value, options, language);

  useEffect(() => {
    if (!auth.session) return;
    const savedLanguage =
      auth.session.user.user_metadata?.preferred_language === "de"
        ? "de"
        : "en";
    setLanguage(savedLanguage);
  }, [auth.session, setLanguage]);

  async function changeLanguage(nextLanguage) {
    setLanguage(nextLanguage);
    setLanguageError("");
    if (!auth.session) return;
    const { error } = await auth.setPreferredLanguage(nextLanguage);
    if (error)
      setLanguageError(
        t("Language preference could not be saved to your account."),
      );
  }

  async function refreshData() {
    const hasCurrentData = dataUserId === auth.session?.user.id;
    setRefreshing(true);
    setRefreshError("");
    try {
      const { data, error } = await loadBookingData();
      if (error) {
        if (hasCurrentData) setRefreshError(error.message);
        else setDataError(error.message);
        setDataLoading(false);
        return false;
      }
      setRooms(data.rooms);
      setBookings(data.bookings);
      setMyBookings(data.myBookings);
      setUpdates(data.updates);
      setDataUserId(auth.session?.user.id ?? null);
      setLastRefreshed(Date.now());
      setDataError("");
      setSelectedRoom((current) =>
        data.rooms.some((room) => room.id === current)
          ? current
          : data.rooms[0]?.id,
      );
      setDataLoading(false);
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t("Couldn't load booking data.");
      if (hasCurrentData) setRefreshError(message);
      else setDataError(message);
      setDataLoading(false);
      return false;
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!auth.session?.user.id || !auth.profile) return;
    let active = true;
    async function loadInitialData() {
      try {
        const { data, error } = await loadBookingData();
        if (!active) return;
        if (error) {
          setDataError(error.message);
        } else {
          setRooms(data.rooms);
          setBookings(data.bookings);
          setMyBookings(data.myBookings);
          setUpdates(data.updates);
          setDataUserId(auth.session.user.id);
          setLastRefreshed(Date.now());
          setSelectedRoom((current) =>
            data.rooms.some((room) => room.id === current)
              ? current
              : data.rooms[0]?.id,
          );
        }
      } catch (error) {
        if (!active) return;
        setDataError(
          error instanceof Error
            ? error.message
            : t("Couldn't load booking data."),
        );
      } finally {
        if (active) setDataLoading(false);
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [auth.session, auth.profile, t]);

  function retryDataLoad() {
    setDataError("");
    setDataLoading(true);
    refreshData();
  }

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      setCurrentTime(now);
      setUpdates((current) =>
        current.filter((update) => now - update.createdAt < updateRetentionMs),
      );
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!fullDayOpen || !fullDayGridRef.current) return;
    const now =
      Temporal.Instant.fromEpochMilliseconds(currentTime).toZonedDateTimeISO(
        BERLIN_TIME_ZONE,
      );
    const scrollToNow =
      selectedDate === now.toPlainDate().toString()
        ? ((now.hour * 60 + now.minute) / 60) * fullDayHourHeight - 160
        : 0;
    fullDayGridRef.current.scrollTop = Math.max(0, scrollToNow);
  }, [fullDayOpen, selectedDate, currentTime]);

  if (
    auth.recoveryMode ||
    auth.authLoading ||
    (auth.session && auth.profileLoading) ||
    !auth.session ||
    !auth.profile ||
    auth.authError ||
    auth.profileError
  ) {
    return <AuthGate auth={auth} />;
  }
  if (dataLoading) {
    return (
      <DataStatus
        title={t("Loading shared schedule")}
        message={t("Connecting to your development database…")}
      />
    );
  }
  if (dataError) {
    return (
      <DataStatus
        title={t("Couldn't load booking data")}
        message={dataError}
        onRetry={retryDataLoad}
      />
    );
  }
  if (dataUserId !== auth.session.user.id) {
    return (
      <DataStatus
        title={t("Loading shared schedule")}
        message={t("Switching to your account…")}
      />
    );
  }
  if (!rooms.length) {
    return (
      <DataStatus
        title={t("No practice rooms available")}
        message={t("The development database returned no active rooms.")}
        onRetry={retryDataLoad}
      />
    );
  }

  const currentDate = berlinDateForDisplay(selectedDate);
  const isSelectedDatePast = selectedDate < todayKey;
  const recentUpdates = updates
    .filter((update) => currentTime - update.createdAt < updateRetentionMs)
    .sort((a, b) => b.createdAt - a.createdAt);
  const dayStart = berlinStartOfDay(selectedDate);
  const dayEnd = berlinStartOfDay(addBerlinDays(selectedDate, 1));
  const dayBookings = bookings
    .filter(
      (booking) =>
        booking.roomId === selectedRoom &&
        Temporal.Instant.compare(
          Temporal.Instant.from(booking.endsAt),
          dayStart,
        ) > 0 &&
        Temporal.Instant.compare(
          Temporal.Instant.from(booking.startsAt),
          dayEnd,
        ) < 0,
    )
    .map((booking) => {
      const start = Temporal.Instant.from(booking.startsAt);
      const end = Temporal.Instant.from(booking.endsAt);
      const visibleStart =
        Temporal.Instant.compare(start, dayStart) < 0 ? dayStart : start;
      const visibleEnd =
        Temporal.Instant.compare(end, dayEnd) > 0 ? dayEnd : end;
      return {
        ...booking,
        date: selectedDate,
        start: berlinClockTime(visibleStart.toString()),
        end:
          Temporal.Instant.compare(visibleEnd, dayEnd) === 0
            ? "24:00"
            : berlinClockTime(visibleEnd.toString()),
      };
    })
    .sort((a, b) => a.start.localeCompare(b.start));
  const myBookings = [...myBookingRows].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
  );
  const todayBookings = myBookings.filter(
    (booking) => booking.date === todayKey,
  );
  const upcomingBookings = myBookings.filter(
    (booking) => booking.date > todayKey,
  );
  const bookingGroups = [
    { title: t("Today"), bookings: todayBookings },
    { title: t("Upcoming"), bookings: upcomingBookings },
  ].filter((group) => group.bookings.length > 0);

  function openBooking(booking = null) {
    let nextStart = Temporal.Now.zonedDateTimeISO(BERLIN_TIME_ZONE)
      .with({ minute: 0, second: 0, millisecond: 0, microsecond: 0 })
      .add({ hours: 1 });
    if (nextStart.hour >= 23) {
      nextStart = nextStart.add({ days: 1 }).with({ hour: 9 });
    }
    const defaultStart = nextStart.toPlainTime().toString({
      smallestUnit: "minute",
    });
    const defaultEnd = nextStart.add({ hours: 1 }).toPlainTime().toString({
      smallestUnit: "minute",
    });
    const requestedDate = selectedDate < todayKey ? todayKey : selectedDate;
    const useNextHour = !booking && requestedDate === todayKey;
    setDialog({
      id: booking?.id ?? null,
      roomId: booking?.roomId ?? selectedRoom,
      date:
        booking?.date ??
        (useNextHour ? nextStart.toPlainDate().toString() : requestedDate),
      start: booking?.start ?? (useNextHour ? defaultStart : "09:00"),
      end: booking?.end ?? (useNextHour ? defaultEnd : "10:00"),
      note: booking?.note ?? "",
    });
    setNotice("");
    setActionError("");
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileBusy(true);
    setProfileError("");
    setProfileMessage("");

    const shouldSecureAccount =
      auth.session.user.is_anonymous &&
      (accountEmail || accountPassword || confirmAccountPassword);
    if (shouldSecureAccount) {
      if (!accountEmail.trim()) {
        setProfileError(t("Enter the email address for this account."));
        setProfileBusy(false);
        return;
      }
      if (accountPassword.length < 8) {
        setProfileError(t("Use a password with at least 8 characters."));
        setProfileBusy(false);
        return;
      }
      if (accountPassword !== confirmAccountPassword) {
        setProfileError(t("The passwords don't match."));
        setProfileBusy(false);
        return;
      }
    }

    try {
      const { error: nameError } = await auth.saveDisplayName(profileName);
      if (nameError) {
        setProfileError(nameError.message);
        return;
      }
      await refreshData();

      if (shouldSecureAccount) {
        const { error: accountError } = await auth.convertAnonymousAccount(
          accountEmail,
          accountPassword,
        );
        if (accountError) {
          setProfileError(
            `Your display name was saved, but account setup failed: ${accountError.message}`,
          );
          return;
        }
        setProfileMessage(
          t(
            "Your existing account and bookings are now linked to these credentials. Check your email to verify the address.",
          ),
        );
      } else {
        setProfileMessage(t("Profile saved."));
      }
      setAccountPassword("");
      setConfirmAccountPassword("");
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : t("Couldn't save your profile."),
      );
    } finally {
      setProfileBusy(false);
    }
  }

  async function signOutAccount() {
    setProfileBusy(true);
    setProfileError("");
    try {
      const { error } = await auth.signOut();
      if (error) setProfileError(error.message);
      else setDialog(null);
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : t("Couldn't sign out."),
      );
    } finally {
      setProfileBusy(false);
    }
  }

  function setBookingStartToNow() {
    const now = Temporal.Now.zonedDateTimeISO(BERLIN_TIME_ZONE)
      .add({ minutes: 1 })
      .with({ second: 0, millisecond: 0, microsecond: 0 });
    const [oldStartHour, oldStartMinute] = dialog.start.split(":").map(Number);
    const [oldEndHour, oldEndMinute] = dialog.end.split(":").map(Number);
    let duration =
      oldEndHour * 60 + oldEndMinute - oldStartHour * 60 - oldStartMinute;
    if (duration <= 0) duration += 24 * 60;
    if (duration <= 0 || duration > 4 * 60) duration = 60;
    const end = now.add({ minutes: duration });

    setDialog((current) => ({
      ...current,
      date: now.toPlainDate().toString(),
      start: now.toPlainTime().toString({ smallestUnit: "minute" }),
      end: end.toPlainTime().toString({ smallestUnit: "minute" }),
    }));
    setNotice("");
  }

  async function saveBooking(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const next = {
      id: dialog.id,
      roomId: formData.get("roomId"),
      date: formData.get("date"),
      start: formData.get("start"),
      end: formData.get("end"),
      note: String(formData.get("note") ?? "").trim(),
    };

    if (next.date > maxBookingDate) {
      setNotice(t("Bookings can be made up to three weeks in advance."));
      return;
    }

    const endDate =
      next.end <= next.start ? addBerlinDays(next.date, 1) : next.date;
    let startInstant;
    let endInstant;
    try {
      startInstant = berlinWallTimeToInstant(next.date, next.start);
      endInstant = berlinWallTimeToInstant(endDate, next.end);
    } catch (error) {
      if (error instanceof RangeError) {
        setNotice(
          t(
            "That local time is ambiguous or skipped by the daylight-saving clock change. Choose a different time.",
          ),
        );
        return;
      }
      setNotice(
        error instanceof Error ? error.message : t("Invalid booking time."),
      );
      return;
    }

    const now = Temporal.Now.instant();
    if (Temporal.Instant.compare(startInstant, now) <= 0) {
      setNotice(t("Choose a time later than now."));
      return;
    }
    const durationMilliseconds =
      Number(endInstant.epochMilliseconds) -
      Number(startInstant.epochMilliseconds);
    if (
      durationMilliseconds <= 0 ||
      durationMilliseconds > 4 * 60 * 60 * 1000
    ) {
      setNotice(t("Bookings must last no more than four hours."));
      return;
    }

    const overlaps = bookings.some(
      (booking) =>
        booking.id !== next.id &&
        booking.roomId === next.roomId &&
        Temporal.Instant.compare(
          startInstant,
          Temporal.Instant.from(booking.endsAt),
        ) < 0 &&
        Temporal.Instant.compare(
          endInstant,
          Temporal.Instant.from(booking.startsAt),
        ) > 0,
    );
    if (overlaps) {
      setNotice(
        t(
          "That room is already booked during this time. Try another time or room.",
        ),
      );
      return;
    }

    setMutationLoading(true);
    setNotice("");
    try {
      const { error } = await supabase.rpc(
        dialog.id ? "update_booking" : "create_booking",
        dialog.id
          ? {
              p_booking_id: dialog.id,
              p_room_id: next.roomId,
              p_starts_at: startInstant.toString(),
              p_ends_at: endInstant.toString(),
              p_note: next.note || null,
            }
          : {
              p_room_id: next.roomId,
              p_starts_at: startInstant.toString(),
              p_ends_at: endInstant.toString(),
              p_note: next.note || null,
            },
      );
      if (error) {
        setNotice(
          error.code === "23P01" ||
            error.message.includes("bookings_no_overlapping_room_reservations")
            ? t(
                "That room was just booked for this time. Choose another time or room.",
              )
            : error.message,
        );
        return;
      }
      await refreshData();
      setSelectedDate(next.date);
      setSelectedRoom(next.roomId);
      setActiveTab("rooms");
      setDialog(null);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : t("Couldn't save the booking."),
      );
    } finally {
      setMutationLoading(false);
    }
  }

  async function cancelBooking(booking) {
    const roomName = rooms.find((room) => room.id === booking.roomId).name;
    // console.log(rooms);
    const confirmed = window.confirm(
      `${t("Cancel your {roomName} booking?", { roomName })}\n\n${formatBookingPeriod(
        booking.date,
        booking.start,
        booking.end,
        booking.endDate,
        language,
        t,
      )}`,
    );
    if (!confirmed) return;

    setMutationLoading(true);
    setActionError("");
    try {
      const { error } = await supabase.rpc("cancel_booking", {
        p_booking_id: booking.id,
      });
      if (error) {
        setActionError(error.message);
        return;
      }
      await refreshData();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : t("Couldn't cancel the booking."),
      );
    } finally {
      setMutationLoading(false);
    }
  }

  function isBookingInProgress(booking) {
    const now = Temporal.Instant.fromEpochMilliseconds(currentTime);
    return (
      Temporal.Instant.compare(Temporal.Instant.from(booking.startsAt), now) <=
        0 &&
      Temporal.Instant.compare(Temporal.Instant.from(booking.endsAt), now) > 0
    );
  }

  function isBookingDone(booking) {
    const now = Temporal.Instant.fromEpochMilliseconds(currentTime);
    return (
      booking.status === "released_early" ||
      Temporal.Instant.compare(Temporal.Instant.from(booking.endsAt), now) <= 0
    );
  }

  async function freeBookingNow(booking) {
    const roomName = rooms.find((room) => room.id === booking.roomId).name;
    const confirmed = window.confirm(
      t(
        "Free {roomName} now? This will end your booking early and let others use the room.",
        { roomName },
      ),
    );
    if (!confirmed) return;

    setMutationLoading(true);
    setActionError("");
    try {
      const { error } = await supabase.rpc("release_booking_early", {
        p_booking_id: booking.id,
      });
      if (error) {
        setActionError(error.message);
        return;
      }
      await refreshData();
      setCurrentTime(Date.now());
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("Couldn't free the room."),
      );
    } finally {
      setMutationLoading(false);
    }
  }

  function getRoomAvailability(roomId) {
    const now = Temporal.Instant.fromEpochMilliseconds(currentTime);
    const roomBookings = bookings
      .filter((booking) => booking.roomId === roomId)
      .sort((a, b) =>
        Temporal.Instant.compare(
          Temporal.Instant.from(a.startsAt),
          Temporal.Instant.from(b.startsAt),
        ),
      );
    const ongoing = roomBookings.find(
      (booking) =>
        Temporal.Instant.compare(
          Temporal.Instant.from(booking.startsAt),
          now,
        ) <= 0 &&
        Temporal.Instant.compare(Temporal.Instant.from(booking.endsAt), now) >
          0,
    );
    if (ongoing) return null;
    const next = roomBookings.find(
      (booking) =>
        Temporal.Instant.compare(Temporal.Instant.from(booking.startsAt), now) >
        0,
    );
    if (next) {
      const waitMilliseconds =
        Number(Temporal.Instant.from(next.startsAt).epochMilliseconds) -
        Number(now.epochMilliseconds);
      if (waitMilliseconds < 10 * 60 * 1000) return null;
      if (next.date !== todayKey) return t("Free for the rest of today");
    }
    return next
      ? t("Free until {time}", { time: time(next.start) })
      : t("Free for the rest of today");
  }

  const selectedRoomInfo = rooms.find((room) => room.id === selectedRoom);
  const currentBerlin =
    Temporal.Instant.fromEpochMilliseconds(currentTime).toZonedDateTimeISO(
      BERLIN_TIME_ZONE,
    );

  return (
    <div className="app-shell">
      <main className="page">
        <header className="topbar">
          <a
            className="brand"
            href="#rooms"
            onClick={() => setActiveTab("rooms")}
            aria-label={t("BursiFrei home")}
          >
            <span className="brand-mark">B</span>
            <span>
              <span className="brand-name">
                BursiFrei<span className="brand-period">.</span>
              </span>
              <small className="brand-tagline">Book &amp; practice</small>
            </span>
          </a>
          <div className="topbar-actions">
            <LanguagePicker
              language={language}
              onChange={changeLanguage}
              t={t}
            />
            <button
              className="profile-button"
              onClick={() => {
                setProfileName(auth.profile.display_name);
                setAccountEmail(
                  auth.session.user.new_email || auth.session.user.email || "",
                );
                setAccountPassword("");
                setConfirmAccountPassword("");
                setProfileMessage("");
                setProfileError("");
                setDialog({ profile: true });
              }}
              aria-label={t("Open profile")}
            >
              <span className="profile-avatar">
                {firstName[0]?.toUpperCase()}
              </span>
              <span className="profile-name">{firstName}</span>
              <Icon name="chevron" size={16} />
            </button>
          </div>
        </header>

        {languageError && (
          <p className="booking-action-error" role="alert">
            {languageError}
          </p>
        )}
        <p className="prototype-data-warning" role="note">
          {auth.session.user.is_anonymous
            ? t(
                "This is an older anonymous account. Add an email and password in Profile to sign in on other devices without losing these bookings.",
              )
            : t(
                "Shared schedule data is connected. Changes are saved to the development database and refreshed after each action.",
              )}
        </p>
        {actionError && (
          <p className="booking-action-error" role="alert">
            {actionError}
          </p>
        )}

        <section
          className={
            activeTab === "bookings" ? "rooms-content-hidden" : "welcome"
          }
        >
          <div>
            <p className="welcome-date">
              <strong>{day(today, { weekday: "long" })}</strong>
              <span>{day(today, { month: "long", day: "numeric" })}</span>
            </p>
            <p className="welcome-copy">
              <span>Music is a language</span>
              <span>without words.</span>
            </p>
          </div>
        </section>

        <section
          className={
            activeTab === "bookings" ? "rooms-content-hidden" : "day-section"
          }
          aria-label={t("Choose a day")}
        >
          <div className="section-heading">
            <h2>{t("This week")}</h2>
            <span className="month-label">
              {day(currentDate, { month: "long", year: "numeric" })}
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
                  <span>{day(date, { weekday: "short" })}</span>
                  <strong>{Number(key.slice(-2))}</strong>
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
              <p className="eyebrow">{t("A spot is waiting")}</p>
              <h2>{t("Free right now")}</h2>
            </div>
            <div className="availability-actions">
              <span className="live-indicator">
                <i /> Live
              </span>
              <button
                type="button"
                className="refresh-button"
                onClick={refreshData}
                disabled={refreshing}
                aria-label={t("Refresh shared schedule and availability")}
              >
                <Icon name="refresh" size={14} />
                {refreshing ? t("Refreshing…") : t("Refresh")}
              </button>
              {lastRefreshed && (
                <span className="refresh-time">
                  {t("Updated")}{" "}
                  {new Date(lastRefreshed).toLocaleTimeString(
                    localeFor(language),
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: BERLIN_TIME_ZONE,
                    },
                  )}
                </span>
              )}
            </div>
          </div>
          {refreshError && (
            <p className="refresh-error" role="alert">
              {t("Couldn't refresh the schedule: {error}", {
                error: refreshError,
              })}
            </p>
          )}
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
                      setSelectedDate(todayKey);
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
                {t("All rooms are booked right now. Check back soon.")}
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
                  ? t("Here's the plan")
                  : day(currentDate, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
              </p>
              <h2>{t("Room schedule")}</h2>
            </div>
            {!isSelectedDatePast && (
              <button className="book-button" onClick={() => openBooking()}>
                <Icon name="plus" size={17} /> {t("Book time")}
              </button>
            )}
          </div>
          <div className="room-tabs" aria-label={t("Choose a room")}>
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
              </div>
              <div className="schedule-card-actions">
                <button
                  type="button"
                  className="day-view-toggle"
                  onClick={() => setFullDayOpen((open) => !open)}
                  aria-expanded={fullDayOpen}
                >
                  {fullDayOpen ? t("Compact") : t("Show full schedule")}
                </button>
                <label className="schedule-date date-picker-button">
                  <Icon name="calendar" size={15} />
                  <span>
                    {day(currentDate, { month: "short", day: "numeric" })}
                  </span>
                  <input
                    type="date"
                    aria-label={t("Choose schedule date")}
                    min={todayKey}
                    max={maxBookingDate}
                    value={selectedDate}
                    onChange={(event) => {
                      setSelectedDate(event.target.value);
                      setActiveTab("rooms");
                    }}
                  />
                </label>
              </div>
            </div>
            {fullDayOpen ? (
              <div
                className="full-day-grid"
                aria-label={t("Full day room schedule")}
                ref={fullDayGridRef}
              >
                <div className="full-day-inner">
                  <div className="full-day-labels">
                    {scheduleHours.map((hour) => (
                      <time key={hour}>{time(`${pad(hour)}:00`)}</time>
                    ))}
                  </div>
                  <div className="full-day-track">
                    {dayBookings.map((booking) => {
                      const [startHour, startMinute] = booking.start
                        .split(":")
                        .map(Number);
                      const [endHour, endMinute] = booking.end
                        .split(":")
                        .map(Number);
                      const startMinutes = startHour * 60 + startMinute;
                      const durationMinutes =
                        endHour * 60 + endMinute - startMinutes;
                      const title = booking.mine
                        ? t("My practice")
                        : booking.name;

                      return (
                        <article
                          className={`full-day-booking${booking.mine ? " is-mine" : ""}`}
                          key={booking.id}
                          title={`${title}: ${time(booking.start)} – ${time(booking.end)}${booking.note ? ` · ${booking.note}` : ""}`}
                          style={{
                            top: `${(startMinutes / 60) * fullDayHourHeight}px`,
                            height: `${(durationMinutes / 60) * fullDayHourHeight}px`,
                          }}
                        >
                          <strong>{title}</strong>
                          <span>
                            {time(booking.start)} – {time(booking.end)}
                          </span>
                          {booking.note && <small>{booking.note}</small>}
                        </article>
                      );
                    })}
                    {selectedDate ===
                      currentBerlin.toPlainDate().toString() && (
                      <div
                        className="current-time-line"
                        style={{
                          top: `${
                            ((currentBerlin.hour * 60 + currentBerlin.minute) /
                              60) *
                            fullDayHourHeight
                          }px`,
                        }}
                        aria-label={t("Current time: {time}", {
                          time: time(
                            `${pad(currentBerlin.hour)}:${pad(currentBerlin.minute)}`,
                          ),
                        })}
                      >
                        <span>
                          {time(
                            `${pad(currentBerlin.hour)}:${pad(currentBerlin.minute)}`,
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : dayBookings.length ? (
              <div
                className={`timeline${isSelectedDatePast ? " past-schedule" : ""}`}
              >
                {dayBookings.map((booking) => (
                  <div
                    className={`timeline-row${booking.mine ? " is-mine" : ""}`}
                    key={booking.id}
                  >
                    <div className="time-label">
                      <strong>{time(booking.start)}</strong>
                      <span>{time(booking.end)}</span>
                    </div>
                    <div className="timeline-track">
                      <i />
                    </div>
                    <div className="booking-detail">
                      <strong>
                        {booking.mine ? t("My practice") : booking.name}
                      </strong>
                      {booking.note && (
                        <small className="booking-note">{booking.note}</small>
                      )}
                      <span>
                        <Icon name="clock" size={13} />{" "}
                        {formatBookingClockRange(booking, language)}
                      </span>
                    </div>
                    {isBookingDone(booking) ? (
                      <span className="booking-done">{t("Done")}</span>
                    ) : (
                      <span className="booking-duration">
                        {formatDuration(booking.start, booking.end, language)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="schedule-empty">
                {isSelectedDatePast ? (
                  <>
                    <span className="empty-icon sleepy-icon" aria-hidden="true">
                      😴
                    </span>
                    <strong>{t("No bookings on this day")}</strong>
                  </>
                ) : (
                  <>
                    <span className="empty-icon">
                      <Icon
                        // name={selectedDate > todayKey ? "sun" : "clock"}
                        name={"sun"}
                        size={20}
                      />
                    </span>
                    <strong>{t("A clear day ahead")}</strong>
                    <span>
                      {t("No bookings yet. Make this room yours for a while.")}
                    </span>
                    <button onClick={() => openBooking()}>
                      {t("Book this room")}
                    </button>
                  </>
                )}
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
              <strong>{t("Booking updates")}</strong>
              <small>{t("Changes from the last 24 hours")}</small>
            </span>
            <span className="updates-count">{recentUpdates.length}</span>
            <Icon name="chevron" size={18} />
          </button>
          {updatesOpen && (
            <div className="updates-list">
              {recentUpdates.length ? (
                recentUpdates.map((update) => (
                  <div className="update-item" key={update.id}>
                    <span className="update-dot" />
                    <div className="update-content">
                      <strong>
                        {t(update.action)} · {update.roomName}
                      </strong>
                      <span className="update-booking-period">
                        {formatBookingPeriod(
                          update.bookingDate,
                          update.bookingStart,
                          update.bookingEnd,
                          update.bookingEndDate,
                          language,
                          t,
                        )}
                      </span>
                      <span>{update.person}</span>
                      <time dateTime={new Date(update.createdAt).toISOString()}>
                        {formatUpdateAge(
                          update.createdAt,
                          currentTime,
                          language,
                          t,
                        )}
                      </time>
                    </div>
                  </div>
                ))
              ) : (
                <p className="updates-empty">
                  {t("No updates in the last 24 hours.")}
                </p>
              )}
            </div>
          )}
        </section>

        {activeTab === "bookings" && (
          <section className="my-bookings-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t("Your practice time")}</p>
                <h2>{t("My bookings")}</h2>
              </div>
              <span className="booking-count">
                {myBookings.length}{" "}
                {t(myBookings.length === 1 ? "booking" : "bookings")}
              </span>
            </div>
            {myBookings.length ? (
              bookingGroups.map((group) => (
                <div className="booking-group" key={group.title}>
                  <h3>{group.title}</h3>
                  {group.bookings.map((booking) => {
                    const dateLabel =
                      booking.date === todayKey
                        ? t("Today")
                        : booking.date === dateKey(addDays(today, 1))
                          ? t("Tomorrow")
                          : day(berlinDateForDisplay(booking.date), {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                            });

                    return (
                      <article className="my-booking-card" key={booking.id}>
                        <div className="my-booking-info">
                          <strong>
                            {
                              rooms.find((room) => room.id === booking.roomId)
                                .name
                            }
                          </strong>
                          <span className="my-booking-day">{dateLabel}</span>
                          <span>
                            {formatBookingClockRange(booking, language)}
                          </span>
                        </div>
                        {isBookingDone(booking) ? (
                          <span className="booking-done">{t("Done")}</span>
                        ) : (
                          <>
                            <button
                              onClick={() => openBooking(booking)}
                              className="text-button"
                              disabled={mutationLoading}
                            >
                              {t("Edit")}
                            </button>
                            <button
                              onClick={() => cancelBooking(booking)}
                              className="text-button cancel-button"
                              disabled={mutationLoading}
                            >
                              {t("Cancel")}
                            </button>
                            {isBookingInProgress(booking) && (
                              <button
                                onClick={() => freeBookingNow(booking)}
                                className="text-button free-now-button"
                                disabled={mutationLoading}
                              >
                                {t("End")}
                              </button>
                            )}
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              ))
            ) : (
              <div className="no-bookings">
                <span>{t("No upcoming bookings yet.")}</span>
                <button onClick={() => openBooking()}>
                  {t("Book a room")}
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label={t("Main navigation")}>
        <button
          className={activeTab === "rooms" ? "nav-active" : ""}
          onClick={() => setActiveTab("rooms")}
        >
          <Icon name="home" size={20} />
          <span>{t("Rooms")}</span>
        </button>
        <button
          className="nav-book"
          onClick={() => openBooking()}
          aria-label={t("Book time")}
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
          <span>{t("My bookings")}</span>
        </button>
      </nav>

      {dialog?.profile && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialog(null);
          }}
        >
          <form
            className="dialog profile-dialog"
            onSubmit={saveProfile}
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-title"
          >
            <button
              type="button"
              className="dialog-close"
              onClick={() => setDialog(null)}
              aria-label={t("Close")}
            >
              <Icon name="close" />
            </button>
            <span className="large-avatar">{firstName[0]?.toUpperCase()}</span>
            <p className="eyebrow">{t("Your account")}</p>
            <h2 id="profile-title">{auth.profile.display_name}</h2>
            <p className="profile-placeholder">
              {t(
                "Your display name is public to residents. Your email stays private.",
              )}
            </p>
            <label className="field-label profile-field" htmlFor="profile-name">
              {t("Display name")}
            </label>
            <input
              id="profile-name"
              maxLength={40}
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              required
            />
            {auth.session.user.is_anonymous ? (
              <>
                <p className="profile-placeholder profile-security-copy">
                  {t(
                    "Secure this existing account with an email and password. This keeps its user ID and all its bookings.",
                  )}
                </p>
                <label
                  className="field-label profile-field"
                  htmlFor="profile-email"
                >
                  {t("Email address")}
                </label>
                <input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  value={accountEmail}
                  onChange={(event) => setAccountEmail(event.target.value)}
                  placeholder="you@example.com"
                />
                <label
                  className="field-label profile-field"
                  htmlFor="profile-password"
                >
                  {t("Password")}
                </label>
                <PasswordInput
                  id="profile-password"
                  autoComplete="new-password"
                  minLength={8}
                  value={accountPassword}
                  onChange={(event) => setAccountPassword(event.target.value)}
                  placeholder={t("At least 8 characters")}
                />
                <label
                  className="field-label profile-field"
                  htmlFor="profile-confirm-password"
                >
                  {t("Confirm password")}
                </label>
                <PasswordInput
                  id="profile-confirm-password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmAccountPassword}
                  onChange={(event) =>
                    setConfirmAccountPassword(event.target.value)
                  }
                  placeholder={t("Enter your password again")}
                />
              </>
            ) : (
              <p className="profile-placeholder profile-security-copy">
                {t(
                  "Signed in as {email}. Use “Forgot password?” on the sign-in screen if you need to change your password.",
                  {
                    email: auth.session.user.email,
                  },
                )}
              </p>
            )}
            {profileError && (
              <p className="form-error" role="alert">
                {profileError}
              </p>
            )}
            {profileMessage && (
              <p className="auth-success" role="status">
                {profileMessage}
              </p>
            )}
            <button
              className="dialog-primary"
              type="submit"
              disabled={profileBusy}
            >
              {profileBusy
                ? t("Saving…")
                : auth.session.user.is_anonymous &&
                    (accountEmail || accountPassword || confirmAccountPassword)
                  ? t("Save and secure account")
                  : t("Save profile")}
            </button>
            {!auth.session.user.is_anonymous && (
              <button
                className="text-button profile-signout"
                type="button"
                onClick={signOutAccount}
                disabled={profileBusy}
              >
                {t("Sign out")}
              </button>
            )}
          </form>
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
                  {dialog.id ? t("Make a change") : t("Your next session")}
                </p>
                <h2>{dialog.id ? t("Edit booking") : t("Book a room")}</h2>
              </div>
              <button
                type="button"
                className="dialog-close"
                onClick={() => setDialog(null)}
                aria-label={t("Close")}
              >
                <Icon name="close" />
              </button>
            </div>
            <label className="field-label" htmlFor="booking-room">
              {t("Room")}
            </label>
            <select
              id="booking-room"
              name="roomId"
              defaultValue={dialog.roomId}
            >
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} · {room.detail}
                  {/* {room.name}  */}
                </option>
              ))}
            </select>
            <label className="field-label" htmlFor="booking-date">
              {t("Day")}
            </label>
            <input
              id="booking-date"
              name="date"
              type="date"
              min={todayKey}
              max={maxBookingDate}
              value={dialog.date}
              onChange={(event) =>
                setDialog((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
              required
            />
            <div className="time-fields">
              <div>
                <div className="time-field-heading">
                  <label className="field-label" htmlFor="booking-start">
                    {t("From")}
                  </label>
                  <button
                    className="now-button"
                    type="button"
                    onClick={setBookingStartToNow}
                  >
                    {t("Now")}
                  </button>
                </div>
                <input
                  id="booking-start"
                  name="start"
                  type="time"
                  value={dialog.start}
                  onChange={(event) =>
                    setDialog((current) => ({
                      ...current,
                      start: event.target.value,
                    }))
                  }
                  required
                />
              </div>
              <div>
                <label className="field-label" htmlFor="booking-end">
                  {t("Until")}
                </label>
                <input
                  id="booking-end"
                  name="end"
                  type="time"
                  value={dialog.end}
                  onChange={(event) =>
                    setDialog((current) => ({
                      ...current,
                      end: event.target.value,
                    }))
                  }
                  required
                />
              </div>
            </div>
            <label className="field-label" htmlFor="booking-note">
              {t("Notes")}{" "}
              <span className="optional-label">
                {t("Optional · visible to others")}
              </span>
            </label>
            <textarea
              id="booking-note"
              name="note"
              maxLength={180}
              placeholder={t("Add a note or comment...")}
              defaultValue={dialog.note}
              rows={3}
            />
            <p className="form-hint">
              <Icon name="clock" size={15} />{" "}
              {t(
                "Any time · up to 4 hours · overnight allowed · book up to 3 weeks ahead.",
              )}
            </p>
            {notice && (
              <p className="form-error" role="alert">
                {notice}
              </p>
            )}
            <button
              className="dialog-primary"
              type="submit"
              disabled={mutationLoading}
            >
              {mutationLoading
                ? t("Saving…")
                : dialog.id
                  ? t("Save changes")
                  : t("Confirm booking")}{" "}
              <span>→</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
