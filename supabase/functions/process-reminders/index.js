import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const secret = Deno.env.get("REMINDER_CRON_SECRET");
  if (secret && req.headers.get("x-cron-secret") !== secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL"),
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  );
  const today = new Date();
  const iso = today.toISOString().slice(0, 10);
  const users = await supabase.from("profiles").select("id,notifications_enabled");
  if (users.error) return Response.json({ error: users.error.message }, { status: 500 });

  let created = 0;
  for (const profile of users.data || []) {
    if (!profile.notifications_enabled) continue;
    const [tasks, birthdays, clientBirthdays, projects] = await Promise.all([
      supabase.from("tasks").select("id,title,due_date").eq("user_id", profile.id).eq("completed", false).not("due_date", "is", null),
      supabase.from("birthdays").select("id,name,birth_date").eq("user_id", profile.id),
      supabase.from("clients").select("id,name,birthday").eq("user_id", profile.id).not("birthday", "is", null),
      supabase.from("projects").select("id,title,deadline,price,paid_amount").eq("user_id", profile.id).not("deadline", "is", null)
    ]);
    const candidates = [];
    for (const task of tasks.data || []) {
      if (task.due_date === iso) candidates.push({ user_id: profile.id, title: "Task due today", body: task.title, kind: "deadline", due_at: iso });
    }
    const birthdayItems = [
      ...(birthdays.data || []).map(b => ({ name: b.name, date: b.birth_date })),
      ...(clientBirthdays.data || []).map(b => ({ name: b.name, date: b.birthday }))
    ];
    for (const birthday of birthdayItems) {
      const [year, month, day] = birthday.date.split("-").map(Number);
      const next = new Date(Date.UTC(today.getUTCFullYear(), month - 1, day));
      const days = Math.round((next - new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))) / 86400000);
      if ([0, 3, 7].includes(days)) candidates.push({ user_id: profile.id, title: days === 0 ? "Birthday today" : `Birthday in ${days} days`, body: birthday.name, kind: "birthday", due_at: iso });
    }
    for (const project of projects.data || []) {
      if (project.deadline === iso) candidates.push({ user_id: profile.id, title: "Project deadline today", body: project.title, kind: "deadline", due_at: iso });
      if (Number(project.price || 0) > Number(project.paid_amount || 0)) {
        candidates.push({ user_id: profile.id, title: "Payment outstanding", body: `${project.title}: balance ${Number(project.price || 0) - Number(project.paid_amount || 0)}`, kind: "payment", due_at: iso });
      }
    }
    if (candidates.length) {
      const { error } = await supabase.from("notifications").insert(candidates);
      if (!error) created += candidates.length;
    }
  }
  return Response.json({ created, date: iso });
});
