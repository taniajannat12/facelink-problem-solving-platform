
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Send, MessageCircle } from "lucide-react";

export default function DirectChatPage() {
  const { id } = useParams();

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch(`/api/conversations/${id}/messages`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (data.success) {
        setMessages(data.messages);
        setCurrentUserId(data.currentUserId);
        setConversation(data.conversation);
      }
    } catch (error) {
      console.error("Messages loading error:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;

    loadMessages();

    const interval = setInterval(loadMessages, 2000);

    return () => clearInterval(interval);
  }, [id, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim() || sending) return;

    setSending(true);

    try {
      const response = await fetch(`/api/conversations/${id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: message }),
      });

      const data = await response.json();

      if (data.success) {
        setMessage("");
        await loadMessages();
      } else {
        alert(data.message || "Message could not be sent.");
      }
    } catch (error) {
      console.error("Message sending error:", error);
      alert("Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  const recipientId = conversation?.participants?.find(
    (participantId) => participantId !== currentUserId
  );

  const recipientName =
    conversation?.participantNames?.[recipientId] || "User";

  return (
    <main className="min-h-screen bg-[#080808] text-white flex flex-col">
      <div className="border-b border-white/10 px-5 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Link
            href="/"
            className="text-gray-400 hover:text-white transition"
          >
            <ArrowLeft size={21} />
          </Link>

          <div className="w-11 h-11 rounded-full bg-pink-500/15 flex items-center justify-center text-pink-400">
            <MessageCircle size={21} />
          </div>

          <div>
            <h1 className="font-semibold text-lg">{recipientName}</h1>
            <p className="text-xs text-green-400">Private Conversation</p>
          </div>
        </div>
      </div>

      <div className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 overflow-y-auto">
        {loading ? (
          <div className="text-center text-gray-400 py-10">
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-500 py-16">
            <MessageCircle size={35} className="mx-auto mb-3" />
            <p>No messages yet. Start the conversation.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((item) => {
              const isMine = item.senderId === currentUserId;

              return (
                <div
                  key={item._id}
                  className={`flex ${
                    isMine ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      isMine
                        ? "bg-pink-600 text-white rounded-br-sm"
                        : "bg-[#1b1b1b] border border-white/10 text-gray-100 rounded-bl-sm"
                    }`}
                  >
                    {!isMine && (
                      <p className="text-xs text-pink-400 mb-1">
                        {item.senderName}
                      </p>
                    )}

                    <p className="text-sm whitespace-pre-wrap break-words">
                      {item.text}
                    </p>

                    <div
                      className={`text-[10px] mt-2 ${
                        isMine ? "text-pink-100" : "text-gray-500"
                      }`}
                    >
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="border-t border-white/10 px-4 py-4">
        <form
          onSubmit={sendMessage}
          className="max-w-4xl mx-auto flex items-center gap-3"
        >
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message..."
            className="flex-1 bg-[#171717] border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-pink-500"
          />

          <button
            type="submit"
            disabled={!message.trim() || sending}
            className="bg-pink-600 hover:bg-pink-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl px-5 py-3 transition"
          >
            <Send size={19} />
          </button>
        </form>
      </div>
    </main>
  );
}
