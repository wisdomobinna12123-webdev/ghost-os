import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  supabase,
  isSupabaseConfigured
} from "../supabaseClient.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error("Profile load:", error.message);
    }

    setProfile(data || null);
    return data || null;
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return undefined;
    }

    let mounted = true;

    // Subscribe before restoring the initial session.
    const { data: listener } =
      supabase.auth.onAuthStateChange((event, nextSession) => {
        if (!mounted) return;

        setSession(nextSession);
        setLoading(false);

        if (nextSession?.user) {
          // Keep database queries outside the auth callback.
          Promise.resolve().then(() => {
            if (mounted) {
              return loadProfile(nextSession.user.id);
            }

            return null;
          });
        } else {
          setProfile(null);
        }
      });

    // Restore an existing session.
    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;

        if (error) {
          console.error("Session restore:", error.message);
        }

        const currentSession = data?.session || null;

        setSession(currentSession);

        if (currentSession?.user) {
          await loadProfile(currentSession.user.id);
        } else {
          setProfile(null);
        }

        if (mounted) {
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error("Session initialization:", error);

        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme =
      profile?.theme === "light" ? "light" : "dark";
  }, [profile?.theme]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      profile,
      loading,
      configured: isSupabaseConfigured,

      refreshProfile: () =>
        loadProfile(session?.user?.id),

      signOut: () =>
        supabase?.auth.signOut()
    }),
    [session, profile, loading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return value;
}