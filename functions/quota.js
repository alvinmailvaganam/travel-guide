'use strict';

const limits = Object.freeze({ map: 9500, search: 4750, descriptions: 950, ai: 1000 });

function monthlyKey(now) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit'
  }).formatToParts(now);
  return parts.find(part => part.type === 'year').value + '-' +
    parts.find(part => part.type === 'month').value;
}

function nextUsage(usage, action) {
  if (!Object.hasOwn(limits, action)) throw new Error('Unknown map action');
  const count = usage?.[action] ?? 0;
  if (!Number.isSafeInteger(count) || count < 0 || count >= limits[action]) return null;
  return count + 1;
}

function isAdministrator(token, configuredEmail) {
  return typeof configuredEmail === 'string' && !!configuredEmail && token?.email_verified === true &&
    token.firebase?.sign_in_provider === 'google.com' && token.email === configuredEmail;
}

module.exports = { limits, monthlyKey, nextUsage, isAdministrator };
