#!/usr/bin/env node
/* Records one audio file per spoken line with Google Cloud Text-to-Speech.
 * Only new or changed lines are sent to Google.
 *
 *   node tools/make-voice.js            # record what's missing, remove files no line uses
 *   node tools/make-voice.js --force    # record every line again
 *
 * The API key comes from GOOGLE_TTS_KEY or ~/.config/dutch-practice/google-tts-key.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { allLines } = require('../shared/days.js');

const VOICE = { languageCode: 'en-US', name: 'en-US-Chirp3-HD-Despina' };

// How the voice should SAY tricky words (spelling only changes the audio, not the screen).
// Tweak these and re-run with --force if anything sounds off.
const PRONOUNCE = {
  Neko: 'Neeko',
  Sinterklaas: 'Sinter-klaass',
  Ozosnel: 'Oh-zo-snell',
  Pepernoten: 'Payper-noaten',
  dobok: 'doe-bok',
  'Hi-yah': 'Hee-yah',
  Hana: 'Hah-nah',
  Dul: 'Dool',
  Daseot: 'Dah-sut',
  Yeoseot: 'Yuh-sut',
  Ilgop: 'Eel-gop',
  Rumi: 'Roo-mee',
  'K-pop': 'K pop',
};
// Chirp 3 HD voices have a per-minute request quota, so requests go out at a steady pace.
const PACE_MS = 450;

const force = process.argv.includes('--force');
const keyFile = path.join(os.homedir(), '.config', 'dutch-practice', 'google-tts-key');
const key = (process.env.GOOGLE_TTS_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8') : '')).trim();
if (!key) {
  console.error(`No API key. Set GOOGLE_TTS_KEY or save it to ${keyFile}.`);
  process.exit(1);
}

const outDir = path.join(__dirname, '..', 'audio');
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

const fileFor = (text) => {
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const hash = crypto.createHash('md5').update(VOICE.name + '|' + text).digest('hex').slice(0, 6);
  return `${slug}-${hash}.mp3`;
};
const spoken = (text) => {
  let t = text.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  for (const [w, say] of Object.entries(PRONOUNCE)) t = t.replace(new RegExp(`\\b${w.replace('-', '\\-')}\\b`, 'gi'), say);
  return t.replace(/GOLDEN/g, 'golden').replace(/FREEZE/g, 'freeze');
};

async function record(text, dest) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: { 'X-Goog-Api-Key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: { text: spoken(text) }, voice: VOICE, audioConfig: { audioEncoding: 'MP3' } }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.audioContent) { fs.writeFileSync(dest, Buffer.from(body.audioContent, 'base64')); return null; }
    if (res.ok) return 'no audio in the reply';
    if (res.status !== 429 && res.status < 500) return (body.error && body.error.message) || String(res.status);
    await sleep(Math.min(60000, 5000 * attempt));
  }
  return 'still rate-limited after retries';
}

(async () => {
  console.log('Voice:', VOICE.name);
  const lines = allLines();
  const manifest = {}, failed = [];
  let made = 0;
  for (const line of lines) {
    const file = fileFor(line), dest = path.join(outDir, file);
    if (!fs.existsSync(dest) || force) {
      const started = Date.now();
      const err = await record(line, dest);
      if (err) { failed.push(`"${line}": ${err}`); continue; }
      made++;
      process.stdout.write(made % 50 === 0 ? `${made}\n` : '.');
      await sleep(Math.max(0, PACE_MS - (Date.now() - started)));
    }
    manifest[line] = file;
  }

  // Remove files from older runs only when every line has its file, so a failed run never loses audio.
  let removed = 0;
  if (!failed.length) {
    const keep = new Set(Object.values(manifest));
    for (const f of fs.readdirSync(outDir)) if (/\.(m4a|mp3)$/.test(f) && !keep.has(f)) { fs.unlinkSync(path.join(outDir, f)); removed++; }
  }

  fs.writeFileSync(path.join(outDir, 'manifest.js'),
    `/* made by tools/make-voice.js — voice: ${VOICE.name} */\nwindow.ADVENT_AUDIO = ${JSON.stringify(manifest, null, 1)};\n`);
  if (failed.length) console.error(`\n${failed.length} lines failed; run the script again to retry them:\n  ${failed.slice(0, 10).join('\n  ')}`);
  console.log(`\nDone: ${made} new, ${Object.keys(manifest).length} of ${lines.length} lines have audio${removed ? `, ${removed} old files removed` : ''}.`);
})();
