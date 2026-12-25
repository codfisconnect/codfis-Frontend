// Email notifications via Brevo transactional email API.
// Enabled only when these environment variables are set on the backend host
// (e.g. Render):
//   BREVO_API_KEY          - Brevo API key
//   EMAIL_FROM             - verified sender email in Brevo
//   INTERNSHIP_NOTIFY_EMAIL - inbox that receives internship applications
//                             (defaults to HR@codfis.com)
// Without them, isEnabled() is false and callers must not claim an email
// was sent; applications are still saved in the database / admin panel.

function config() {
  return {
    apiKey: (process.env.BREVO_API_KEY || '').trim(),
    from: (process.env.EMAIL_FROM || '').trim(),
    fromName: (process.env.EMAIL_FROM_NAME || 'Codfis Technologies').trim(),
    internshipTo: (process.env.INTERNSHIP_NOTIFY_EMAIL || 'HR@codfis.com').trim()
  };
}

exports.isEnabled = () => {
  const c = config();
  return Boolean(c.apiKey && c.from);
};

exports.sendInternshipApplicationEmail = async (app) => {
  const c = config();
  if (!c.apiKey || !c.from) {
    return { sent: false, reason: 'email-not-configured' };
  }
  const lines = [
    'New internship application from codfis.com',
    '',
    `Name: ${app.name}`,
    `Email: ${app.email}`,
    `Phone: ${app.phone}`,
    `Total years of experience: ${app.experienceYears}`,
    `Stream: ${app.stream}`,
    app.currentStatus ? `Current status / education: ${app.currentStatus}` : null,
    app.message ? `Message: ${app.message}` : null,
    '',
    `Application reference: ${app.applicationId}`,
    'Reply to this email to contact the candidate.'
  ].filter(Boolean);

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'api-key': c.apiKey
    },
    body: JSON.stringify({
      sender: { email: c.from, name: c.fromName },
      to: [{ email: c.internshipTo }],
      replyTo: { email: app.email, name: app.name },
      subject: `Internship Application: ${app.name} — ${app.stream}`,
      textContent: lines.join('\n')
    })
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('Brevo email failed:', res.status, detail.slice(0, 300));
    return { sent: false, reason: 'email-send-failed' };
  }
  return { sent: true };
};
