let cookies = [];
let currentDomain = '';
let settings = {
  askLocation: true,
  lastPath: '',
  lastFilename: ''
};

document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadSettings();
  await loadCookies();
  setupEventListeners();
  updatePreview();
}

async function loadSettings() {
  try {
    const stored = await chrome.storage.local.get(['askLocation', 'lastPath', 'lastFilename']);
    if (stored.askLocation !== undefined) {
      settings.askLocation = stored.askLocation;
    }
    if (stored.lastPath) {
      settings.lastPath = stored.lastPath;
    }
    if (stored.lastFilename) {
      settings.lastFilename = stored.lastFilename;
    }

    document.getElementById('askLocation').checked = settings.askLocation;
    updateLastPathDisplay();
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

async function saveSettings() {
  try {
    await chrome.storage.local.set({
      askLocation: settings.askLocation,
      lastPath: settings.lastPath,
      lastFilename: settings.lastFilename
    });
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

function updateLastPathDisplay() {
  const lastPathEl = document.getElementById('lastPath');
  if (settings.lastPath) {
    lastPathEl.textContent = settings.lastPath;
    lastPathEl.title = settings.lastPath;
  } else {
    lastPathEl.textContent = 'Not saved yet';
    lastPathEl.title = '';
  }
}

async function loadCookies() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      showStatus('No active tab found', 'error');
      return;
    }

    const url = new URL(tab.url);
    currentDomain = url.hostname;
    const baseDomain = getBaseDomain(currentDomain);

    document.getElementById('currentDomain').textContent = `*.${baseDomain}`;

    const allCookies = await chrome.cookies.getAll({});

    cookies = allCookies.filter(cookie => {
      const cookieDomain = cookie.domain.startsWith('.')
        ? cookie.domain.slice(1)
        : cookie.domain;
      return cookieDomain === baseDomain || cookieDomain.endsWith('.' + baseDomain);
    });

    cookies.sort((a, b) => a.domain.localeCompare(b.domain));

    document.getElementById('cookieCount').textContent = cookies.length;

    const defaultFilename = `${baseDomain.replace(/\./g, '_')}_cookies`;
    document.getElementById('filename').value = settings.lastFilename || defaultFilename;
  } catch (error) {
    showStatus(`Error loading cookies: ${error.message}`, 'error');
  }
}

function getBaseDomain(hostname) {
  const parts = hostname.split('.');
  const multiPartTLDs = ['co.uk', 'com.au', 'co.nz', 'co.jp', 'com.br', 'co.in', 'org.uk', 'net.au'];

  for (const tld of multiPartTLDs) {
    if (hostname.endsWith('.' + tld)) {
      const withoutTld = hostname.slice(0, -(tld.length + 1));
      const remaining = withoutTld.split('.');
      return remaining[remaining.length - 1] + '.' + tld;
    }
  }

  if (parts.length > 2) {
    return parts.slice(-2).join('.');
  }
  return hostname;
}

function setupEventListeners() {
  document.getElementById('copyBtn').addEventListener('click', copyToClipboard);
  document.getElementById('saveBtn').addEventListener('click', saveToFile);
  document.getElementById('togglePreview').addEventListener('click', togglePreview);

  document.querySelectorAll('input[name="format"]').forEach(radio => {
    radio.addEventListener('change', updatePreview);
  });

  document.getElementById('askLocation').addEventListener('change', (e) => {
    settings.askLocation = e.target.checked;
    saveSettings();
  });

  document.getElementById('filename').addEventListener('change', (e) => {
    settings.lastFilename = e.target.value;
    saveSettings();
  });
}

function getSelectedFormat() {
  return document.querySelector('input[name="format"]:checked').value;
}

function formatCookies(format) {
  switch (format) {
    case 'json':
      return JSON.stringify(cookies, null, 2);

    case 'netscape':
      const header = '# Netscape HTTP Cookie File\n# https://curl.se/docs/http-cookies.html\n\n';
      const lines = cookies.map(cookie => {
        const domain = cookie.domain.startsWith('.') ? cookie.domain : '.' + cookie.domain;
        const flag = cookie.domain.startsWith('.') ? 'TRUE' : 'FALSE';
        const path = cookie.path || '/';
        const secure = cookie.secure ? 'TRUE' : 'FALSE';
        const expiry = cookie.expirationDate ? Math.floor(cookie.expirationDate) : '0';
        return `${domain}\t${flag}\t${path}\t${secure}\t${expiry}\t${cookie.name}\t${cookie.value}`;
      });
      return header + lines.join('\n');

    case 'header':
      return cookies.map(c => `${c.name}=${c.value}`).join('; ');

    default:
      return JSON.stringify(cookies, null, 2);
  }
}

function updatePreview() {
  const format = getSelectedFormat();
  const formatted = formatCookies(format);
  document.getElementById('preview').value = formatted;
}

function togglePreview() {
  const preview = document.getElementById('preview');
  const btn = document.getElementById('togglePreview');

  if (preview.classList.contains('hidden')) {
    preview.classList.remove('hidden');
    btn.textContent = 'Hide';
  } else {
    preview.classList.add('hidden');
    btn.textContent = 'Show';
  }
}

async function copyToClipboard() {
  if (cookies.length === 0) {
    showStatus('No cookies to copy', 'error');
    return;
  }

  try {
    const format = getSelectedFormat();
    const formatted = formatCookies(format);
    await navigator.clipboard.writeText(formatted);
    showStatus(`Copied ${cookies.length} cookies to clipboard!`, 'success');
  } catch (error) {
    showStatus(`Failed to copy: ${error.message}`, 'error');
  }
}

async function saveToFile() {
  if (cookies.length === 0) {
    showStatus('No cookies to save', 'error');
    return;
  }

  try {
    const format = getSelectedFormat();
    const formatted = formatCookies(format);
    const filename = document.getElementById('filename').value || 'cookies';

    let extension = '.json';
    let mimeType = 'application/json';

    if (format === 'netscape' || format === 'header') {
      extension = '.txt';
      mimeType = 'text/plain';
    }

    const blob = new Blob([formatted], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const fullFilename = filename + extension;

    const downloadId = await chrome.downloads.download({
      url: url,
      filename: fullFilename,
      saveAs: settings.askLocation,
      conflictAction: 'overwrite'
    });

    chrome.downloads.onChanged.addListener(function onChanged(delta) {
      if (delta.id === downloadId && delta.state) {
        if (delta.state.current === 'complete') {
          chrome.downloads.search({ id: downloadId }, async (results) => {
            if (results && results[0]) {
              settings.lastPath = results[0].filename;
              settings.lastFilename = filename;
              await saveSettings();
              updateLastPathDisplay();
              showStatus(`Saved to: ${results[0].filename}`, 'success');
            }
          });
          chrome.downloads.onChanged.removeListener(onChanged);
        } else if (delta.state.current === 'interrupted') {
          showStatus('Download cancelled or failed', 'error');
          chrome.downloads.onChanged.removeListener(onChanged);
        }
      }
    });

    showStatus(`Saving ${cookies.length} cookies...`, 'success');
  } catch (error) {
    showStatus(`Failed to save: ${error.message}`, 'error');
  }
}

function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
  status.classList.remove('hidden');

  setTimeout(() => {
    status.classList.add('hidden');
  }, 3000);
}
