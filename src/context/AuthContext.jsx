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
    if (error) console.error("Profile load:", error.message);
    setProfile(data || null);
    return data || null;
  };

  const updateProfile = async (updates) => {
    if (!supabase || !session?.user) {
      throw new Error("You must be signed in to update your profile.");
    }

    const cleanUpdates = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("profiles")
      .update(cleanUpdates)
      .eq("id", session.user.id)
      .select()
      .single();

    if (error) throw error;

    setProfile(data);
    return data;
  };

  const uploadAvatar = async (file) => {
    if (!supabase || !session?.user) {
      throw new Error("You must be signed in to upload a picture.");
    }
    if (!file) throw new Error("Please choose an image first.");
    if (!file.type.startsWith("image/")) {
      throw new Error("Please choose an image file.");
    }
    if (file.size > 3 * 1024 * 1024) {
      throw new Error("Image is too large. Please use an image under 3MB.");
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${session.user.id}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    const avatarUrl = data.publicUrl;

    await updateProfile({ avatar_url: avatarUrl });

    return avatarUrl;
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    const { data: listener } =
      supabase.auth.onAuthStateChange((event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        setLoading(false);
        if (nextSession?.user) {
          Promise.resolve().then(() => {
            if (mounted) return loadProfile(nextSession.user.id);
            return null;
          });
        } else {
          setProfile(null);
        }
      });

    supabase.auth.getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) console.error("Session restore:", error.message);
        const currentSession = data?.session || null;
        setSession(currentSession);
        if (currentSession?.user) {
          await loadProfile(currentSession.user.id);
        } else {
          setProfile(null);
        }
        if (mounted) setLoading(false);
      })
      .catch((error) => {
        console.error("Session initialization:", error);
        if (mounted) setLoading(false);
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
      setProfile,
      loading,
      configured: isSupabaseConfigured,
      refreshProfile: () => loadProfile(session?.user?.id),
      updateProfile,
      uploadAvatar,
      signOut: () => supabase?.auth.signOut()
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
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}