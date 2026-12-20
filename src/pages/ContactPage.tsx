import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Please enter a brief subject.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please write a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit message.');
      }
      setSuccess(data.notice || 'Thank you! Your message has been saved.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <p className="text-sm font-medium text-[#15803d] mb-1">Project Contact & Viva Inquiry</p>
        <h1 className="font-display text-3xl font-bold text-[#14221b] tracking-tight mb-2">
          Contact SMART MEAL Team
        </h1>
        <p className="text-sm sm:text-base text-[#43564b] max-w-2xl">
          Have questions about the SMART MEAL ANALYZER mini-project architecture, food dataset, or
          module workflow? Send a note below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#e4e8e1] rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-[#14221b]">Project Details</h2>
          <div className="space-y-4 text-sm text-[#43564b]">
            <div>
              <p className="font-semibold text-[#14221b]">Project Title</p>
              <p>SMART MEAL ANALYZER</p>
            </div>
            <div>
              <p className="font-semibold text-[#14221b]">Brand Name</p>
              <p>SMART MEAL</p>
            </div>
            <div>
              <p className="font-semibold text-[#14221b]">Academic Domain</p>
              <p>Artificial Intelligence & Machine Learning (College Mini-Project)</p>
            </div>
            <div className="pt-3 border-t border-[#e4e8e1] space-y-2">
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#15803d]" aria-hidden="true" />
                <span>smartmeal.project@college.edu</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#15803d]" aria-hidden="true" />
                <span>Department of Computer Science & Engineering</span>
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#14221b] mb-2">Send Feedback</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Your Name *
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-[#cfd9d2] px-3.5 py-2.5 text-sm text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Email Address *
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#cfd9d2] px-3.5 py-2.5 text-sm text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#14221b] mb-1.5">
              Subject *
            </label>
            <input
              id="contact-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Question about Nutrition Analyzer dataset"
              className="w-full rounded-xl border border-[#cfd9d2] px-3.5 py-2.5 text-sm text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-[#14221b] mb-1.5">
              Message *
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your feedback or project inquiry..."
              className="w-full rounded-xl border border-[#cfd9d2] px-3.5 py-2.5 text-sm text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
            />
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-sm text-[#991b1b]">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-xl bg-[#edf7f0] border border-[#cde2d3] flex items-center gap-2 text-sm text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#15803d] text-white text-sm font-semibold hover:bg-[#166534] disabled:opacity-60 transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Submitting...' : 'Submit Message'}
          </button>
        </form>
      </div>
    </div>
  );
};
