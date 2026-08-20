import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { apiRequest } from "../lib/api";
import { supabase } from "../lib/supabase";


const AuthContext = createContext(null);


export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  // IMPORTANT:
  // "loading" is only for the FIRST authentication/profile check.
  // Token refreshes must not blank/reload the whole application.
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const loadedUserIdRef = useRef(null);


  useEffect(() => {
    let mounted = true;

    const initialiseSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) {
        return;
      }

      if (error) {
        setAuthError(error.message);
      }

      setSession(data.session ?? null);
      setSessionChecked(true);
    };

    initialiseSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) {
        return;
      }

      setSession(newSession ?? null);
      setSessionChecked(true);

      if (event === "SIGNED_OUT") {
        loadedUserIdRef.current = null;
        setProfile(null);
        setLoading(false);
      }

      // TOKEN_REFRESHED and repeated SIGNED_IN events intentionally do not
      // switch the application back to the full-screen loading state.
      // apiRequest() reads the newest Supabase access token when it runs.
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);


  const userId = session?.user?.id ?? null;


  useEffect(() => {
    if (!sessionChecked) {
      return;
    }

    if (!userId) {
      loadedUserIdRef.current = null;
      setProfile(null);
      setLoading(false);
      return;
    }

    // Supabase can emit TOKEN_REFRESHED / repeated SIGNED_IN events.
    // The Session object changes, but the authenticated user is the same.
    // Do not refetch the profile or blank the entire UI in that case.
    if (
      loadedUserIdRef.current === userId &&
      profile
    ) {
      setLoading(false);
      return;
    }

    let active = true;

    const loadProfile = async () => {
      // Only show the full-screen loader when a DIFFERENT user is being
      // initialised, not during token refresh/background auth events.
      if (loadedUserIdRef.current !== userId) {
        setLoading(true);
      }

      setAuthError("");

      try {
        const data = await apiRequest("/users/me");

        if (!active) {
          return;
        }

        setProfile(data);
        loadedUserIdRef.current = userId;
      } catch (error) {
        if (!active) {
          return;
        }

        setAuthError(error.message);

        // On initial login we cannot authorize the user without a profile.
        // Do not leave a stale profile from another account.
        if (loadedUserIdRef.current !== userId) {
          setProfile(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [sessionChecked, userId, profile]);


  const signInWithGoogle = async () => {
    setAuthError("");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      setAuthError(error.message);
    }
  };


  const signOut = async () => {
    setAuthError("");

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
    }
  };


  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        authError,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}


export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider",
    );
  }

  return context;
}