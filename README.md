# RealtorPro Website with Firebase AI Chat

This website includes a floating AI Assistant button connected to Firestore.
It uses the same architecture as the Android app:

Website → Firestore jobs → Ubuntu worker → Ollama → Firestore → Website

## Files

- `index.html` — single-page real estate website and chat popup markup
- `styles.css` — website and chat widget styling
- `firebase-chat.js` — Firebase Web SDK logic for chat/jobs

## Setup

1. Open Firebase Console.
2. Go to Project Settings → General.
3. Add a Web App if you do not already have one.
4. Copy the Firebase config object.
5. Open `firebase-chat.js`.
6. Replace the placeholder `firebaseConfig` values.

The website writes jobs with these fields:

- `userId`
- `chatId`
- `userMessageId`
- `assistantMessageId`
- `prompt`
- `answer`
- `status: pending`
- `source: website`

Your Ubuntu worker should already work if it reads pending jobs and updates:

- `jobs/{jobId}`
- `chats/{chatId}/messages/{assistantMessageId}`

## Local test

Because this uses ES modules, open it through a local server instead of double-clicking the file.

From this folder:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```
