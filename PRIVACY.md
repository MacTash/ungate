# Privacy

Open Knowledge processes the current page locally to recognize social access prompts and modify their presentation. Page text, form values, URLs, and browsing history are not sent to a server. The extension does not include telemetry or make network requests.

It stores only an on/off preference for a hostname when you change that site's switch. Preferences are stored in `chrome.storage.local`, not browser sync. Detection counts exist in the current page and the browser action badge. Removing the extension removes its extension storage.

The extension requests no X credentials, cookies, clipboard, downloads, or account permissions. It never follows, likes, shares, posts, or submits a form. Broad website access allows automatic detection across sites; you can restrict site access in the browser's extension settings, which also restricts where automatic operation works.

Websites continue to make their own requests and apply their own privacy policies. Revealing existing page content does not prevent the website from observing its own DOM or loading resources normally.
