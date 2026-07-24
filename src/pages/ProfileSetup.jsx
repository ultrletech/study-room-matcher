import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const EMOJIS = ["📚", "🎓", "☕", "🧠", "✨", "🔥", "🌱", "🦉", "⚡", "🎯"];
const STYLES = ["Quiet & focused", "Discussion-heavy", "Flexible"];

export default function ProfileSetup({ user, existingProfile, onComplete, onCancel }) {
  const [displayName, setDisplayName] = useState(existingProfile?.display_name || "");
  const [course, setCourse] = useState(existingProfile?.course || "");
  const [year, setYear] = useState(existingProfile?.year || "");
  const [bio, setBio] = useState(existingProfile?.bio || "");
  const [studyStyle, setStudyStyle] = useState(existingProfile?.study_style || STYLES[0]);
  const [avatarEmoji, setAvatarEmoji] = useState(existingProfile?.avatar_emoji || EMOJIS[0]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isEditing = !!existingProfile;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const trimmedName = displayName.trim();

    // Only check for name collisions if the name actually changed
    if (!isEditing || trimmedName !== existingProfile.display_name) {
      const existing = await base44.entities.Profile.filter({
        display_name: trimmedName,
      });
      if (existing.length > 0) {
        setError("That name is already taken — try adding a last initial or number.");
        setLoading(false);
        return;
      }
    }

    const data = {
      student_id: user.id,
      display_name: trimmedName,
      course,
      year,
      bio,
      study_style: studyStyle,
      avatar_emoji: avatarEmoji,
    };

    let profile;
    if (isEditing) {
      profile = await base44.entities.Profile.update(existingProfile.id, data);
    } else {
      profile = await base44.entities.Profile.create(data);
    }

    setLoading(false);
    onComplete(profile);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-orange-50/30 px-6 py-12">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold text-slate-900 text-center mb-1">
          {isEditing ? "Edit your profile" : "Set up your profile"}
        </h1>
        <p className="text-slate-500 text-sm text-center mb-8">
          This is how other students will see you
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Pick an avatar</p>
            <div className="flex flex-wrap gap-2">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatarEmoji(emoji)}
                  className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center border-2 transition-all ${
                    avatarEmoji === emoji
                      ? "border-accent bg-accent/10"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Input
              placeholder="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="h-12 bg-white border-slate-200 rounded-xl"
              required
            />
            {error && <p className="text-sm text-red-500 mt-1.5">{error}</p>}
          </div>

          <Input
            placeholder="Course (e.g. Computer Science)"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="h-12 bg-white border-slate-200 rounded-xl"
            required
          />
          <Input
            placeholder="Year / Level (e.g. Level 200)"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="h-12 bg-white border-slate-200 rounded-xl"
            required
          />
          <textarea
            placeholder="Short bio (optional)"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-none h-20"
          />

          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Study style</p>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setStudyStyle(style)}
                  className={`px-3 py-2 rounded-xl text-sm border-2 transition-all ${
                    studyStyle === style
                      ? "border-accent bg-accent/10 text-slate-900"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            {isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="h-12 rounded-xl flex-1"
              >
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={loading} className="h-12 rounded-xl flex-1">
              {loading ? "Saving..." : isEditing ? "Save changes" : "Continue"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}