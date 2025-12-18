# Cookie Cloner - Chrome Extension

A Chrome extension to export cookies from the current domain and all its subdomains. Useful for development, testing, and debugging.

## Features

- Export cookies from current domain + all subdomains (e.g., `*.google.com`)
- Multiple export formats:
  - **JSON** - Full cookie data with all attributes
  - **Netscape** - Compatible with curl, wget, and other tools
  - **Header String** - Ready to use in HTTP requests
- Copy to clipboard or save to file
- Remember save location preference
- Preview cookies before export

## Installation

### From Source (Developer Mode)

1. Clone this repository:
   ```bash
   git clone git@github.com:NannamAksorn/cookies-saver-chrome-extensions.git
   ```

2. Open Chrome and navigate to:
   ```
   chrome://extensions/
   ```

3. Enable **Developer mode** (toggle in top right corner)

4. Click **Load unpacked**

5. Select the cloned `cookies-saver-chrome-extensions` folder

6. The extension icon should appear in your toolbar

## Usage

1. Navigate to any website
2. Click the Cookie Cloner extension icon
3. View the domain and cookie count
4. Select export format (JSON / Netscape / Header)
5. Click **Copy to Clipboard** or **Save to File**

### Export Formats

| Format | Use Case |
|--------|----------|
| JSON | Full cookie data, programmatic access |
| Netscape | curl (`curl -b cookies.txt`), wget, browser import |
| Header | Direct use in HTTP headers (`Cookie: ...`) |

### Save Options

- **Ask where to save each time** - When checked, shows file picker dialog
- **Last saved to** - Shows the path of last saved file

## Permissions

This extension requires:
- `cookies` - Read cookies from websites
- `activeTab` - Get current tab URL
- `downloads` - Save cookies to file
- `storage` - Remember preferences
- `<all_urls>` - Access cookies from any domain

## Development

```bash
# Clone the repo
git clone git@github.com:NannamAksorn/cookies-saver-chrome-extensions.git
cd cookies-saver-chrome-extensions

# Make changes to the source files
# Then reload the extension in chrome://extensions/
```

## License

MIT
