import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Trash2, Users, Sparkles, MessageCircle } from "lucide-react";
import logo from "@/assets/logo.png";
import GroupChat from "@/pages/GroupChat";
import confetti from "canvas-confetti";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SLOTS = ["8-10am", "10-12pm", "12-2pm", "2-4pm", "4-6pm", "6-8pm"];

function buildCalendarLinks(group) {
  if (!group.date) return { googleUrl: null };

  const slotToHours = {
    "8-10am": [8, 10],
    "10-12pm": [10, 12],
    "12-2pm": [12, 14],
    "2-4pm": [14, 16],
    "4-6pm": [16, 18],
    "6-8pm": [18, 20],
  };
  const [startHour, endHour] = slotToHours[group.slot] || [9, 10];

  const start = new Date(`${group.date}T00:00:00`);
  start.setHours(startHour, 0, 0);
  const end = new Date(`${group.date}T00:00:00`);
  end.setHours(endHour, 0, 0);

  const formatForUrl = (d) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const title = encodeURIComponent("Study Room Matcher Session");
  const details = encodeURIComponent("Study group session via Study Room Matcher");
  const googleUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${formatForUrl(start)}/${formatForUrl(end)}&details=${details}`;

  return { googleUrl };
}

function getNextDateForDay(dayName) {
  const dayIndex = DAYS.indexOf(dayName);
  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7;
  let diff = dayIndex - todayIndex;
  if (diff < 0) diff += 7;
  const target = new Date(today);
  target.setDate(today.getDate() + diff);
  return target.toISOString().split("T")[0];
}

export default function Dashboard({ user, profile, onEditProfile }) {
  const [mySlots, setMySlots] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [groupProfiles, setGroupProfiles] = useState({});
  const [selectedDay, setSelectedDay] = useState(DAYS[0]);
  const [selectedSlot, setSelectedSlot] = useState(SLOTS[0]);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [openChatGroup, setOpenChatGroup] = useState(null);
  const [celebrationGroup, setCelebrationGroup] = useState(null);

  const loadData = async () => {
    const slots = await base44.entities.Availability.filter({ student_id: user.id });

    const allGroups = await base44.entities.StudyGroup.list();
    const mine = allGroups.filter((g) => g.member_ids?.includes(user.id) && g.status === "active");
    setMyGroups(mine);

    const activeGroupIds = new Set(mine.map((g) => g.id));
    const slotsWithCorrectMatchStatus = slots.map((s) => ({
      ...s,
      matched_group_id: activeGroupIds.has(s.matched_group_id) ? s.matched_group_id : null,
    }));
    setMySlots(slotsWithCorrectMatchStatus);

    const allProfiles = await base44.entities.Profile.list();
    const profilesByGroup = {};
    for (const group of mine) {
      profilesByGroup[group.id] = group.member_ids
        .map((memberId) => allProfiles.find((p) => p.student_id === memberId))
        .filter(Boolean);
    }
    setGroupProfiles(profilesByGroup);

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const addSlot = async (e) => {
    e.preventDefault();
    const alreadyExists = mySlots.some(
      (s) => s.day === selectedDay && s.slot === selectedSlot
    );
    if (alreadyExists) return;

    await base44.entities.Availability.create({
      student_id: user.id,
      day: selectedDay,
      date: getNextDateForDay(selectedDay),
      slot: selectedSlot,
    });
    loadData();
  };

  const removeSlot = async (id) => {
    await base44.entities.Availability.delete(id);
    loadData();
  };

  const leaveGroup = async (group) => {
    const updatedMembers = group.member_ids.filter((id) => id !== user.id);

    if (updatedMembers.length < 2) {
      await base44.entities.StudyGroup.update(group.id, {
        member_ids: updatedMembers,
        status: "disbanded",
      });
    } else {
      await base44.entities.StudyGroup.update(group.id, {
        member_ids: updatedMembers,
      });
    }

    loadData();
  };

  const runMatching = async () => {
    setMatching(true);
    const previousGroupIds = new Set(myGroups.map((g) => g.id));
    try {
      await base44.functions.invoke("match-groups", {});

      const allGroups = await base44.entities.StudyGroup.list();
      const mine = allGroups.filter((g) => g.member_ids?.includes(user.id) && g.status === "active");
      const newlyFormed = mine.find((g) => !previousGroupIds.has(g.id));

      await loadData();

      if (newlyFormed) {
        setCelebrationGroup(newlyFormed);
        confetti({
          particleCount: 120,
          spread: 90,
          origin: { y: 0.6 },
          colors: ["#FF7A59", "#16324F", "#ffffff"],
        });
      }
    } finally {
      setMatching(false);
    }
  };

  if (openChatGroup) {
    return (
      <GroupChat
        group={openChatGroup}
        user={user}
        profile={profile}
        onBack={() => setOpenChatGroup(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50/30">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-2">
            <img src={logo} alt="Study Room Matcher" className="w-8 h-8" />
            <span className="font-bold text-lg text-slate-900">Study Room Matcher</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={onEditProfile}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              {profile?.avatar_emoji} {profile?.display_name}
            </button>
            <button
              onClick={() => base44.auth.logout()}
              className="text-sm text-slate-400 hover:text-slate-600"
            >
              Log out
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-8">
          <h2 className="font-semibold text-slate-900 mb-4">When are you free?</h2>
          <form onSubmit={addSlot} className="flex gap-3 flex-wrap">
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={selectedSlot}
              onChange={(e) => setSelectedSlot(e.target.value)}
              className="h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm"
            >
              {SLOTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <Button type="submit" className="h-11 px-5 rounded-xl">
              Add
            </Button>
          </form>
        </div>

        <div className="mb-8">
          <h2 className="font-semibold text-slate-900 mb-3">Your availability</h2>
          {loading ? (
            <p className="text-slate-400 text-sm">Loading...</p>
          ) : mySlots.length === 0 ? (
            <p className="text-slate-400 text-sm">No slots yet — add one above.</p>
          ) : (
            <div className="space-y-2">
              {mySlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100"
                >
                  <span className="text-sm text-slate-700">
                    {slot.day} · {slot.slot}
                    {slot.matched_group_id && (
                      <span className="ml-2 text-xs text-accent font-medium">Matched</span>
                    )}
                  </span>
                  <button
                    onClick={() => removeSlot(slot.id)}
                    className="text-slate-300 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button
          onClick={runMatching}
          disabled={matching}
          className="w-full h-12 rounded-xl mb-8 flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          {matching ? "Finding matches..." : "Find my study group"}
        </Button>

        <div>
          <h2 className="font-semibold text-slate-900 mb-3">Your study groups</h2>
          {myGroups.length === 0 ? (
            <p className="text-slate-400 text-sm">No matches yet.</p>
          ) : (
            <div className="space-y-4">
              {myGroups.map((group) => (
                <div
                  key={group.id}
                  className="p-4 bg-white rounded-xl border border-slate-100 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-accent" />
                      <span className="font-medium text-slate-800">
                        {group.day}, {group.date} · {group.slot}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {buildCalendarLinks(group).googleUrl && (
                        
                          <a href={buildCalendarLinks(group).googleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-slate-500 hover:text-slate-700"
                        >
                          Add to Calendar
                        </a>
                      )}
                      <button
                        onClick={() => setOpenChatGroup(group)}
                        className="flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {(groupProfiles[group.id] || []).map((p) => (
                      <div key={p.id} className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center text-lg">
                          {p.avatar_emoji || "👤"}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {p.display_name}
                            {p.student_id === user.id && (
                              <span className="text-slate-400 font-normal"> (you)</span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {[p.course, p.year].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </div>
                    ))}
                    </div>
                    <button
                      onClick={() => {
                        if (window.confirm("Leave this study group?")) {
                          leaveGroup(group)
                        }
                      }}
                      className="text-xs text-slate-400 hover:text-red-500"
                      >
                        Leave group
                      </button> 
                  </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {celebrationGroup && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center px-6 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-xl">
            <div className="text-5xl mb-3">🎉</div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">You've been matched!</h2>
            <p className="text-slate-500 text-sm mb-6">
              New study group for {celebrationGroup.day} · {celebrationGroup.slot}
            </p>
            <Button
              onClick={() => setCelebrationGroup(null)}
              className="w-full h-11 rounded-xl"
            >
              Let's go!
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}