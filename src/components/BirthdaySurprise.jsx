import { useEffect, useMemo, useState } from "react";
import { Cake, PartyPopper } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function BirthdaySurprise() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);

  const isToday = useMemo(() => {
    if (!profile?.birthday) return false;
    const [, month, day] = profile.birthday.split("-").map(Number);
    const now = new Date();
    return month === now.getMonth() + 1 && day === now.getDate();
  }, [profile?.birthday]);

  useEffect(() => {
    const preview =
      window.location.search.includes("birthday") ||
      window.location.hash.includes("birthday");
    if (!user || (!isToday && !preview)) return;
    const key = `ghost-birthday-${user.id}-${new Date().getFullYear()}`;
    if (!preview && localStorage.getItem(key)) return;
    const timer = setTimeout(() => setOpen(true), 800);
    return () => clearTimeout(timer);
  }, [user, isToday]);

  if (!open) return null;

  const close = () => {
    localStorage.setItem(
      `ghost-birthday-${user.id}-${new Date().getFullYear()}`,
      "shown"
    );
    setOpen(false);
  };

  const firstName = (profile?.full_name || "friend").split(" ")[0];

  return (
    <div className="birthday-overlay" role="dialog" aria-modal="true">
      <div className="birthday-confetti" aria-hidden="true">
        {Array.from({ length: 40 }).map((_, i) => (
          <span key={i} style={{ "--i": i }} />
        ))}
      </div>
      <div className="birthday-card">
        <span className="birthday-icon">
          <Cake size={30} />
        </span>
        <h2>Happy Birthday, {firstName}! 🎉</h2>
        <p>
          GHOST-OS remembered you 😊. Wishing you more clients, more wins, and a
          year that treats you well.
        </p>
        <button className="birthday-button" onClick={close}>
          <PartyPopper size={17} /> Thank you
        </button>
      </div>
    </div>
  );
}