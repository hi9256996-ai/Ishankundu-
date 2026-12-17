import React, { useEffect, useState } from 'react';
import { Flag, Paperclip, Send, ShieldAlert } from 'lucide-react';
import { ChatMessage, Order } from '../types/marketplace';
import {
  fetchOrderMessages,
  sendOrderMessage,
  submitAbuseReport,
  updateUserPrivateSettings,
  uploadFileToStorage,
} from '../services/firestoreService';
import { toMillis, validateAttachmentFile } from '../utils/marketplace';
import { useApp } from '../contexts/AppContext';

interface OrderChatPanelProps {
  order: Order;
}

export const OrderChatPanel: React.FC<OrderChatPanelProps> = ({ order }) => {
  const { firebaseUser, userPublic, userPrivate, showToast } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const list = await fetchOrderMessages(order.orderId);
      setMessages(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, [order.orderId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userPublic) return;
    if (!text.trim() && !file) return;

    setSending(true);
    try {
      let attachmentUrl = '';
      let attachmentName = '';
      if (file) {
        const err = validateAttachmentFile(file);
        if (err) {
          showToast('error', err);
          setSending(false);
          return;
        }
        attachmentUrl = await uploadFileToStorage(`orders/${order.orderId}/chat/${Date.now()}_${file.name}`, file);
        attachmentName = file.name;
      }

      await sendOrderMessage(
        order.orderId,
        firebaseUser.uid,
        userPublic.displayName,
        text.trim() || `Attached ${attachmentName}`,
        attachmentUrl,
        attachmentName,
      );
      setText('');
      setFile(null);
      await loadMessages();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleReportMessage = async (msgId: string) => {
    if (!firebaseUser) return;
    await submitAbuseReport(firebaseUser.uid, 'message', msgId, `Reported message in order ${order.orderId}`);
    showToast('success', 'Message reported to administrators.');
  };

  const otherUid = firebaseUser?.uid === order.customerId ? order.sellerId : order.customerId;
  const isBlocked = userPrivate?.blockedUserIds?.includes(otherUid) ?? false;

  const handleToggleBlock = async () => {
    if (!firebaseUser || !userPrivate) return;
    const current = userPrivate.blockedUserIds || [];
    const next = isBlocked ? current.filter((id) => id !== otherUid) : [...current, otherUid];
    await updateUserPrivateSettings(firebaseUser.uid, { blockedUserIds: next });
    showToast('info', isBlocked ? 'User unblocked.' : 'User blocked.');
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#060913] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <h4 className="text-sm font-semibold text-white">Order Room · {order.orderId}</h4>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadMessages}
            className="text-xs text-cyan-300 hover:text-cyan-200"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={handleToggleBlock}
            className="text-xs text-slate-400 hover:text-rose-300 flex items-center gap-1"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{isBlocked ? 'Unblock' : 'Block User'}</span>
          </button>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
        {loading ? (
          <p className="text-xs text-slate-400">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-slate-400">No messages yet. Discuss project scope and direct payment details here.</p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === firebaseUser?.uid;
            const timeLabel = toMillis(msg.createdAt)
              ? new Date(toMillis(msg.createdAt)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '';
            return (
              <div key={msg.messageId} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2 text-xs space-y-1 ${
                    mine ? 'bg-violet-600/30 border border-violet-400/30 text-white' : 'bg-[#0D1322] border border-white/10 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                    <span>{msg.senderName}</span>
                    <span>{timeLabel}</span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  {msg.attachmentUrl && (
                    <a
                      href={msg.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                    >
                      <Paperclip className="w-3 h-3" />
                      <span>{msg.attachmentName || 'Attachment'}</span>
                    </a>
                  )}
                </div>
                {!mine && (
                  <button
                    type="button"
                    onClick={() => handleReportMessage(msg.messageId)}
                    className="mt-0.5 text-[11px] text-slate-500 hover:text-rose-400 inline-flex items-center gap-1"
                  >
                    <Flag className="w-3 h-3" />
                    <span>Report</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {!isBlocked ? (
        <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message about scope, assets, or delivery..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#0D1322] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
          <label className="px-3 py-2 rounded-lg border border-white/15 bg-[#0D1322] hover:border-cyan-400/40 text-xs text-slate-300 cursor-pointer flex items-center gap-1.5 shrink-0">
            <Paperclip className="w-3.5 h-3.5" />
            <span className="truncate max-w-[100px]">{file ? file.name : 'Attach'}</span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="submit"
            disabled={sending}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      ) : (
        <p className="text-xs text-amber-300">You have blocked this user. Unblock to continue messaging.</p>
      )}
    </div>
  );
};
