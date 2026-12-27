import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react';
import { BRAND } from '@/src/config/brand';

interface ContactErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [copied, setCopied] = useState(false);
  const [preparedMailto, setPreparedMailto] = useState<string | null>(null);

  const validate = () => {
    const next: ContactErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (subject.trim().length < 3) {
      next.subject = 'Please add a short subject line.';
    }
    if (message.trim().length < 15) {
      next.message = 'Please write at least 15 characters so we can respond helpfully.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setPreparedMailto(null);
    if (!validate()) return;

    const encodedSubject = encodeURIComponent(`[${BRAND.name}] ${subject.trim()}`);
    const encodedBody = encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
    );
    setPreparedMailto(
      `mailto:${BRAND.contactEmail}?subject=${encodedSubject}&body=${encodedBody}`
    );
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(BRAND.contactEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const clearError = (field: keyof ContactErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
    setErrors({});
    setPreparedMailto(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
      <header className="max-w-3xl">
        <p className="text-xs font-medium tracking-wide text-[#27E6EC]">
          Contact Us
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#F1EFFA] sm:text-5xl">
          Get in Touch
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#B5B2CE]">
          Have feedback, game ideas, questions about {BRAND.name}, or suggestions for upcoming
          brain teasers? We would love to hear from you.
        </p>
      </header>

      <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Contact info column */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="glass-panel rounded-3xl p-7 sm:p-8">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#27E6EC]/35 bg-[#120C1F] text-[#27E6EC]">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="mt-5 font-display text-xl font-semibold text-[#F1EFFA]">
              Direct Email
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A39FBD]">
              Reach out directly for project inquiries, bug reports, or collaboration ideas.
            </p>

            <div className="mt-5 rounded-xl border border-[#6F71A1]/28 bg-[#0B0714]/80 p-4">
              <a
                href={`mailto:${BRAND.contactEmail}`}
                className="block break-all font-mono text-sm text-[#27E6EC] transition-colors hover:text-[#F1EFFA]"
              >
                {BRAND.contactEmail}
              </a>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#6F71A1]/30 bg-[#120C1F] px-3 text-xs font-medium text-[#D0CCE6] transition-colors hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#18A387]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy email</span>
                    </>
                  )}
                </button>
                <a
                  href={`mailto:${BRAND.contactEmail}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#6F71A1]/30 bg-[#120C1F] px-3 text-xs font-medium text-[#D0CCE6] transition-colors hover:border-[#9B5CF6]/60 hover:text-[#F1EFFA]"
                >
                  <span>Open email app</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="glass-panel-subtle rounded-2xl p-6">
            <div className="flex items-start gap-3">
              <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#9B5CF6]" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#F1EFFA]">
                  Share Your Feedback
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A39FBD]">
                  This platform is actively evolving as a university major project. Suggestions
                  for puzzle mechanics, accessibility improvements, or UI refinements are
                  always welcome.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Contact Form column */}
        <section className="lg:col-span-7">
          <div className="glass-panel rounded-3xl p-7 sm:p-9">
            <h2 className="font-display text-2xl font-semibold text-[#F1EFFA]">
              Send a Message
            </h2>
            <p className="mt-1.5 text-sm text-[#A39FBD]">
              No server mail relay is attached in this build. Submitting validates your
              message and prepares a pre-filled email draft addressed to{' '}
              <span className="text-[#D0CCE6]">{BRAND.contactEmail}</span>.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-[#D0CCE6]"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      clearError('name');
                    }}
                    placeholder="Your name"
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] placeholder:text-[#6F6A8A] focus:outline-none ${
                      errors.name
                        ? 'border-rose-400/70 focus:border-rose-400'
                        : 'border-[#6F71A1]/32 focus:border-[#27E6EC]/75'
                    }`}
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-[#D0CCE6]"
                  >
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      clearError('email');
                    }}
                    placeholder="you@example.com"
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] placeholder:text-[#6F6A8A] focus:outline-none ${
                      errors.email
                        ? 'border-rose-400/70 focus:border-rose-400'
                        : 'border-[#6F71A1]/32 focus:border-[#27E6EC]/75'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-medium text-[#D0CCE6]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    clearError('subject');
                  }}
                  placeholder="Game idea, feedback, or question"
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] placeholder:text-[#6F6A8A] focus:outline-none ${
                    errors.subject
                      ? 'border-rose-400/70 focus:border-rose-400'
                      : 'border-[#6F71A1]/32 focus:border-[#27E6EC]/75'
                  }`}
                />
                {errors.subject && (
                  <p className="mt-1.5 text-xs text-rose-300">{errors.subject}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#D0CCE6]"
                  >
                    Message
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#8E89A8]">
                    {message.trim().length} chars
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    clearError('message');
                  }}
                  placeholder="Write your feedback, suggestion, or question..."
                  className={`mt-1.5 w-full resize-y rounded-xl border bg-[#0B0714]/85 px-4 py-3 text-sm leading-relaxed text-[#F1EFFA] placeholder:text-[#6F6A8A] focus:outline-none ${
                    errors.message
                      ? 'border-rose-400/70 focus:border-rose-400'
                      : 'border-[#6F71A1]/32 focus:border-[#27E6EC]/75'
                  }`}
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-rose-300">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                className="btn-neon-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA] sm:w-auto"
              >
                <Send className="h-4 w-4" />
                <span>Send Message</span>
              </button>
            </form>

            {preparedMailto && (
              <div
                role="status"
                className="mt-6 rounded-2xl border border-[#18A387]/45 bg-[#18A387]/10 p-5"
              >
                <p className="font-display text-base font-semibold text-[#F1EFFA]">
                  Your message is validated and ready to send
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#CDEAE4]">
                  Because no email server is connected in this frontend build, click below to
                  open your email client with the draft pre-filled to {BRAND.contactEmail}.
                  Nothing was transmitted automatically.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={preparedMailto}
                    className="btn-neon-primary inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold text-[#F1EFFA]"
                  >
                    <span>Open Pre-filled Email</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex h-10 items-center rounded-lg px-4 text-xs font-medium text-[#C8C4DE] transition-colors hover:text-[#F1EFFA]"
                  >
                    Clear form
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
