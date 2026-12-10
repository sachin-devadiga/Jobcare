"""DiOTP SMS OTP client.

DiOTP generates, delivers, expires and verifies the code. Our backend only
keeps the ``request_id`` returned by /otp/send and hands it back with the code
the user typed to /otp/verify. The secret API key stays server-side.
"""

import logging
import re
import uuid

import requests
from django.conf import settings

logger = logging.getLogger('jobcare')


class DiOTPError(Exception):
    """Base class for all DiOTP failures."""


class DiOTPNotConfiguredError(DiOTPError):
    pass


class DiOTPUnavailableError(DiOTPError):
    pass


class DiOTPInvalidCodeError(DiOTPError):
    pass


class DiOTPExpiredError(DiOTPError):
    pass


class DiOTPTrialRestrictedError(DiOTPError):
    pass


class DiOTPRateLimitedError(DiOTPError):
    pass


def _base_url():
    return (settings.DIOTP_BASE_URL or 'https://api-diotp.diorbit.com/v1').rstrip('/')


def _headers(include_idempotency=False):
    api_key = settings.DIOTP_API_KEY
    if not api_key:
        raise DiOTPNotConfiguredError('DIOTP_API_KEY is not configured')
    headers = {
        'Authorization': f'Bearer {api_key}',
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    }
    if include_idempotency:
        headers['Idempotency-Key'] = str(uuid.uuid4())
    return headers


def _error_message(response):
    try:
        payload = response.json()
        error = payload.get('error', {})
        return error.get('message') or error.get('code') or ''
    except ValueError:
        return ''


def normalise_indian_phone(phone):
    """Return the 10-digit number DiOTP expects (country code passed separately)."""
    digits = re.sub(r'\D', '', phone or '')
    if len(digits) == 12 and digits.startswith('91'):
        digits = digits[2:]
    if len(digits) != 10:
        raise DiOTPError('A 10-digit Indian mobile number is required')
    return digits


def send_otp(phone, purpose=None):
    """Ask DiOTP to SMS a code. Returns the request_id to keep for verification."""
    to = normalise_indian_phone(phone)
    payload = {
        'to': to,
        'country_code': 91,
        'channel': settings.DIOTP_CHANNEL or 'sms',
        'purpose': purpose or settings.DIOTP_PURPOSE or 'login',
    }
    try:
        response = requests.post(
            f'{_base_url()}/otp/send',
            headers=_headers(include_idempotency=True),
            json=payload,
            timeout=settings.DIOTP_TIMEOUT,
        )
    except requests.exceptions.RequestException as exc:
        logger.error('DiOTP send request failed: %s', exc)
        raise DiOTPUnavailableError('OTP service is temporarily unavailable') from exc

    if response.status_code == 200:
        data = response.json()
        request_id = data.get('request_id')
        if not request_id:
            raise DiOTPUnavailableError('OTP service returned an invalid response')
        logger.info('DiOTP OTP sent to %s request_id=%s', to, request_id)
        return request_id

    message = _error_message(response)
    logger.error('DiOTP send error %s for %s: %s', response.status_code, to, message)
    if response.status_code == 401:
        raise DiOTPError('OTP service authentication failed')
    if response.status_code == 402:
        raise DiOTPError('OTP service balance is exhausted')
    if response.status_code == 403:
        raise DiOTPTrialRestrictedError(
            'OTP service is in test mode and can only send to the verified number'
        )
    if response.status_code == 429:
        raise DiOTPRateLimitedError(message or 'Too many OTP requests. Try again later.')
    if response.status_code >= 500:
        raise DiOTPUnavailableError('OTP service is temporarily unavailable')
    raise DiOTPError(message or 'Failed to send OTP')


def verify_otp(request_id, code):
    """Check a code with DiOTP. Returns True only on a verified response."""
    try:
        response = requests.post(
            f'{_base_url()}/otp/verify',
            headers=_headers(),
            json={'request_id': request_id, 'code': str(code)},
            timeout=settings.DIOTP_TIMEOUT,
        )
    except requests.exceptions.RequestException as exc:
        logger.error('DiOTP verify request failed: %s', exc)
        raise DiOTPUnavailableError('OTP service is temporarily unavailable') from exc

    if response.status_code == 200 and response.json().get('verified') is True:
        logger.info('DiOTP OTP verified for request_id=%s', request_id)
        return True

    message = _error_message(response)
    if response.status_code == 400:
        raise DiOTPInvalidCodeError('Invalid OTP')
    if response.status_code == 404:
        raise DiOTPExpiredError('OTP request not found. Please request a new code.')
    if response.status_code == 409:
        raise DiOTPExpiredError(message or 'This code can no longer be verified.')
    if response.status_code == 410:
        raise DiOTPExpiredError('OTP expired. Please request a new code.')
    if response.status_code == 429:
        raise DiOTPRateLimitedError(message or 'Too many attempts. Request a new code.')
    if response.status_code >= 500 or response.status_code == 401:
        raise DiOTPUnavailableError('OTP service is temporarily unavailable')
    raise DiOTPError(message or 'Failed to verify OTP')
