import { useId, useState } from 'react';

export default function NewsletterSignup() {
  const emailId = useId();
  const noteId = useId();
  const [status, setStatus] = useState('');

  function subscribe(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get('email').trim();
    try {
      localStorage.setItem('prince-demo-newsletter-email', email);
      setStatus('Demo signup saved on this device.');
      form.reset();
    } catch {
      setStatus('Your browser could not save this demo signup.');
    }
  }

  return (
    <form className="footer-newsletter" onSubmit={subscribe}>
      <label htmlFor={emailId}>Newsletter</label>
      <div className="footer-newsletter-fields">
        <input id={emailId} name="email" type="email" autoComplete="email" placeholder="Your email address" aria-describedby={noteId} required />
        <button type="submit">Subscribe</button>
      </div>
      <small id={noteId}>Demo only. Signup is stored on this device.</small>
      <span className="footer-newsletter-status" role="status">{status}</span>
    </form>
  );
}
