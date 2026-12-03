
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Send } from "lucide-react";

export default function StartConversation({ targetAccountType = "solver" }) {
  const router = useRouter();

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function loadUsers() {
      try {
        const response = await fetch(
          `/api/users?accountType=${targetAccountType}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (data.success) {
          setUsers(data.users || []);
        }
      } catch (error) {
        console.error("Users loading error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadUsers();
  }, [targetAccountType]);

  const handleSend = async (e) => {
    e.preventDefault();

    if (!selectedUser || !message.trim() || sending) return;

    setSending(true);

    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipientId: selectedUser,
          message: message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || "Message could not be sent.");
        return;
      }

      router.push(`/messages/${data.conversationId}`);
    } catch (error) {
      console.error("Conversation error:", error);
      alert("Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-[#151515] border border-white/10 rounded-2xl p-5">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center">
          <MessageCircle size={20} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white">
            Start a Conversation
          </h2>
          <p className="text-sm text-gray-500">
            Connect and discuss problems privately.
          </p>
        </div>
      </div>

      <form onSubmit={handleSend} className="space-y-4">
        <div>
          <label className="block text-sm text-gray-300 mb-2">
            Select {targetAccountType === "solver" ? "Solver" : "Seeker"}
          </label>

          <select
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            disabled={loading || users.length === 0}
            className="w-full bg-[#202020] border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-pink-500"
          >
            <option value="">
              {loading
                ? "Loading users..."
                : users.length === 0
                  ? "No users available"
                  : "Choose a user"}
            </option>

            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} {user.skills ? `- ${user.skills}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-300 mb-2">
            Your Message
          </label>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message..."
            rows={4}
            className="w-full bg-[#202020] border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-pink-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={!selectedUser || !message.trim() || sending}
          className="w-full flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium rounded-xl py-3 transition"
        >
          <Send size={17} />
          {sending ? "Sending..." : "Send Message"}
        </button>
      </form>
    </section>
  );
}
