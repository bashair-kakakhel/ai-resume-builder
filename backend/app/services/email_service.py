import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("resumeforge.email")


def send_password_reset_email(to_email: str, reset_url: str) -> None:
    subject = "Reset your ResumeForge AI password"
    body = (
        "You requested a password reset for ResumeForge AI.\n\n"
        f"Open this link to choose a new password:\n{reset_url}\n\n"
        "If you did not request this, you can ignore this email."
    )
    if not settings.smtp_host:
        logger.info("Password reset link for %s: %s", to_email, reset_url)
        return

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.smtp_from
    message["To"] = to_email
    message.set_content(body)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
        smtp.starttls()
        if settings.smtp_user:
            smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.send_message(message)
