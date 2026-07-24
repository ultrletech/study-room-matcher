import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import AuthPage from "@/pages/Auth";
import ProfileSetup from "@/pages/ProfileSetup";
import Dashboard from "@/pages/Dashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const isLoggedIn = await base44.auth.isAuthenticated();
      if (isLoggedIn) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        await loadProfile(currentUser.id);
      }
    } catch (err) {
      console.error("Auth check failed", err);
    } finally {
      setCheckingAuth(false);
    }
  };

  const loadProfile = async (userId) => {
    const profiles = await base44.entities.Profile.filter({ student_id: userId });
    if (profiles.length > 0) {
      setProfile(profiles[0]);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-slate-200 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        onLoginSuccess={async (loggedInUser) => {
          setCheckingAuth(true);
          setUser(loggedInUser);
          await loadProfile(loggedInUser.id);
          setCheckingAuth(false);
        }}
      />
    );
  }

  if (!profile) {
    return <ProfileSetup user={user} onComplete={(newProfile) => setProfile(newProfile)} />;
  }

  if (editingProfile) {
    return (
      <ProfileSetup
        user={user}
        existingProfile={profile}
        onComplete={(updatedProfile) => {
          setProfile(updatedProfile);
          setEditingProfile(false);
        }}
        onCancel={() => setEditingProfile(false)}
      />
    );
  }

  return <Dashboard user={user} profile={profile} onEditProfile={() => setEditingProfile(true)} />;
}