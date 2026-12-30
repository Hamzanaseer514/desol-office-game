// What Hassan bhai and Ahmad bhai (office support) say: [who, Roman Urdu, Urdu, mood]. Record again
// after a change: node tools/make-voices.mjs
export const CALL = [
  ['you', 'Hassan bhai! Zara idhar aayein.', 'حسن بھائی! ذرا ادھر آئیں۔', 'excited'],
  ['hassan', 'Jee bhai, abhi aaya!', 'جی بھائی، ابھی آیا!', 'excited'],
];
export const HERE = [
  ['hassan', 'Jee bhai, bolein. Kya chahiye?', 'جی بھائی، بولیں۔ کیا چاہیے؟', 'tease'],
];
// what he can be asked, in the order of the buttons
export const ASK = {
  chai: [
    ['you', 'Hassan bhai, aik cup chai bana dein.', 'حسن بھائی، ایک کپ چائے بنا دیں۔', 'tease'],
    ['hassan', 'Jee bhai, abhi garam garam chai bana ke lata hoon.', 'جی بھائی، ابھی گرم گرم چائے بنا کے لاتا ہوں۔', 'excited'],
  ],
  food: [['you', 'Hassan bhai, aaj khane mein kya hai?', 'حسن بھائی، آج کھانے میں کیا ہے؟', 'tease']],
  water: [
    ['you', 'Thora paani pila dein.', 'تھوڑا پانی پلا دیں۔', 'tease'],
    ['hassan', 'Jee, abhi paani lata hoon.', 'جی، ابھی پانی لاتا ہوں۔', 'tease'],
  ],
  ahmad: [
    ['you', 'Ahmad bhai kahan hain?', 'احمد بھائی کہاں ہیں؟', 'tease'],
    ['hassan', 'Ahmad lunch room mein hai. Zyada wahin baitha rehta hai.', 'احمد لنچ روم میں ہے۔ زیادہ وہیں بیٹھا رہتا ہے۔', 'tease'],
  ],
  mood: [
    ['you', 'Aur sunayein, kya haal hai?', 'اور سنائیں، کیا حال ہے؟', 'tease'],
    ['hassan', 'Allah ka shukar hai bhai. Bas chai banate din guzar jata hai!', 'اللہ کا شکر ہے بھائی۔ بس چائے بناتے دن گزر جاتا ہے!', 'excited'],
  ],
  bye: [
    ['you', 'Bas, shukriya Hassan bhai.', 'بس، شکریہ حسن بھائی۔', 'tease'],
    ['hassan', 'Koi baat nahi bhai. Kuch chahiye ho to awaaz de dena.', 'کوئی بات نہیں بھائی۔ کچھ چاہیے ہو تو آواز دے دینا۔', 'tease'],
  ],
};
// the food of the day, Sunday first: change it here
export const FOOD = [
  ['hassan', 'Aaj to chutti hai bhai, khana nahi bana.', 'آج تو چھٹی ہے بھائی، کھانا نہیں بنا۔', 'tease'],
  ['hassan', 'Aaj daal chawal hain bhai, saath achaar aur salad.', 'آج دال چاول ہیں بھائی، ساتھ اچار اور سلاد۔', 'tease'],
  ['hassan', 'Aaj aloo gosht bana hai bhai.', 'آج آلو گوشت بنا ہے بھائی۔', 'tease'],
  ['hassan', 'Aaj chicken karahi hai bhai, garam roti ke saath.', 'آج چکن کڑاہی ہے بھائی، گرم روٹی کے ساتھ۔', 'excited'],
  ['hassan', 'Aaj karhi pakora hai bhai.', 'آج کڑھی پکوڑا ہے بھائی۔', 'tease'],
  ['hassan', 'Aaj jumma hai bhai, biryani bani hai!', 'آج جمعہ ہے بھائی، بریانی بنی ہے!', 'excited'],
  ['hassan', 'Aaj aloo qeema hai bhai.', 'آج آلو قیمہ ہے بھائی۔', 'tease'],
];
// answers to what is typed; the last is for everything else
export const TYPED = {
  clean: ['hassan', 'Jee bhai, abhi safai kar deta hoon.', 'جی بھائی، ابھی صفائی کر دیتا ہوں۔', 'tease'],
  net: ['hassan', 'Internet ka masla ho to router dekh lein, inverter wale kamre mein hai.', 'انٹرنیٹ کا مسئلہ ہو تو راؤٹر دیکھ لیں، انورٹر والے کمرے میں ہے۔', 'tease'],
  amjad: ['hassan', 'Amjad bhai apne office mein baithe hain.', 'امجد بھائی اپنے آفس میں بیٹھے ہیں۔', 'tease'],
  maria: ['hassan', 'Maria madam apne kamre mein hain.', 'ماریہ میڈم اپنے کمرے میں ہیں۔', 'tease'],
  hussam: ['hassan', 'Hussam bhai doosre hall mein baithe hain.', 'حسام بھائی دوسرے ہال میں بیٹھے ہیں۔', 'tease'],
  joke: ['hassan', 'Bhai, developer bijli se nahi, chai se chalta hai!', 'بھائی، ڈیولپر بجلی سے نہیں، چائے سے چلتا ہے!', 'excited'],
  salam: ['hassan', 'Walaikum assalam bhai!', 'وعلیکم السلام بھائی!', 'excited'],
  unknown: ['hassan', 'Ye to mujhe nahi pata bhai. Amjad bhai se pooch lein.', 'یہ تو مجھے نہیں پتہ بھائی۔ امجد بھائی سے پوچھ لیں۔', 'sad'],
};
export const SERVE = {
  chai: ['hassan', 'Ye lein bhai, garam garam chai.', 'یہ لیں بھائی، گرم گرم چائے۔', 'excited'],
  water: ['hassan', 'Ye lein bhai, thanda paani.', 'یہ لیں بھائی، ٹھنڈا پانی۔', 'tease'],
  enough: ['hassan', 'Bhai, aaj teen cup ho gaye. Ab paani pi lein.', 'بھائی، آج تین کپ ہو گئے۔ اب پانی پی لیں۔', 'stern'],
  busy: ['hassan', 'Bhai, pehle ye kaam kar loon, phir aata hoon.', 'بھائی، پہلے یہ کام کر لوں، پھر آتا ہوں۔', 'tease'],
};
export const AHMAD = [
  ['ahmad', 'Assalam o alaikum bhai! Khana laga doon?', 'السلام علیکم بھائی! کھانا لگا دوں؟', 'excited'],
  ['ahmad', 'Bas bhai, zara baith ke aaram kar raha hoon.', 'بس بھائی، ذرا بیٹھ کے آرام کر رہا ہوں۔', 'tease'],
  ['ahmad', 'Chai chahiye to Hassan bhai ko awaaz de dein.', 'چائے چاہیے تو حسن بھائی کو آواز دے دیں۔', 'tease'],
];

const WORDS = [
  ['chai', /cha[iey]|tea|چائے/i], ['water', /pa+ni|water|پانی/i], ['ahmad', /ahm[ae]d|احمد/i],
  ['clean', /sa+f|safai|clean|kachra|صاف|صفائی/i], ['net', /net|wi-?fi|router|انٹرنیٹ/i],
  ['amjad', /amjad|cto|امجد/i], ['maria', /maria|\bhr\b|ماریہ/i], ['hussam', /hus+am|coo|حسام/i],
  ['food', /kha+n[ae]|khany|lunch|food|roti|biryani|bhook|کھانا|کھانے|بھوک/i],
  ['joke', /joke|mazak|lateef|hans|مذاق|لطیفہ/i], ['bye', /shukriya|thank|bas\b|jao|شکریہ/i],
  ['mood', /ha+l|kaise|kese|how are|حال|کیسے/i], ['salam', /sala+m|hello|\bhi\b|سلام/i],
];
export const understand = text => WORDS.find(([, words]) => words.test(text))?.[0] || 'unknown';
