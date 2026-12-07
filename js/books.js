// Picture books (えほん): one little book per city on Mochi's Journey. Every page uses only
// hiragana learned before arriving in that city (checked by tools/check_books.mjs), so a child can
// really read it. The picture stays hidden until the child has tried; then Mochi reads it aloud.
// Audio: audio/books/<book>-<page>.mp3 (tools/gen_book_audio.py).
export const BOOKS = {
  // ---- Trip 1 (the book is read on arrival day, with the rows learned so far) ----
  fuji: { title: 'ふじさん', pages: [
    { t: 'うえ', pic: '⬆️🗻', en: 'up' },
    { t: 'あおい', pic: '🔵💙', en: 'blue' },
    { t: 'いえ', pic: '🏠', en: 'house' },
    { t: 'あい', pic: '❤️', en: 'love' },
  ] },
  shirakawa: { title: 'しらかわごう', pages: [
    { t: 'き', pic: '🌲🌲', en: 'trees' },
    { t: 'おおきい いえ', pic: '🏡', en: 'a big house' },
    { t: 'あかい かお', pic: '😳', en: 'a red face (it’s cold!)' },
    { t: 'あき', pic: '🍂', en: 'autumn' },
  ] },
  kyoto: { title: 'きょうと', pages: [
    { t: 'あさ', pic: '🌅', en: 'morning' },
    { t: 'かさ', pic: '⛱️', en: 'umbrella' },
    { t: 'おいしい おかし', pic: '🍡😋', en: 'yummy sweets' },
    { t: 'おおきい すいか', pic: '🍉', en: 'a big watermelon' },
  ] },
  nara: { title: 'なら', pages: [
    { t: 'しか', pic: '🦌', en: 'a deer' },
    { t: 'ちいさい しか', pic: '🦌🌱', en: 'a little deer' },
    { t: 'おおきい たいこ', pic: '🥁', en: 'a big drum' },
    { t: 'つき', pic: '🌙', en: 'the moon' },
  ] },
  himeji: { title: 'ひめじ', pages: [
    { t: 'いぬ と ねこ', pic: '🐕🐈', en: 'a dog and a cat' },
    { t: 'ちいさな たぬき', pic: '🦝', en: 'a little raccoon dog' },
    { t: 'おおきな きのこ', pic: '🍄', en: 'a big mushroom' },
    { t: 'きつね', pic: '🦊', en: 'a fox' },
  ] },
  miyajima: { title: 'みやじま', pages: [
    { t: 'ふね', pic: '⛵', en: 'a boat' },
    { t: 'あかい はし', pic: '🌉', en: 'a red bridge' },
    { t: 'しか と ふね', pic: '🦌⛵', en: 'a deer and a boat' },
    { t: 'ちいさな ほし', pic: '⭐', en: 'a little star' },
  ] },
  nagasaki: { title: 'ながさき', pages: [
    { t: 'うみ', pic: '🌊', en: 'the sea' },
    { t: 'みなと の ふね', pic: '⚓🚢', en: 'a ship in the harbour' },
    { t: 'あまい おかし', pic: '🍰', en: 'sweet cake' },
    { t: 'うみ の さかな', pic: '🐟🌊', en: 'a fish in the sea' },
  ] },
  okinawa: { title: 'おきなわ', pages: [
    { t: 'やし の き', pic: '🌴', en: 'a palm tree' },
    { t: 'あおい うみ', pic: '🌊💙', en: 'the blue sea' },
    { t: 'うみ の かめ', pic: '🐢', en: 'a sea turtle' },
    { t: 'あつい なつ', pic: '☀️😎', en: 'a hot summer' },
  ] },
  hokkaido: { title: 'ほっかいどう', pages: [
    { t: 'むらさき の はな', pic: '🪻', en: 'purple flowers' },
    { t: 'あかい きつね', pic: '🦊', en: 'a red fox' },
    { t: 'しろい ゆき', pic: '❄️', en: 'white snow' },
    { t: 'さむい ふゆ', pic: '⛄', en: 'a cold winter' },
  ] },
  tokyo: { title: 'とうきょう', pages: [
    { t: 'おかえり', pic: '🏠👋', en: 'welcome home' },
    { t: 'わたし の いえ', pic: '🏡', en: 'my house' },
    { t: 'ほん を よむ', pic: '📖', en: 'reading a book' },
    { t: 'おやすみ', pic: '🌙😴', en: 'good night' },
  ] },
  // ---- Trip 2, by bullet train ----
  nagoya: { title: 'なごや', pages: [
    { t: 'おしろ', pic: '🏯', en: 'a castle' },
    { t: 'きんいろ の さかな', pic: '🐟✨', en: 'a golden fish' },
    { t: 'まつ の き', pic: '🌲', en: 'a pine tree' },
    { t: 'しろい とり', pic: '🕊️', en: 'a white bird' },
  ] },
  osaka: { title: 'おおさか', pages: [
    { t: 'たこやき', pic: '🐙🍡', en: 'takoyaki (octopus balls)' },
    { t: 'おおきな たこ', pic: '🐙', en: 'a big octopus' },
    { t: 'かぞく', pic: '👨‍👩‍👧', en: 'family' },
    { t: 'おいしい ごはん', pic: '🍚😋', en: 'a yummy meal' },
  ] },
  kobe: { title: 'こうべ', pages: [
    { t: 'かもめ', pic: '🕊️', en: 'a seagull' },
    { t: 'そら を とぶ かもめ', pic: '🕊️☁️', en: 'seagulls flying in the sky' },
    { t: 'おおきな ふね', pic: '🚢', en: 'a big ship' },
    { t: 'ぼうし を かぶる', pic: '🧢', en: 'putting on a hat' },
  ] },
  okayama: { title: 'おかやま', pages: [
    { t: 'ももたろう', pic: '👦🍑', en: 'Momotaro, the Peach Boy' },
    { t: 'おおきな もも', pic: '🍑', en: 'a big peach' },
    { t: 'いぬ と さる と きじ', pic: '🐕🐒🐦', en: 'a dog, a monkey and a pheasant' },
    { t: 'がんばって！', pic: '💪', en: 'you can do it!' },
  ] },
  hiroshima: { title: 'ひろしま', pages: [
    { t: 'でんしゃ', pic: '🚃', en: 'a streetcar' },
    { t: 'じてんしゃ', pic: '🚲', en: 'a bicycle' },
    { t: 'おこのみやき', pic: '🥞', en: 'okonomiyaki' },
    { t: 'あつい おちゃ', pic: '🍵', en: 'hot tea' },
  ] },
  hakata: { title: 'はかた', pages: [
    { t: 'やたい', pic: '🏮🍜', en: 'a food stall' },
    { t: 'よる の かわ', pic: '🌃', en: 'the river at night' },
    { t: 'ひゃく の ちょうちん', pic: '🏮🏮🏮', en: 'a hundred lanterns' },
    { t: 'たのしい りょこう！', pic: '🧳😊', en: 'a fun trip!' },
  ] },
};
export const bookAudio = (id, i) => `audio/books/${id}-${i}.mp3`;
