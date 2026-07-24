import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Send, Video } from "lucide-react";

export default function GroupChat({ group, user, profile, onBack }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    loadMessages();

    // Subscribe to live updates for ALL messages, filter to this group client-side
    const unsubscribe = base44.entities.Message.subscribe((event) => {
      if (event.data?.group_id !== group.id) return;

      if (event.type === "create") {
        setMessages((prev) => [...prev, event.data]);
      }
    });

    return () => unsubscribe();
  }, [group.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadMessages = async () => {
    const msgs = await base44.entities.Message.filter({ group_id: group.id });
    msgs.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    setMessages(msgs);
    setLoading(false);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const messageText = text.trim();
    setText("");
    await base44.entities.Message.create({
      group_id: group.id,
      sender_id: user.id,
      sender_name: profile.display_name,
      sender_emoji: profile.avatar_emoji,
      text: messageText,
    });
    // Note: we don't manually add it to state here — the subscribe()
    // callback above will receive it and add it, same as for everyone else.
  };

  const startCall = () => {
    const roomName = `srm-${group.id}`;
    window.open(`https://meet.jit.si/${roomName}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50/30 flex flex-col">
      <div className="max-w-2xl mx-auto w-full px-6 py-6 flex flex-col flex-1">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <span className="font-semibold text-slate-800">
            {group.day} · {group.slot}
          </span>
          <Button onClick={startCall} className="h-9 px-3 rounded-xl flex items-center gap-1.5">
            <Video className="w-4 h-4" /> Call
          </Button>
        </div>

        {/* Messages */}
        <div className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 overflow-y-auto mb-4 min-h-[400px] max-h-[500px]">
          {loading ? (
            <p className="text-slate-400 text-sm text-center py-8">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">
              No messages yet — say hi to your group!
            </p>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isMe = msg.sender_id === user.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                        isMe
                          ? "bg-primary text-primary-foreground"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {!isMe && (
                        <p className="text-xs font-medium opacity-70 mb-0.5">
                          {msg.sender_emoji} {msg.sender_name}
                        </p>
                      )}
                      <p className="text-sm">{msg.text}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 h-12 px-4 rounded-xl border border-slate-200 bg-white text-sm"
          />
          <Button type="submit" className="h-12 w-12 rounded-xl p-0 flex items-center justify-center">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}