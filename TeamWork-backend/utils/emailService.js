const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const EMAIL_REQUEST_TIMEOUT_MS = 10000;

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const sanitizeHeaderText = (value = '') =>
    String(value)
        .replace(/[\r\n]+/g, ' ')
        .trim();

const parseJsonSafely = (rawText) => {
    if (!rawText) return null;
    try {
        return JSON.parse(rawText);
    } catch {
        return null;
    }
};

const isEmailConfigured = () =>
    Boolean(process.env.BREVO_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());

const sendInvitationEmail = async (toEmail, teamName, inviteCode) => {
    const apiKey = process.env.BREVO_API_KEY?.trim();
    const senderEmail = process.env.EMAIL_FROM?.trim();
    const senderName =
        sanitizeHeaderText(process.env.EMAIL_FROM_NAME || 'TeamWork') || 'TeamWork';

    if (!apiKey) {
        throw new Error('Brevo email service is missing BREVO_API_KEY');
    }

    if (!senderEmail) {
        throw new Error('Brevo email service is missing EMAIL_FROM');
    }

    const recipientEmail = typeof toEmail === 'string' ? toEmail.trim() : '';
    if (!recipientEmail) {
        throw new Error('Recipient email address is required');
    }

    const frontendUrl = (
        process.env.FRONTEND_URL || 'http://localhost:5173'
    ).replace(/\/+$/, '');

    const inviteLink =
        `${frontendUrl}/join?code=${encodeURIComponent(inviteCode)}`;

    const cleanTeamName = sanitizeHeaderText(teamName || 'your team');
    const safeTeamName = escapeHtml(cleanTeamName);
    const safeInviteCode = escapeHtml(inviteCode);

    const htmlContent = `
        <html>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; line-height: 1.5;">
                <h2>You are invited!</h2>
                <p>You have been invited to join the team
                    <b>${safeTeamName}</b>.
                </p>
                <p>Click the link below to accept your invitation:</p>
                <p style="margin: 20px 0;">
                    <a href="${inviteLink}"
                       style="display: inline-block; padding: 10px 20px; background-color: #4f46e5;
                       color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
                        Join Team
                    </a>
                </p>
                <p>Or manually enter this code on the join page:
                    <b>${safeInviteCode}</b>
                </p>
                <p>This link expires in 24 hours.</p>
            </body>
        </html>
    `;

    const textContent = [
        'You are invited!',
        '',
        `You have been invited to join the team "${cleanTeamName}".`,
        '',
        'Open the link below to accept your invitation:',
        inviteLink,
        '',
        `Or manually enter this invitation code on the join page: ${inviteCode}`,
        '',
        'This link expires in 24 hours.'
    ].join('\n');

    const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            'api-key': apiKey
        },
        body: JSON.stringify({
            sender: {
                name: senderName,
                email: senderEmail
            },
            to: [{ email: recipientEmail }],
            subject: `You are invited to join team "${cleanTeamName}"`,
            htmlContent,
            textContent
        }),
        signal: AbortSignal.timeout(EMAIL_REQUEST_TIMEOUT_MS)
    });

    const rawBody = await response.text();
    const data = parseJsonSafely(rawBody);

    if (!response.ok) {
        const providerDetail =
            data?.message || data?.code || response.statusText || 'Unknown error';
        const error = new Error(
            `Email delivery failed (${response.status}): ${providerDetail}`
        );
        error.status = response.status;
        if (data?.code) {
            error.code = data.code;
        }
        throw error;
    }

    if (!data?.messageId) {
        throw new Error('Email provider did not confirm message acceptance');
    }

    return data;
};

module.exports = { isEmailConfigured, sendInvitationEmail };
