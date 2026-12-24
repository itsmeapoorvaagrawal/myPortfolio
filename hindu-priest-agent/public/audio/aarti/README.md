Put your own recordings here, one file per aarti or bhajan, named by its id (see `public/aartis.js`):

    om-jai-jagdish-hare.mp3        (.m4a, .ogg, .wav and .aac also work)
    om-jai-shiv-omkara.mp3
    ...

Without a file the page still shows the lyrics so people can sing along themselves.

Optional verse highlighting: open `http://localhost:3000/aarti.html?sync=<id>` on the computer running the server, play the
recording and press Space (or the button) at the start of each verse, then "Save timings". This writes `<id>.times.json` next to the audio.
