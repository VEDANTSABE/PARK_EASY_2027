import React, { useState } from 'react';
import { HelpCircle, Mail, Phone, Send, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function ContactPage() {
  const { user, showToast } = useAuth();
  const [contactName, setContactName] = useState(user?.fullName || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [targetType, setTargetType] = useState('support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/support', {
        method: 'POST',
        body: { contactName, contactEmail, targetType, subject, message },
      });
      setSubmitted(true);
      setSubject('');
      setMessage('');
      showToast('Message sent to SmartPark Support!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Help & Support</span>
            <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Contact SmartPark</h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Have a question about a booking, owner verification, refunds, or listing your space? Reach out anytime.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">24/7 Helpline</p>
                <a href="tel:+917620523927" className="text-xs text-slate-600 hover:text-blue-600">
                  +91 7620523927
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Email Support</p>
                <a href="mailto:vedantsabe356@gmail.com" className="text-xs text-slate-600 hover:text-blue-600">
                  vedantsabe356@gmail.com
                </a>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 rounded-2xl border border-blue-200 p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
              <HelpCircle className="w-4 h-4" /> Quick Help
            </div>
            <p className="text-xs text-blue-800">
              To cancel a booking for a refund, open your Customer Dashboard → Bookings and click Cancel at least 2 hours before start time.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900 mb-5">Send Message, Feedback or Report</h2>

            {submitted && (
              <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-800 font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                Thank you! Your ticket has been recorded and our team will review it shortly.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Email *</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="support">General Support</option>
                  <option value="feedback">Platform Feedback</option>
                  <option value="booking">Booking / Payment Issue</option>
                  <option value="listing">Report a Parking Listing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="Brief summary of your question or feedback"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Message *</label>
                <textarea
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  placeholder="Write your message here..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> {submitting ? 'Sending...' : 'Submit Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
