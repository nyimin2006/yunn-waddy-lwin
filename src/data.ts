import type { Edition, Photo } from './lib';

export const editions: Edition[] = [
  {
    id: 'yunn',
    src: 'assets/photo-yunn.jpg',
    thumbSrc: 'assets/thumb-yunn.jpg',
    downloadName: 'yunn-waddy-lwin-edition.jpg',
    title: 'To Yunn Waddy Lwin',
    alt: 'To Yunn Waddy Lwin From Nyi Min Htet',
    label: 'Yunn Waddy Lwin',
    desc: 'With your full name',
    thumbAlt: 'Yunn Waddy Lwin Version',
  },
  {
    id: 'vienna',
    src: 'assets/photo-vienna.jpg',
    thumbSrc: 'assets/thumb-vienna.jpg',
    downloadName: 'yunn-waddy-lwin-vienna-edition.jpg',
    title: 'To Vienna',
    alt: 'To Vienna From Nyi Min Htet',
    label: 'Vienna',
    desc: 'With Vienna on the side',
    thumbAlt: 'Vienna Version',
  },
  {
    id: 'clean',
    src: 'assets/photo-clean.jpg',
    thumbSrc: 'assets/thumb-clean.jpg',
    downloadName: 'yunn-waddy-lwin-original-art.jpg',
    title: 'Just the bouquet',
    alt: 'Bouquet Artwork Clean',
    label: 'No Name',
    desc: 'Just the bouquet',
    thumbAlt: 'No Name Version',
  },
];

export const notes = [
  {
    title: 'That Day',
    body: 'That day when I saw you in your Myanmar dress, you honestly looked so pretty in my eyes... almost like a painting that somehow came to life. Some moments are too nice to just let pass by, so I tried to keep a little bit of that moment by drawing you this bouquet and gifting this website to you.',
  },
  {
    title: 'Only for Someone Special',
    body: "Apart from my mom, you're actually the only second other girl who ever made me want to draw a bouquet of red roses like this.. I don't really do this kinda thing for just anyone. Guess you just have a way of making me want to do something special after seeing you in that dress that day.",
  },
  {
    title: 'Even from Far Away',
    body: "Since Australia is pretty far away, let these roses go with you in my place... and maybe whenever you look at them, I hope you'll remember the guy who drew them thinking of you.",
  },
];

export const poem: ReadonlyArray<readonly [string, string]> = [
  ['So let these roses travel where I cannot go,', 'And carry a little warmth with them as you go.'],
  ['These roses may never truly bloom,', 'But I hope they bring a little beauty to your room.'],
  ['For some people, I leave a little art behind,', "And you're one of those I had in mind."],
];

export const partyCollage: Photo = {
  src: 'assets/murdoch/Yunn-5.jpg',
  previewSrc: 'assets/murdoch/Yunn-5-web.jpg',
  downloadName: 'murdoch-welcome-party-collage.jpg',
  alt: 'Murdoch Welcome Party 2026 Photo Booth Collage',
};

export const partyVideo = {
  src: 'assets/murdoch/Yunn-6.mp4',
  downloadName: 'murdoch-welcome-party-video.mp4',
  poster: 'assets/murdoch/Yunn-5-web.jpg',
};

export const partyShots: Photo[] = [
  {
    src: 'assets/murdoch/Yunn-1.jpeg',
    previewSrc: 'assets/murdoch/Yunn-1-web.jpg',
    downloadName: 'murdoch-welcome-party-1.jpeg',
    alt: 'Murdoch Welcome Party Frame 1',
  },
  {
    src: 'assets/murdoch/Yunn-2.jpeg',
    previewSrc: 'assets/murdoch/Yunn-2-web.jpg',
    downloadName: 'murdoch-welcome-party-2.jpeg',
    alt: 'Murdoch Welcome Party Frame 2',
  },
  {
    src: 'assets/murdoch/Yunn-3.jpeg',
    previewSrc: 'assets/murdoch/Yunn-3-web.jpg',
    downloadName: 'murdoch-welcome-party-3.jpeg',
    alt: 'Murdoch Welcome Party Frame 3',
  },
  {
    src: 'assets/murdoch/Yunn-4.jpeg',
    previewSrc: 'assets/murdoch/Yunn-4-web.jpg',
    downloadName: 'murdoch-welcome-party-4.jpeg',
    alt: 'Murdoch Welcome Party Frame 4',
  },
];

export const partyPhotos: Photo[] = [partyCollage, ...partyShots];

export const letter = {
  recipient: 'To Yunn Waddy Lwin',
  myanmarFirst:
    'အစကငါ့ညီမကိုဒီလိုဆွဲပေးဖို့ထိတော့ စိတ်ကူးမရှိဘူးရယ် ဒီအတိုင်း Australia ပြောင်းရင် gift တစ်ခုပေးဖို့လောက်ပဲ ဒါပေမဲ့ဟိုရက်က မြန်မာဝတ်စုံလေး ဝတ်လာတာမြင်ရတော့ အကို့မျက်စိထဲလှလို့ ဆွဲပေးလိုက်တာ you deserve it။',
  englishFirst:
    "I don't know how you will value it but you are the third girl to receive this kinda art work from me. If you want you can even say you are the second girl cuz the first one is my mother....... Lucky enough to get this kinda of gift from me..",
  highlightQuote: 'Treat this as a farewell gift from me.',
  myanmarSecond:
    'ပုံကသုံးပုံဖြစ်နေတာ တူတူပဲရယ် vienna ပိုကြိုက်လား Yunn Waddy Lwin ပိုကြိုက်လား ဘာမှမပါတာပိုကြိုက်လားမသိလို့သုံးခုထည့်ပေးလိုက်တာ။',
  farewellMyanmar: 'ကံမကုန်ရင် ပြန်ဆုံတာပေါ့ 👋',
  hopeEnglish: 'Hope you like this............',
  signLabel: 'Presented by',
  signName: 'Nyi Min Htet',
  signDate: '03.11.2026',
  signatureSrc: 'assets/signature.png',
  psText: 'Red roses always mean something special when combined with lilies.',
};

export const siteLink = {
  url: 'https://nyimin2006.github.io/',
  label: 'nyimin2006.github.io',
};

export const track = {
  src: 'assets/i-think-they-call-this-love.mp3?v=2',
  title: 'I Think They Call This Love',
};

export const wishes: Array<{ tag: string; text: string }> = [
  {
    tag: 'For homesick nights',
    text: 'Whenever Australia feels a little too quiet, hope you remember there are people back home still rooting for you every day.',
  },
  {
    tag: 'For exam weeks',
    text: "Take a breath, drink some water, and don't be too hard on yourself. You've already come this far, you've got this.",
  },
  {
    tag: 'For rainy evenings',
    text: 'Hope the rain outside brings you slow, cozy nights, warm tea, and a quiet kind of peace.',
  },
  {
    tag: 'For new beginnings',
    text: 'May you meet kind friends who make a faraway city start to feel a little bit like home.',
  },
  {
    tag: 'For tired days',
    text: "Even on days when everything feels heavy, you don't have to figure it all out at once. Just one gentle step at a time.",
  },
  {
    tag: 'For sunny mornings',
    text: 'Hope Australia greets you with bright skies, good coffee, and little moments that make you smile out of nowhere.',
  },
  {
    tag: 'For whenever you look back',
    text: 'Even in a different time zone, the good memories stay. Hope these red roses still bring a little warmth to your room.',
  },
  {
    tag: 'For the road ahead',
    text: 'Wishing you safe travels, steady days, and a future that turns out even kinder than you pictured.',
  },
  {
    tag: 'For long walks',
    text: 'Hope you find quiet paths, nice breezes, and pretty evening skies on all your walks around Australia, the kind that clear your mind and feel just right.',
  },
];
