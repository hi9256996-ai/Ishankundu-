import React, { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { SupportTicket } from '../types/marketplace';
import { createSupportTicket, fetchSupportTickets } from '../services/firestoreService';

export const SupportPage: React.FC = () => {
  const { firebaseUser, userPublic, setAuthModalOpen, showToast } = useApp();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [category, setCategory] = useState<SupportTicket['category']>('general');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = async () => {
    if (!firebaseUser) return;
    try {
      const list = await fetchSupportTickets(firebaseUser.uid, false);
      setTickets(list);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [firebaseUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userPublic) {
      setAuthModalOpen(true);
      return;
    }
    if (subject.trim().length < 4 || description.trim().length < 10) {
      showToast('error', 'Enter a clear subject and description (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await createSupportTicket(firebaseUser.uid, userPublic.displayName, {
        category,
        subject,
        description,
      });
      setSubject('');
      setDescription('');
      showToast('success', 'Support ticket submitted.');
      await loadTickets();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const faqs = [
    {
      q: 'Does FRAGZIVO charge any commission or listing fee?',
      a: 'No. In Phase 1, FRAGZIVO is 100% free for customers and creators. There are no commissions, subscriptions, or listing fees.',
    },
    {
      q: 'How are payments handled between customers and creators?',
      a: 'FRAGZIVO does not collect, hold, or escrow funds. Customers and creators agree on scope and arrange payment directly inside their order.',
    },
    {
      q: 'Who can leave a verified review?',
      a: 'Only customers who have completed an actual order on FRAGZIVO can submit a verified review for that order.',
    },
    {
      q: 'How can I appeal a suspended account or report abuse?',
      a: 'Submit a support ticket below with category "Account Appeal" or "Trust & Safety", or use the Report button on any listing or message.',
    },
  ];

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-white">FRAGZIVO Support Center</h1>
        <p className="text-sm text-slate-400">Help guides, FAQs, dispute assistance, and direct ticket tracking.</p>
      </div>

      {/* FAQs */}
      <section className="grid md:grid-cols-2 gap-4">
        {faqs.map((faq) => (
          <div key={faq.q} className="rounded-xl border border-white/10 bg-[#0D1322] p-5 space-y-2">
            <h2 className="text-sm font-bold text-white">{faq.q}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </section>

      {/* Support Ticket Form */}
      <section className="grid lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0D1322] p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Submit Support Ticket or Appeal</h2>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicket['category'])}
              className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white"
            >
              <option value="general">General Support</option>
              <option value="order_help">Order Assistance</option>
              <option value="account_appeal">Account Appeal</option>
              <option value="safety">Trust & Safety Complaint</option>
              <option value="technical">Technical Issue</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Summarize your request"
              className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Details</label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include relevant order IDs, creator names, or details..."
              className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : firebaseUser ? 'Submit Ticket' : 'Sign In to Submit Ticket'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Your Tickets</h2>
          {!firebaseUser ? (
            <p className="text-sm text-slate-400">Sign in to view and track your support tickets.</p>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-slate-400">No support tickets submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {tickets.map((tkt) => (
                <div key={tkt.ticketId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-400">{tkt.ticketId}</span>
                    <span className="font-semibold text-cyan-300 uppercase">{tkt.status}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{tkt.subject}</h3>
                  <p className="text-xs text-slate-300">{tkt.description}</p>
                  {tkt.adminResponse && (
                    <div className="pt-2 border-t border-white/10 text-xs text-emerald-300">
                      <strong>Admin Response:</strong> {tkt.adminResponse}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export const LegalPage: React.FC = () => {
  const sections = [
    {
      title: 'Terms of Service (Draft — Requires Legal Review Before Public Launch)',
      body: 'FRAGZIVO operates as a service discovery and workflow platform connecting independent gaming creators with customers. Users must provide accurate account details, verify their email address, and comply with all applicable laws.',
    },
    {
      title: 'Payment Responsibility Notice (Phase 1)',
      body: 'FRAGZIVO does not collect, hold, escrow, or transfer customer payments in Phase 1, and charges zero commission. Customers and sellers agree on pricing, milestones, and direct payment arrangements independently. FRAGZIVO does not guarantee payment completion or settle off-platform financial transfers.',
    },
    {
      title: 'Privacy Policy (Draft)',
      body: 'Account email addresses and private preferences are stored in access-restricted user records and are never displayed publicly. Uploaded media and order messages are accessible only to authorized participants and platform moderators.',
    },
    {
      title: 'Community, Seller & Customer Guidelines',
      body: 'Sellers may only upload portfolio work they actually created and must fulfill accepted orders honestly within agreed deadlines. Customers must provide clear requirements and refrain from abusive behavior or fraudulent chargebacks/claims. Fake reviews, impersonation, and spam result in suspension.',
    },
    {
      title: 'Cancellation & Dispute Policy (Draft)',
      body: 'Either party may request cancellation prior to work completion or open a dispute if scope or delivery differs from the agreed order terms. Administrators review submitted order evidence and chat logs fairly.',
    },
    {
      title: 'Copyright & Intellectual Property Policy (Draft)',
      body: 'Creators retain responsibility for licensing any third-party audio, fonts, or game assets used in deliverables unless explicitly cleared. Unauthorized re-uploads of another creator’s portfolio are strictly prohibited.',
    },
  ];

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      <div className="space-y-2 border-b border-white/10 pb-5">
        <h1 className="text-3xl font-extrabold text-white">Legal, Safety & Transparency Notices</h1>
        <p className="text-sm text-amber-300">
          Draft Policies Notice: These policy drafts are provided for controlled testing and require formal legal review prior to broad public launch.
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((sec) => (
          <article key={sec.title} className="rounded-xl border border-white/10 bg-[#0D1322] p-6 space-y-2">
            <h2 className="text-base font-bold text-white">{sec.title}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{sec.body}</p>
          </article>
        ))}
      </div>
    </main>
  );
};
