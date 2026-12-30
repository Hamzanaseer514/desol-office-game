// What people say: [Roman Urdu, Urdu, mood]. The Urdu is what is shown, read and recorded.
// After changing a line, record the voices again: node tools/make-voices.mjs
export const STORY = {
  ask: ['Assalam o Alaikum! Chalo chalo, UNO khelte hain!', 'السلام علیکم! چلو چلو، یُونو کھیلتے ہیں!', 'excited'],
  busyHina: ['Arre nahi yaar! Kaam dekho kitna para hai.', 'ارے نہیں یار! کام دیکھو کتنا پڑا ہے۔', 'sad'],
  busyHamid: ['Sorry ji, aaj project ki submission hai!', 'سوری جی، آج پروجیکٹ کی سبمیشن ہے!', 'tease'],
  busyYou: ['Mera bhi yehi haal hai. Kaam bohat hai!', 'میرا بھی یہی حال ہے۔ کام بہت ہے!', 'sad'],
  insist: ['Kaam ho jayega! Uthoo, UNO khelo.', 'ارے، کام ہو جائے گا! اٹھو، یُونو کھیلو۔', 'excited'],
  doubt: ['Kab ho jayega? Raat do bajay, khwab mein?', 'کب ہو جائے گا؟ رات دو بجے، خواب میں؟', 'tease'],
  threat: ['Jo nahi khelega, uski attendance late lagegi. Poore mahine ki!', 'ٹھیک ہے۔ جو نہیں کھیلے گا، اس کی اٹینڈنس لیٹ لگے گی۔ پورے مہینے کی!', 'stern'],
  agreeHina: ['Arre arre! Hum toh mazak kar rahe the. Chalo!', 'ارے ارے! ہم تو مذاق کر رہے تھے۔ چلو چلو!', 'shock'],
  agreeHamid: ['UNO meri zindagi hai! Table main lagata hoon.', 'یُونو تو میری زندگی ہے! ٹیبل میں لگاتا ہوں۔', 'excited'],
  agreeYou: ['Theek hai, lekin rona mat jab main jeetun!', 'ٹھیک ہے، لیکن رونا مت جب میں جیتوں!', 'tease'],
  placed: ['UNO bhi rakh diya. Aur haan, cheating mana hai... dusron ke liye.', 'یُونو بھی رکھ دیا۔ اور ہاں، چیٹنگ منع ہے… دوسروں کے لیے۔', 'tease'],
  ready: ['Table ready hai! Aa jao sab, jaldi!', 'ٹیبل ریڈی ہے! آ جاؤ سب، جلدی!', 'excited'],
  start: ['Bismillah karte hain!', 'چلو جی، بسم اللہ کرتے ہیں!', 'excited'],
};

// short talks between turns: [who, Roman Urdu, Urdu, mood]
export const CHATS = [
  [['hr', 'Sach batao, aaj kis ne kaam kiya hai?', 'سچ بتاؤ، آج کس نے کام کیا ہے؟', 'stern'],
    ['hamid', 'Main ne! Computer on kiya tha.', 'میں نے! کمپیوٹر آن کیا تھا۔', 'excited']],
  [['hamid', 'Madam, salary kab barhegi?', 'میڈم، سیلری کب بڑھے گی؟', 'sad'],
    ['hr', 'Jis din tum time pe aao ge.', 'جس دن تم ٹائم پہ آؤ گے۔', 'tease'],
    ['hamid', 'Matlab kabhi nahi!', 'مطلب کبھی نہیں!', 'shock']],
  [['hr', 'Kal late kyun aaye thay?', 'کل لیٹ کیوں آئے تھے؟', 'stern'],
    ['you', 'Raaste mein board laga tha: aahista chalein.', 'راستے میں بورڈ لگا تھا: آہستہ چلیں۔', 'tease']],
  [['hina', 'Client keh raha hai, bas choti si change hai.', 'کلائنٹ کہہ رہا ہے، بس چھوٹی سی چینج ہے۔', 'sad'],
    ['hamid', 'Choti si? Phir toh aaj raat yahin sona hai!', 'چھوٹی سی؟ پھر تو آج رات یہیں سونا ہے!', 'shock']],
  [['hina', 'Agar boss aa gaye toh?', 'اگر باس آ گئے تو؟', 'whisper'],
    ['hr', 'Keh dena team building chal rahi hai.', 'کہہ دینا ٹیم بلڈنگ چل رہی ہے۔', 'whisper'],
    ['hamid', 'Aur yeh cards? Requirement document!', 'اور یہ کارڈ؟ ریکوائرمنٹ ڈاکومنٹ!', 'tease']],
  [['you', 'Haarne wala chai pilayega.', 'ہارنے والا سب کو چائے پلائے گا۔', 'excited'],
    ['hamid', 'Main abhi se doodh lene chala jata hoon.', 'میں ابھی سے دودھ لینے چلا جاتا ہوں۔', 'sad']],
  [['hamid', 'Mere code mein bug nahi, feature hai.', 'میرے کوڈ میں بگ نہیں ہوتا، فیچر ہوتا ہے۔', 'tease'],
    ['hina', 'Acha? Phir client kyun ro raha tha?', 'اچھا؟ پھر کلائنٹ کیوں رو رہا تھا؟', 'tease']],
];

// said when something happens; one of the list is picked
export const BANTER = {
  plus2: [
    ['Yeh lo do card, Eidi samajh ke rakh lo!', 'یہ لو دو کارڈ، عیدی سمجھ کے رکھ لو!', 'excited'],
    ['Do card aur! Subscribe karne ka shukriya.', 'دو کارڈ اور! سبسکرائب کرنے کا شکریہ۔', 'tease'],
  ],
  plus4: [
    ['Chaar card! Tissue chahiye?', 'چاااار کارڈ! ٹشو چاہیے؟', 'excited'],
    ['Chaar card! Ab rishta khatam, sirf salaam dua.', 'چار کارڈ! اب رشتہ ختم، صرف سلام دعا۔', 'tease'],
  ],
  skip: [
    ['Aap ki baari cancel! Bina tankhwah chutti.', 'تمہاری باری کینسل! بغیر تنخواہ چھٹی۔', 'tease'],
    ['Skip! Tum bas dekho aur maze lo.', 'سکِپ! تم بس دیکھو اور مزے لو۔', 'excited'],
  ],
  reverse: [['Ulta ghoom gaya! Bilkul client ki requirement ki tarah.', 'الٹا گھوم گیا! بالکل کلائنٹ کی ریکوائرمنٹ کی طرح۔', 'tease']],
  uno: [
    ['UNO! Hai koi mai ka laal?', 'یُونووو! ہے کوئی مائی کا لال؟', 'excited'],
    ['UNO! Ab bas dua karo.', 'یُونو! اب بس دعا کرو۔', 'tease'],
  ],
  caught: [['UNO bolna bhool gaye? Yaad-dasht bhi chutti pe hai? Do card!', 'یُونو بولنا بھول گئے؟ یادداشت بھی چھٹی پر ہے؟ دو کارڈ اٹھاؤ!', 'stern']],
  busted: [
    ['Pakray gaye! CCTV bhi sharma gaya.', 'پکڑے گئے! سی سی ٹی وی بھی شرما گیا۔', 'shock'],
    ['Chor! Chor! Card chor!', 'چور! چور! کارڈ چور!', 'excited'],
  ],
  excuse: [
    ['Qasam se! Card ko garmi lag rahi thi, neeche chala gaya.', 'قسم سے! کارڈ کو گرمی لگ رہی تھی، خود نیچے چلا گیا۔', 'sad'],
    ['Yeh cheating nahi, resource management hai.', 'یہ چیٹنگ نہیں، اسے ریسورس مینجمنٹ کہتے ہیں۔', 'tease'],
  ],
  innocent: [['Jhoota ilzaam! Itna masoom chehra dekha hai kabhi? Card uthao!', 'جھوٹا الزام! اتنا معصوم چہرہ دیکھا ہے کبھی؟ کارڈ اٹھاؤ!', 'shock']],
  win: [['Jeet gaya! Aaj se mujhe Sir bolna!', 'جیت گیا! آج سے سب مجھے سر بولیں گے!', 'excited']],
  winHer: [['Jeet gayi! Ab sab ki appraisal mere haath mein!', 'جیت گئی! اب سب کی اپریزل میرے ہاتھ میں ہے!', 'excited']],
};

export const pick = list => list[Math.floor(Math.random() * list.length)];

// who can say which line, so that each gets recorded in their voice
const all = ['you', 'hr', 'hina', 'hamid']; // hina and hamid: Waseem and Hamza Ashfaq
export const SPEAKERS = {
  story: { ask: 'hr', busyHina: 'hina', busyHamid: 'hamid', busyYou: 'you', insist: 'hr', doubt: 'hamid', threat: 'hr', agreeHina: 'hina', agreeHamid: 'hamid', agreeYou: 'you', placed: 'hamid', ready: 'hina', start: 'hr' },
  banter: { plus2: all, plus4: all, skip: all, reverse: all, uno: all, caught: ['hr'], busted: all, excuse: all, innocent: ['hr', 'hina', 'hamid'], win: ['you', 'hina', 'hamid'], winHer: ['hr'] },
};
