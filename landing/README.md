Ibero landing (beta)

This is a minimal landing page that displays the full-screen video located in `PUBLIC/LANDING`.

Files added:
- `index.html` — main page
- `styles.css` — styles
- `app.js` — small UI for play/mute

How to run locally

1. From the workspace root start a simple static server. Example using Python 3:

```bash
# from /home/Rjmenaya/IBERO
python3 -m http.server 8000
```

2. Open http://localhost:8000/landing/index.html

Notes
- The HTML references the landing video at `/PUBLIC/LANDING/GRA%C3%87A-IBERO-LANDING.MP4` (percent-encoded filename). If the file name differs, adjust the `<source>` URL in `index.html`.
- This is a beta — recommended next steps: normalize asset filenames, create optimized web versions (mp4/webm, webp images), and add accessibility attributes.
