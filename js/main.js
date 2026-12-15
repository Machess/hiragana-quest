// Hiragana Quest: starts the app. The screens live in js/screens/, the frame (stage, screen, player) in js/app.js.
import { setLook, watchYoon } from './ui.js';
import * as W from './wardrobe.js';
import * as A from './audio.js';
import * as S from './store.js';
import * as U from './update.js';
import { app, setProfile } from './app.js';
import { showProfiles, showHome } from './screens/home.js';


// ================= Boot =================
async function boot() {
  watchYoon(document.getElementById('stage') || app);
  await U.initUpdates();
  await U.startupCheck(); // a new version restarts the page here
  const last = S.getState().lastProfileId && S.getProfile(S.getState().lastProfileId);
  if (last) { setProfile(last); A.setEchoProfile(last); setLook(W.lookOf(last)); showHome(); } else showProfiles();
  U.welcomeNewVersion();
}
boot();
