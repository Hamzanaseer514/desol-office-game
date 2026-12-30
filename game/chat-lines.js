// Short talks with Hussam bhai and Mam Saliha: [who, Roman, script, mood, language, meaning]. Record
// again after a change: node tools/make-voices.mjs
// Hussam is from Yemen: he answers in Arabic with English words in it. The meaning is shown below it.
export const HUSSAM_TALK = [
  [
    ['you', 'Assalam o alaikum sir! Kya haal hai?', 'السلام علیکم سر! کیا حال ہے؟', 'excited'],
    ['hussam', 'Wa alaikum as-salam ya akhi! Kayfak? Esh akhbarak? Everything good?', 'وعليكم السلام يا أخي! كيفك؟ إيش أخبارك؟ Everything good?', 'excited', 'ar', 'Walaikum assalam bhai! Kaise ho, kya khabar hai?'],
  ],
  [
    ['you', 'Sir, project ka kaam chal raha hai.', 'سر، پروجیکٹ کا کام چل رہا ہے۔', 'tease'],
    ['hussam', 'Tamam, tamam! Bas lazim nkhallis al-project qabl al-deadline, okay?', 'تمام، تمام! بس لازم نخلّص الـ project قبل الـ deadline، okay?', 'stern', 'ar', 'Theek hai! Bas project deadline se pehle mukammal karna hai.'],
  ],
  [
    ['you', 'Sir, koi naya kaam hai?', 'سر، کوئی نیا کام ہے؟', 'tease'],
    ['hussam', 'Aywa, ma\'ana client jadeed. Al-meeting bukra as-subh, be ready!', 'إيوه، معانا client جديد. الـ meeting بكرة الصبح، be ready!', 'excited', 'ar', 'Haan, naya client hai. Meeting kal subah hai, tayyar rehna!'],
  ],
  [
    ['you', 'Sir, thora masla aa raha hai.', 'سر، تھوڑا مسئلہ آ رہا ہے۔', 'sad'],
    ['hussam', 'La taqlaq ya akhi, no problem! Esh tahtaj? Qul li bas.', 'لا تقلق يا أخي، no problem! إيش تحتاج؟ قل لي بس.', 'tease', 'ar', 'Fikar na karo bhai! Kya chahiye? Bas mujhe bata do.'],
  ],
  [
    ['you', 'Sir, kaam mukammal ho gaya.', 'سر، کام مکمل ہو گیا۔', 'excited'],
    ['hussam', 'Ma sha Allah alayk! Great job! Wallah shughl mumtaz.', 'ما شاء الله عليك! Great job! والله شغل ممتاز.', 'excited', 'ar', 'Ma sha Allah! Wallah, zabardast kaam kiya hai.'],
  ],
];

export const SALIHA_TALK = {
  ask: ['you', 'Mam, leads aur prospects nikaal ke sheet update kar dein, humein kaam start karna hai.', 'میم، لیڈز اور پراسپیکٹس نکال کے شیٹ اپڈیٹ کر دیں، ہمیں کام اسٹارٹ کرنا ہے۔', 'tease'],
  yes: ['saliha', 'Jee zaroor! Abhi leads nikaal ke sheet update kar deti hoon.', 'جی ضرور! ابھی لیڈز نکال کے شیٹ اپڈیٹ کر دیتی ہوں۔', 'excited'],
  hurry: ['you', 'Mam, sheet ho gayi?', 'میم، شیٹ ہو گئی؟', 'tease'],
  wait: ['saliha', 'Bas do minute, prospects add kar rahi hoon.', 'بس دو منٹ، پراسپیکٹس ایڈ کر رہی ہوں۔', 'tease'],
  done: ['saliha', 'Sheet update ho gayi hai. Ab aap log kaam start kar sakte hain!', 'شیٹ اپڈیٹ ہو گئی ہے۔ اب آپ لوگ کام اسٹارٹ کر سکتے ہیں!', 'excited'],
};
