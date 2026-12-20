import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export function useSupabaseAuth() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [profileError, setProfileError] = useState("");

  const loadProfile = useCallback(async (userId) => {
    setProfileLoading(true);
    setProfileError("");
    const { data, error } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      setProfile(null);
      setProfileError(error.message);
    } else {
      setProfile(data);
    }
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setProfileLoading(Boolean(nextSession?.user.id));
      setAuthError("");
      if (!nextSession) {
        setProfile(null);
        setProfileError("");
      }
    });

    async function restoreSession() {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        setAuthError(error.message);
      } else {
        setSession(data.session);
        setProfileLoading(Boolean(data.session?.user.id));
      }
      setAuthLoading(false);
    }

    restoreSession();
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user.id || !supabase) return undefined;

    let active = true;

    async function fetchProfile() {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setProfile(null);
        setProfileError(error.message);
      } else {
        setProfile(data);
      }
      setProfileLoading(false);
    }

    fetchProfile();
    return () => {
      active = false;
    };
  }, [session]);

  async function startAnonymousSession() {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      return error;
    }
    setSession(data.session);
    return null;
  }

  async function requestRecoveryLink(email) {
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin,
      },
    });
    return error;
  }

  async function saveDisplayName(displayName) {
    if (!session?.user.id) {
      return { error: new Error("Your session has ended. Sign in again.") };
    }

    const normalizedName = displayName.trim();
    const profileQuery = profile
      ? supabase
          .from("profiles")
          .update({ display_name: normalizedName })
          .eq("user_id", session.user.id)
      : supabase
          .from("profiles")
          .insert({
            user_id: session.user.id,
            display_name: normalizedName,
          });
    let { data, error } = await profileQuery
      .select("display_name")
      .single();

    if (!profile && error?.code === "23505") {
      ({ data, error } = await supabase
        .from("profiles")
        .update({ display_name: normalizedName })
        .eq("user_id", session.user.id)
        .select("display_name")
        .single());
    }

    if (!error) {
      setProfile(data);
      setProfileError("");
    }
    return { error };
  }

  async function linkRecoveryEmail(email) {
    const { error } = await supabase.auth.updateUser(
      { email: email.trim() },
      { emailRedirectTo: window.location.origin },
    );
    return { error };
  }

  async function retryProfileLoad() {
    if (session?.user.id) await loadProfile(session.user.id);
  }

  return {
    session,
    profile,
    authLoading,
    profileLoading,
    authError,
    profileError,
    startAnonymousSession,
    requestRecoveryLink,
    saveDisplayName,
    linkRecoveryEmail,
    retryProfileLoad,
  };
}
