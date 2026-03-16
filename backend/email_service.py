"""
Email Service for ITGenie
Supports both SMTP (including Gmail SMTP) and Gmail API for sending notifications
"""

import os
import logging
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional, Dict, Any
from datetime import datetime, timezone
import warnings

# Gmail API imports
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from google.auth.transport.requests import Request as GoogleRequest
import base64

logger = logging.getLogger(__name__)

# Gmail OAuth Scopes
GMAIL_SCOPES = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.readonly",
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile"
]


class EmailService:
    """
    Email service supporting both SMTP and Gmail API
    
    SMTP Mode: Uses standard SMTP protocol (works with Gmail SMTP, Outlook, etc.)
    Gmail API Mode: Uses Google OAuth2 for sending emails
    """
    
    def __init__(self):
        self.smtp_config = None
        self.gmail_credentials = None
        
    async def send_via_smtp(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        plain_content: str,
        config: Dict[str, Any]
    ) -> bool:
        """
        Send email via SMTP
        
        Config should contain:
        - smtp_host: SMTP server host (e.g., smtp.gmail.com)
        - smtp_port: SMTP server port (e.g., 587 for TLS)
        - smtp_username: SMTP username (email address)
        - smtp_password: SMTP password or app password
        - smtp_use_tls: Whether to use TLS (default True)
        - from_name: Sender name
        """
        try:
            message = MIMEMultipart("alternative")
            message["Subject"] = subject
            message["From"] = f"{config.get('from_name', 'ITGenie')} <{config['smtp_username']}>"
            message["To"] = to_email
            
            # Add plain text and HTML versions
            part1 = MIMEText(plain_content, "plain")
            part2 = MIMEText(html_content, "html")
            message.attach(part1)
            message.attach(part2)
            
            # Send via SMTP
            await aiosmtplib.send(
                message,
                hostname=config['smtp_host'],
                port=config.get('smtp_port', 587),
                username=config['smtp_username'],
                password=config['smtp_password'],
                use_tls=config.get('smtp_use_tls', True),
                start_tls=config.get('smtp_start_tls', True)
            )
            
            logger.info(f"Email sent successfully via SMTP to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"SMTP email error: {str(e)}")
            return False
    
    async def send_via_gmail_api(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        credentials: Dict[str, Any]
    ) -> bool:
        """
        Send email via Gmail API using OAuth2 credentials
        
        Credentials should contain:
        - access_token: OAuth access token
        - refresh_token: OAuth refresh token
        - token_uri: Token refresh URI
        - client_id: Google client ID
        - client_secret: Google client secret
        - expires_at: Token expiration datetime
        """
        try:
            # Create credentials object
            creds = Credentials(
                token=credentials['access_token'],
                refresh_token=credentials.get('refresh_token'),
                token_uri=credentials.get('token_uri', 'https://oauth2.googleapis.com/token'),
                client_id=credentials['client_id'],
                client_secret=credentials['client_secret']
            )
            
            # Refresh if expired
            expires_at = credentials.get('expires_at')
            if expires_at:
                if isinstance(expires_at, str):
                    expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
                if expires_at.tzinfo is None:
                    expires_at = expires_at.replace(tzinfo=timezone.utc)
                
                if datetime.now(timezone.utc) >= expires_at:
                    creds.refresh(GoogleRequest())
            
            # Build Gmail service
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                service = build('gmail', 'v1', credentials=creds)
            
            # Create message
            message = MIMEMultipart("alternative")
            message["Subject"] = subject
            message["From"] = credentials.get('email', 'me')
            message["To"] = to_email
            
            part = MIMEText(html_content, "html")
            message.attach(part)
            
            # Encode and send
            raw_message = base64.urlsafe_b64encode(message.as_bytes()).decode('utf-8')
            
            service.users().messages().send(
                userId='me',
                body={'raw': raw_message}
            ).execute()
            
            logger.info(f"Email sent successfully via Gmail API to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Gmail API email error: {str(e)}")
            return False
    
    def create_gmail_oauth_flow(self, client_id: str, client_secret: str, redirect_uri: str) -> Flow:
        """Create OAuth flow for Gmail API authorization"""
        return Flow.from_client_config(
            {
                "web": {
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token"
                }
            },
            scopes=GMAIL_SCOPES,
            redirect_uri=redirect_uri
        )
    
    def get_gmail_auth_url(self, client_id: str, client_secret: str, redirect_uri: str, state: str) -> str:
        """Get Gmail OAuth authorization URL"""
        flow = self.create_gmail_oauth_flow(client_id, client_secret, redirect_uri)
        auth_url, _ = flow.authorization_url(
            access_type='offline',
            prompt='consent',
            state=state
        )
        return auth_url
    
    async def exchange_gmail_code(
        self, 
        code: str, 
        client_id: str, 
        client_secret: str, 
        redirect_uri: str
    ) -> Dict[str, Any]:
        """Exchange OAuth code for tokens"""
        try:
            flow = self.create_gmail_oauth_flow(client_id, client_secret, redirect_uri)
            
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                flow.fetch_token(code=code)
            
            creds = flow.credentials
            
            # Get user email
            service = build('gmail', 'v1', credentials=creds)
            profile = service.users().getProfile(userId='me').execute()
            
            return {
                "access_token": creds.token,
                "refresh_token": creds.refresh_token,
                "token_uri": creds.token_uri,
                "client_id": creds.client_id,
                "client_secret": creds.client_secret,
                "expires_at": creds.expiry.isoformat() if creds.expiry else None,
                "email": profile.get('emailAddress'),
                "connected": True
            }
            
        except Exception as e:
            logger.error(f"Gmail OAuth exchange error: {str(e)}")
            raise


# Email Templates
def create_ticket_notification_email(
    ticket_number: str,
    title: str,
    description: str,
    priority: str,
    user_name: str,
    user_email: str,
    company_name: str,
    admin_dashboard_url: str
) -> tuple:
    """
    Create HTML and plain text email content for new ticket notification
    Returns (html_content, plain_content)
    """
    
    priority_colors = {
        'low': '#64748b',
        'medium': '#3b82f6',
        'high': '#f97316',
        'urgent': '#ef4444'
    }
    
    priority_color = priority_colors.get(priority, '#3b82f6')
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <tr>
                <td>
                    <!-- Header -->
                    <table width="100%" style="background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); border-radius: 12px 12px 0 0; padding: 30px;">
                        <tr>
                            <td align="center">
                                <h1 style="color: white; margin: 0; font-size: 24px;">🎫 New Support Ticket</h1>
                                <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">{company_name} IT Support</p>
                            </td>
                        </tr>
                    </table>
                    
                    <!-- Content -->
                    <table width="100%" style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                        <tr>
                            <td>
                                <!-- Ticket Number Badge -->
                                <div style="margin-bottom: 20px;">
                                    <span style="background: #f1f5f9; color: #6366f1; padding: 8px 16px; border-radius: 20px; font-family: monospace; font-weight: bold;">
                                        {ticket_number}
                                    </span>
                                    <span style="background: {priority_color}; color: white; padding: 8px 16px; border-radius: 20px; font-size: 12px; text-transform: uppercase; margin-left: 8px;">
                                        {priority} Priority
                                    </span>
                                </div>
                                
                                <!-- Title -->
                                <h2 style="color: #1e293b; margin: 0 0 15px 0; font-size: 20px;">{title}</h2>
                                
                                <!-- Description -->
                                <div style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 15px; margin-bottom: 20px; border-radius: 0 8px 8px 0;">
                                    <p style="color: #475569; margin: 0; line-height: 1.6; white-space: pre-wrap;">{description}</p>
                                </div>
                                
                                <!-- User Info -->
                                <table width="100%" style="background: #f8fafc; border-radius: 8px; padding: 15px; margin-bottom: 20px;">
                                    <tr>
                                        <td>
                                            <p style="color: #64748b; margin: 0 0 5px 0; font-size: 12px; text-transform: uppercase;">Submitted By</p>
                                            <p style="color: #1e293b; margin: 0; font-weight: 500;">{user_name}</p>
                                            <p style="color: #64748b; margin: 5px 0 0 0; font-size: 14px;">{user_email}</p>
                                        </td>
                                    </tr>
                                </table>
                                
                                <!-- CTA Button -->
                                <table width="100%" cellpadding="0" cellspacing="0">
                                    <tr>
                                        <td align="center" style="padding: 20px 0;">
                                            <a href="{admin_dashboard_url}/admin/tickets" 
                                               style="background: #6366f1; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 500; display: inline-block;">
                                                View in Dashboard →
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                    
                    <!-- Footer -->
                    <table width="100%" style="background: #f1f5f9; border-radius: 0 0 12px 12px; padding: 20px; border: 1px solid #e2e8f0; border-top: none;">
                        <tr>
                            <td align="center">
                                <p style="color: #64748b; margin: 0; font-size: 12px;">
                                    This email was sent by ITGenie on behalf of {company_name}
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """
    
    plain_content = f"""
New Support Ticket - {company_name}

Ticket: {ticket_number}
Priority: {priority.upper()}

Title: {title}

Description:
{description}

Submitted By: {user_name} ({user_email})

View this ticket in your dashboard: {admin_dashboard_url}/admin/tickets
    """
    
    return html_content, plain_content


def create_ticket_update_email(
    ticket_number: str,
    title: str,
    update_type: str,
    update_details: str,
    new_status: str,
    company_name: str,
    client_view_url: str
) -> tuple:
    """
    Create email for ticket status update (sent to client)
    Returns (html_content, plain_content)
    """
    
    status_colors = {
        'open': '#f59e0b',
        'in_progress': '#3b82f6',
        'pending': '#a855f7',
        'resolved': '#22c55e',
        'closed': '#64748b'
    }
    
    status_labels = {
        'open': 'Open',
        'in_progress': 'In Progress',
        'pending': 'Pending Your Response',
        'resolved': 'Resolved',
        'closed': 'Closed'
    }
    
    status_color = status_colors.get(new_status, '#3b82f6')
    status_label = status_labels.get(new_status, new_status)
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <tr>
                <td>
                    <!-- Header -->
                    <table width="100%" style="background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); border-radius: 12px 12px 0 0; padding: 30px;">
                        <tr>
                            <td align="center">
                                <h1 style="color: white; margin: 0; font-size: 24px;">📋 Ticket Update</h1>
                                <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">{company_name} IT Support</p>
                            </td>
                        </tr>
                    </table>
                    
                    <!-- Content -->
                    <table width="100%" style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                        <tr>
                            <td>
                                <!-- Ticket Info -->
                                <div style="margin-bottom: 20px;">
                                    <span style="background: #f1f5f9; color: #6366f1; padding: 8px 16px; border-radius: 20px; font-family: monospace; font-weight: bold;">
                                        {ticket_number}
                                    </span>
                                    <span style="background: {status_color}; color: white; padding: 8px 16px; border-radius: 20px; font-size: 12px; margin-left: 8px;">
                                        {status_label}
                                    </span>
                                </div>
                                
                                <h2 style="color: #1e293b; margin: 0 0 15px 0; font-size: 18px;">{title}</h2>
                                
                                <!-- Update Details -->
                                <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 15px; margin-bottom: 20px; border-radius: 0 8px 8px 0;">
                                    <p style="color: #166534; margin: 0 0 5px 0; font-weight: 500;">{update_type}</p>
                                    <p style="color: #475569; margin: 0; line-height: 1.6;">{update_details}</p>
                                </div>
                                
                                <!-- CTA -->
                                <table width="100%" cellpadding="0" cellspacing="0">
                                    <tr>
                                        <td align="center" style="padding: 20px 0;">
                                            <a href="{client_view_url}" 
                                               style="background: #6366f1; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 500; display: inline-block;">
                                                View Your Ticket →
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                    
                    <!-- Footer -->
                    <table width="100%" style="background: #f1f5f9; border-radius: 0 0 12px 12px; padding: 20px; border: 1px solid #e2e8f0; border-top: none;">
                        <tr>
                            <td align="center">
                                <p style="color: #64748b; margin: 0; font-size: 12px;">
                                    This email was sent by ITGenie on behalf of {company_name}
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """
    
    plain_content = f"""
Ticket Update - {company_name}

Ticket: {ticket_number}
Status: {status_label}

{title}

{update_type}
{update_details}

View your ticket: {client_view_url}
    """
    
    return html_content, plain_content


# Singleton instance
email_service = EmailService()
