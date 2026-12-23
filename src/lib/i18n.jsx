import { useCallback, useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./languageContext";

const translations = {
  en: {},
  de: {
    "Loading shared schedule": "Gemeinsamen Belegungsplan laden",
    "Connecting to your development database…":
      "Verbindung zur Entwicklungsdatenbank wird hergestellt …",
    "Couldn't load booking data": "Buchungsdaten konnten nicht geladen werden",
    "Switching to your account…": "Konto wird gewechselt …",
    "No practice rooms available": "Keine Übungsräume verfügbar",
    "The development database returned no active rooms.":
      "Die Entwicklungsdatenbank hat keine aktiven Räume zurückgegeben.",
    Retry: "Erneut versuchen",
    Today: "Heute",
    Upcoming: "Demnächst",
    "Just now": "Gerade eben",
    "{count}m ago": "Vor {count} Min.",
    "{count}h ago": "Vor {count} Std.",
    Resident: "Bewohner:in",
    "Couldn't load booking data.":
      "Buchungsdaten konnten nicht geladen werden.",
    "Loading your account": "Konto wird geladen",
    "This is an older anonymous account. Add an email and password in Profile to sign in on other devices without losing these bookings.":
      "Dieses ältere Konto ist nicht verknüpft. Füge unter Profil eine E-Mail-Adresse und ein Passwort hinzu, um dich auf anderen Geräten anzumelden und deine Buchungen zu behalten.",
    "Shared schedule data is connected. Changes are saved to the development database and refreshed after each action.":
      "Der gemeinsame Belegungsplan ist verbunden. Änderungen werden gespeichert und nach jeder Aktion aktualisiert.",
    "Enter the email address for this account.":
      "Gib die E-Mail-Adresse für dieses Konto ein.",
    "Use a password with at least 8 characters.":
      "Verwende ein Passwort mit mindestens 8 Zeichen.",
    "The passwords don't match.": "Die Passwörter stimmen nicht überein.",
    "Your existing account and bookings are now linked to these credentials. Check your email to verify the address.":
      "Dein bestehendes Konto und deine Buchungen sind jetzt mit diesen Zugangsdaten verknüpft. Bestätige deine E-Mail-Adresse über den Link in deinem Postfach.",
    "Profile saved.": "Profil gespeichert.",
    "Couldn't save your profile.": "Profil konnte nicht gespeichert werden.",
    "Couldn't sign out.": "Abmeldung fehlgeschlagen.",
    "Bookings can be made up to three weeks in advance.":
      "Buchungen sind bis zu drei Wochen im Voraus möglich.",
    "That local time is ambiguous or skipped by the daylight-saving clock change. Choose a different time.":
      "Diese Uhrzeit ist wegen der Zeitumstellung doppeldeutig oder existiert nicht. Wähle eine andere Uhrzeit.",
    "Invalid booking time.": "Ungültige Buchungszeit.",
    "Choose a time later than now.": "Wähle eine spätere Uhrzeit.",
    "Bookings must last no more than four hours.":
      "Buchungen dürfen höchstens vier Stunden dauern.",
    "That room is already booked during this time. Try another time or room.":
      "Der Raum ist zu dieser Zeit bereits gebucht. Wähle eine andere Zeit oder einen anderen Raum.",
    "That room was just booked for this time. Choose another time or room.":
      "Der Raum wurde gerade für diese Zeit gebucht. Wähle eine andere Zeit oder einen anderen Raum.",
    "Couldn't save the booking.": "Buchung konnte nicht gespeichert werden.",
    "Cancel your {roomName} booking?":
      "Möchtest du deine Buchung für {roomName} stornieren?",
    "Couldn't cancel the booking.": "Buchung konnte nicht storniert werden.",
    "Free {roomName} now? This will end your booking early and let others use the room.":
      "Möchtest du {roomName} jetzt freigeben? Deine Buchung endet dadurch vorzeitig und andere können den Raum nutzen.",
    "Couldn't free the room.": "Raum konnte nicht freigegeben werden.",
    "Free for the rest of today": "Für den Rest des Tages frei",
    "Free until {time}": "Frei bis {time}",
    "BursiFrei home": "BursiFrei-Startseite",
    "Practice rooms": "Übungsräume",
    "Show password": "Passwort anzeigen",
    "Hide password": "Passwort verbergen",
    "Open profile": "Profil öffnen",
    "Choose a day": "Tag auswählen",
    "This week": "Diese Woche",
    "A spot is waiting": "Ein Platz wartet auf dich",
    "Free right now": "Jetzt frei",
    Live: "Live",
    "Refresh shared schedule and availability":
      "Belegungsplan und Verfügbarkeit aktualisieren",
    "Refreshing…": "Wird aktualisiert …",
    Refresh: "Aktualisieren",
    Updated: "Aktualisiert",
    "Couldn't refresh the schedule: {error}":
      "Belegungsplan konnte nicht aktualisiert werden: {error}",
    "All rooms are booked right now. Check back soon.":
      "Im Moment sind alle Räume belegt. Schau später wieder vorbei.",
    "Here's the plan": "Der heutige Plan",
    "Room schedule": "Raumbelegung",
    "Book time": "Zeit buchen",
    "Choose a room": "Raum auswählen",
    Compact: "Kompakt",
    "Show full schedule": "Tagesübersicht anzeigen",
    "Choose schedule date": "Datum für den Belegungsplan auswählen",
    "Full day room schedule": "Tagesübersicht des Raums",
    "My practice": "Meine Übungszeit",
    Done: "Erledigt",
    "No bookings on this day": "Keine Buchungen an diesem Tag",
    "A clear day ahead": "Der Tag ist noch frei",
    "No bookings yet. Make this room yours for a while.":
      "Noch keine Buchungen. Sichere dir den Raum für eine Weile.",
    "Book this room": "Diesen Raum buchen",
    "Booking updates": "Buchungsänderungen",
    "Changes from the last 24 hours": "Änderungen der letzten 24 Stunden",
    "No updates in the last 24 hours.":
      "Keine Änderungen in den letzten 24 Stunden.",
    "Your practice time": "Deine Übungszeiten",
    "My bookings": "Meine Buchungen",
    booking: "Buchung",
    bookings: "Buchungen",
    Tomorrow: "Morgen",
    Edit: "Bearbeiten",
    Cancel: "Stornieren",
    End: "Beenden",
    "No upcoming bookings yet.": "Noch keine bevorstehenden Buchungen.",
    "Book a room": "Raum buchen",
    "Main navigation": "Hauptnavigation",
    Rooms: "Räume",
    "Your account": "Dein Konto",
    "Your display name is public to residents. Your email stays private.":
      "Dein Anzeigename ist für andere Bewohner:innen sichtbar. Deine E-Mail-Adresse bleibt privat.",
    "Display name": "Anzeigename",
    "Secure this existing account with an email and password. This keeps its user ID and all its bookings.":
      "Sichere dieses bestehende Konto mit E-Mail-Adresse und Passwort. Deine Benutzer-ID und alle Buchungen bleiben erhalten.",
    "Email address": "E-Mail-Adresse",
    Password: "Passwort",
    "At least 8 characters": "Mindestens 8 Zeichen",
    "Confirm password": "Passwort bestätigen",
    "Enter your password again": "Passwort erneut eingeben",
    "Signed in as {email}. Use “Forgot password?” on the sign-in screen if you need to change your password.":
      "Angemeldet als {email}. Wenn du dein Passwort ändern möchtest, wähle auf der Anmeldeseite „Passwort vergessen?“.",
    "Saving…": "Wird gespeichert …",
    "Save and secure account": "Speichern und Konto sichern",
    "Save profile": "Profil speichern",
    "Sign out": "Abmelden",
    "Make a change": "Änderung vornehmen",
    "Your next session": "Deine nächste Übungszeit",
    "Edit booking": "Buchung bearbeiten",
    Room: "Raum",
    Day: "Tag",
    From: "Von",
    Now: "Jetzt",
    Until: "Bis",
    Notes: "Hinweise",
    "Optional · visible to others": "Optional · für andere sichtbar",
    "Add a note or comment...": "Hinweis oder Kommentar hinzufügen …",
    "Any time · up to 4 hours · overnight allowed · book up to 3 weeks ahead.":
      "Flexible Uhrzeit · höchstens 4 Stunden · über Nacht möglich · bis zu 3 Wochen im Voraus buchbar.",
    "Save changes": "Änderungen speichern",
    "Confirm booking": "Buchung bestätigen",
    Close: "Schließen",
    "Connect your development project": "Entwicklungsprojekt verbinden",
    "Restoring your account": "Konto wird wiederhergestellt",
    "Please wait…": "Bitte warten …",
    "Couldn't connect to Supabase": "Verbindung zu Supabase fehlgeschlagen",
    "Try again": "Erneut versuchen",
    "Choose a new password": "Neues Passwort festlegen",
    "Set a new password for your BursiFrei account.":
      "Lege ein neues Passwort für dein BursiFrei-Konto fest.",
    "Update password": "Passwort aktualisieren",
    "Enter the name residents will see.":
      "Gib den Namen ein, den andere Bewohner:innen sehen.",
    "Account created. Check your email and verify the address, then sign in with your email and password.":
      "Konto erstellt. Bestätige deine E-Mail-Adresse über den Link in deinem Postfach und melde dich anschließend mit E-Mail-Adresse und Passwort an.",
    "Create your account": "Konto erstellen",
    "Use your email and password to sign in on your devices. Your display name is what other residents see.":
      "Mit E-Mail-Adresse und Passwort kannst du dich auf deinen Geräten anmelden. Andere Bewohner:innen sehen deinen Anzeigenamen.",
    "Your email stays private and isn’t shown to other residents.":
      "Deine E-Mail-Adresse bleibt privat und ist für andere nicht sichtbar.",
    "Creating account…": "Konto wird erstellt …",
    "Create account": "Konto erstellen",
    "Already have an account? Sign in": "Schon ein Konto? Anmelden",
    Back: "Zurück",
    "Sign in": "Anmelden",
    "Sign in with the email and password for your BursiFrei account.":
      "Melde dich mit der E-Mail-Adresse und dem Passwort deines BursiFrei-Kontos an.",
    "Signing in…": "Anmeldung läuft …",
    "Forgot password?": "Passwort vergessen?",
    "Reset your password": "Passwort zurücksetzen",
    "If an account exists for that email, a password-reset link will arrive shortly.":
      "Falls ein Konto mit dieser E-Mail-Adresse besteht, erhältst du in Kürze einen Link zum Zurücksetzen des Passworts.",
    "Enter your account email and we’ll send a password-reset link.":
      "Gib deine Konto-E-Mail-Adresse ein. Wir senden dir einen Link zum Zurücksetzen des Passworts.",
    "Sending…": "Wird gesendet …",
    "Send reset link": "Link senden",
    "Back to sign in": "Zurück zur Anmeldung",
    "Practice rooms, together": "Übungsräume gemeinsam nutzen",
    "Book & Practice": "Buchen & üben",
    "Create an account or sign in to see the shared room schedule.":
      "Erstelle ein Konto oder melde dich an, um den gemeinsamen Belegungsplan zu sehen.",
    "Already registered? Sign in": "Schon registriert? Anmelden",
    "Loading your profile": "Profil wird geladen",
    "Couldn't load your profile": "Profil konnte nicht geladen werden",
    "What should we call you?": "Wie dürfen wir dich nennen?",
    "This name appears beside your bookings.":
      "Dieser Name wird neben deinen Buchungen angezeigt.",
    Continue: "Weiter",
    Language: "Sprache",
    English: "Englisch",
    German: "Deutsch",
    "Set language preference": "Sprache auswählen",
    "Language preference could not be saved to your account.":
      "Die Spracheinstellung konnte nicht in deinem Konto gespeichert werden.",
    "Current time: {time}": "Aktuelle Uhrzeit: {time}",
    "New booking": "Neue Buchung",
    "Booking updated": "Buchung geändert",
    "Booking cancelled": "Buchung storniert",
    "Room freed early": "Raum vorzeitig freigegeben",
    "Booking update": "Buchungsänderung",
  },
};

const languageStorageKey = "bursifrei-language";

function normalizeLanguage(language) {
  return language === "de" ? "de" : "en";
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() =>
    normalizeLanguage(window.localStorage.getItem(languageStorageKey)),
  );

  const setLanguage = useCallback((nextLanguage) => {
    const normalized = normalizeLanguage(nextLanguage);
    window.localStorage.setItem(languageStorageKey, normalized);
    setLanguageState(normalized);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `BursiFrei · ${
      language === "de" ? "Übungsräume" : "Practice rooms"
    }`;
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute(
        "content",
        language === "de"
          ? "Finde und buche einen Übungsraum in deinem Wohnheim."
          : "Find and book a practice room in your dorm.",
      );
    }
  }, [language]);

  const value = useMemo(() => {
    const t = (key, values = {}) => {
      const template = translations[language][key] ?? key;
      return template.replace(/\{(\w+)\}/g, (_, name) =>
        String(values[name] ?? `{${name}}`),
      );
    };
    return { language, setLanguage, t };
  }, [language, setLanguage]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
