/* بوت السادس AI على تيليغرام: يعمل على Cloudflare Workers (مجاني).
   لا تضع التوكن هنا أبدًا. يُضاف كمتغير سري في إعدادات الـ Worker. */

const COMMANDS = [
  {command: 'start', description: 'ابدأ من هنا'},
  {command: 'daily', description: 'سؤال اليوم'},
  {command: 'exam', description: 'كم باقي على الامتحان'},
  {command: 'tip', description: 'نصيحة مذاكرة'},
  {command: 'verify', description: 'تأكد من اشتراكك بالقناة'},
  {command: 'site', description: 'رابط الموقع'},
  {command: 'contact', description: 'تواصل معنا'},
  {command: 'help', description: 'كل الأوامر'}
];

const TIPS = [
  'ابدأ بالمادة الأصعب وأنت في أوج تركيزك، واترك الأسهل لآخر اليوم.',
  'ادرس 45 دقيقة ثم استرح 10 دقائق. التركيز يتعب إن طال بلا راحة.',
  'بعد كل موضوع أغلق الكتاب وحاول أن تشرحه بصوت عالٍ. ما لا تستطيع شرحه لم تفهمه بعد.',
  'حلّ أسئلة الوزارات بنفس وقت الامتحان الحقيقي. هذا يدرّبك على الضغط.',
  'دوّن أخطاءك في دفتر، وارجع إليها كل أسبوع. الأخطاء المكررة أسهل ما يُصلَح.',
  'نم 7 ساعات على الأقل. المعلومة التي تراجعها قبل النوم ترسخ أكثر.',
  'ابعد الموبايل عن مكان الدراسة. إشعار واحد يسرق منك عشر دقائق من التركيز.',
  'لا تقارن تقدمك بغيرك. قارن نفسك بما كنت عليه الأسبوع الماضي.',
  'اجعل لكل يوم هدفًا واحدًا واضحًا. المهمة الواضحة تُنجَز أسرع.',
  'اشرب ماءً وتحرك خمس دقائق بين الجلسات. الجسم المرتاح يحفظ أفضل.'
];
const QUOTES = [
  'كل صفحة تقرؤها اليوم تقرّبك من حلمك غدًا.',
  'لا تنتظر الحماس. ابدأ بخمس دقائق وسيأتي الباقي.',
  'التعب مؤقت، والنجاح يبقى.',
  'خطوة صغيرة كل يوم أفضل من قفزة كبيرة لا تتكرر.',
  'أنت أقوى مما تظن، وأقرب مما تتخيل.',
  'الامتحان بوابة، ومن يستعد لها جيدًا يعبرها بثقة.',
  'نظّم وقتك قبل أن يضيع منك.'
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tg = (env, method, body) => fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + method, {
  method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body || {})
}).then(r => r.json()).catch(() => ({ok: false}));

/* التاريخ بتوقيت بغداد (UTC+3) */
const baghdad = () => new Date(Date.now() + 3 * 3600 * 1000);
const dayOfYear = () => { const d = baghdad(); return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000); };
function daysLeft(env){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(env.EXAM_DATE || '')) return null;
  const d = baghdad(), today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((Date.parse(env.EXAM_DATE + 'T00:00:00Z') - today) / 86400000);
}
function examLine(env){
  const n = daysLeft(env);
  if(n === null) return 'لم يُحدَّد موعد الامتحان بعد.';
  if(n > 1) return 'باقي <b>' + n + '</b> يومًا على الامتحان.';
  if(n === 1) return 'باقي <b>يوم واحد</b> على الامتحان.';
  if(n === 0) return 'الامتحان اليوم، بالتوفيق!';
  return 'انتهى موعد الامتحان.';
}
const site = (env, hash) => (env.SITE_URL || '').replace(/#.*$/, '') + (hash || '');
function buttons(env){
  if(!/^https:\/\//.test(env.SITE_URL || '')) return undefined;
  return {inline_keyboard: [
    [{text: 'سؤال اليوم', url: site(env, '#daily')}, {text: 'جدولي', url: site(env, '#plan')}],
    [{text: 'دفتر أخطائي', url: site(env, '#mistakes')}, {text: 'افتح الموقع', url: site(env)}]
  ]};
}
const send = (env, chat_id, text, extra) => tg(env, 'sendMessage', Object.assign({chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true}, extra || {}));

async function onMessage(env, m){
  const chat = m.chat.id, text = (m.text || '').trim();
  if(!text.startsWith('/')) return send(env, chat, 'اكتب /help لتعرف ما أستطيع فعله.');
  const cmd = text.split(/\s+/)[0].slice(1).split('@')[0].toLowerCase();
  const name = esc((m.from && m.from.first_name) || 'يا بطل');
  switch(cmd){
    case 'start':
      return send(env, chat, 'أهلًا بك يا ' + name + ' في <b>السادس AI</b> 👋\nرفيقك في سنة السادس العلمي: ملخصات، اختبارات، جدول مذاكرة، ودفتر لأخطائك.\n\n' + examLine(env) + '\n\nاكتب /help لترى الأوامر.', {reply_markup: buttons(env)});
    case 'help':
      return send(env, chat, '<b>الأوامر</b>\n/daily سؤال اليوم\n/exam كم باقي على الامتحان\n/tip نصيحة مذاكرة\n/verify تأكد من اشتراكك بالقناة\n/site رابط الموقع\n/contact تواصل معنا', {reply_markup: buttons(env)});
    case 'daily':
      return send(env, chat, 'سؤال اليوم ينتظرك في الموقع. حلّه كل يوم لتحافظ على سلسلة أيامك وتكسب نقاطًا.', {reply_markup: buttons(env)});
    case 'exam':
      return send(env, chat, examLine(env) + '\nنظّم أيامك الباقية في صفحة الجدول.', {reply_markup: buttons(env)});
    case 'tip':
      return send(env, chat, '💡 ' + TIPS[Math.floor(Math.random() * TIPS.length)]);
    case 'site':
      return send(env, chat, env.SITE_URL ? 'رابط الموقع:\n' + esc(env.SITE_URL) : 'رابط الموقع سيُضاف قريبًا.', {reply_markup: buttons(env)});
    case 'contact':
      return send(env, chat, 'للتواصل أو لطلب جدول مخصص، راسلنا على ' + esc(env.CONTACT || env.CHANNEL || '') + ' أو من صفحة «الاشتراك» في الموقع.');
    case 'verify': {
      if(!env.CHANNEL) return send(env, chat, 'التحقق غير مفعّل بعد.');
      const r = await tg(env, 'getChatMember', {chat_id: env.CHANNEL, user_id: m.from.id});
      if(!r.ok) return send(env, chat, 'لم أستطع التحقق الآن. تأكد أن البوت مشرف في القناة، ثم حاول لاحقًا.');
      const ok = ['member', 'administrator', 'creator'].includes(r.result.status);
      return send(env, chat, ok ? '✅ أنت مشترك في القناة، شكرًا لك!' : 'لم أجدك في القناة بعد. اشترك فيها ثم أرسل /verify مرة أخرى:\n' + esc(env.CHANNEL));
    }
    default:
      return send(env, chat, 'لا أعرف هذا الأمر. اكتب /help.');
  }
}

async function morningPost(env){
  if(!env.CHANNEL) return;
  const text = '☀️ <b>صباح الخير يا أبطال</b>\n\n' + QUOTES[dayOfYear() % QUOTES.length] + '\n\n' + examLine(env) + '\n\nسؤال اليوم جاهز في الموقع، حلّه واحفظ سلسلتك.';
  await send(env, env.CHANNEL, text, {reply_markup: buttons(env)});
}


/* منشورات شرح الموقع للقناة: كل خاصية برسالة. تُنشر بفتح /publish?key=... */
const GUIDE = [
  {h: '', t: '🎓 <b>أهلاً بك في السادس AI</b>\n\nموقع مجاني يجمع كل ما يحتاجه طالب السادس العلمي في مكان واحد: مواد، أسئلة، جدول، امتحانات، ومتابعة لتقدمك.\n\nفي الرسائل التالية نشرح كل خاصية بالتفصيل. اقرأها وجرّب بنفسك. 👇', b: 'افتح الموقع'},
  {h: '#subjects', t: '📚 <b>المواد والفصول</b>\n\nتدخل أي مادة من المواد السبع وتتصفح فصولها واحدًا واحدًا.\nوبعد كل فصل تقدر تختبر نفسك بأسئلة، والموقع يحفظ ما قرأته ونتائجك.\n\n<i>ملاحظة: أسماء بعض الفصول ستُحدَّث لتطابق الكتب الرسمية بالضبط.</i>', b: 'المواد'},
  {h: '#daily', t: '🔥 <b>سؤال اليوم والسلسلة</b>\n\nكل يوم سؤال جديد. حلّه يومياً لتزيد <b>سلسلتك</b> (عدد الأيام المتتالية).\nخمس دقائق باليوم تصنع فرقاً كبيراً مع الوقت، وكسر السلسلة يشجعك على الاستمرار.', b: 'سؤال اليوم'},
  {h: '#plan', t: '🗓 <b>جدولي: خطط دراستك</b>\n\nثلاث خطوات فقط:\n1️⃣ اختر اليوم\n2️⃣ اختر موادك\n3️⃣ حدد المدة واضغط «تم»\n\nتقدر تكرر الجدول عدة أسابيع، وتشوف كل أيامك الشهرية، وتحصل على <b>صورة جدولك</b> تحفظها بالموبايل أو تشاركها.', b: 'جدولي'},
  {h: '#exams-term', t: '📝 <b>الامتحانات الفصلية</b>\n\nأسئلة مكتوبة على شكل ورقة امتحان حقيقية، لكل فصل أكثر من نموذج، ومدتها 40 دقيقة.\nتحل على ورقتك، ثم تضغط <b>«اطلاع على الأجوبة»</b> وتصحح لنفسك بنفسك: ✓ أو ✗ لكل سؤال، وتشوف درجتك من 20.\nوتقدر تطبعها.\n\nالمتوفر الآن: الفصل الأول من <b>الرياضيات والفيزياء والكيمياء</b>. باقي المواد قيد الإعداد.', b: 'الامتحانات الفصلية'},
  {h: '#mistakes', t: '📕 <b>دفتر أخطائي</b>\n\nأي سؤال تغلط فيه ينحفظ تلقائياً بدفتر خاص بك.\nبعدها تراجعهم بجلسة قصيرة من 10 أسئلة، وكل سؤال تجاوب عليه صح يطلع من الدفتر.\nالأخطاء المكررة هي أسهل شي تصلحه، فلا تهملها.', b: 'دفتر أخطائي'},
  {h: '#achievements', t: '🏆 <b>النقاط والمستويات والأوسمة</b>\n\nكل ما تدرس وتحل تكسب نقاطاً (XP) وترتقي بالمستويات من «بداية الطريق» حتى «أسطورة السادس»، وتجمع أوسمة عند إنجازك أشياء معينة.\nهي طريقة ممتعة تخليك تكمل ولا تمل.', b: 'إنجازاتي'},
  {h: '#home', t: '⏱ <b>أدوات تساعدك على التركيز</b>\n\n• مؤقت للدراسة وفترات راحة\n• وضع راحة العين\n• موسيقى هادئة أثناء المذاكرة\n• وضع خفيف للموبايلات البطيئة\n\nتجدها داخل الموقع، جرّب ما يناسبك.', b: 'افتح الموقع'},
  {h: '#home', t: '📲 <b>ثبّت الموقع كتطبيق</b>\n\nمن زر «تثبيت» داخل الموقع (أو «إضافة للشاشة الرئيسية» بالآيفون) يصير عندك كتطبيق على موبايلك، يفتح بسرعة وبدون شريط المتصفح، وبعض الصفحات تشتغل حتى لو النت ضعيف.', b: 'افتح الموقع'},
  {h: '#external', t: '🧑‍🎓 <b>صفحة الطلاب الخارجيين</b>\n\nصفحة مخصصة للطلاب الخارجيين لتوضيح ما يخصهم.\nنضيف فيها المعلومات الرسمية فقط عند التأكد منها، لذلك تابع القناة لأي تحديث.', b: 'الطلاب الخارجيون'},
  {h: '#subscribe', t: '🤝 <b>صفحة الاشتراك</b>\n\nإذا عندك تراكم بفصول معينة، تختار المواد ثم <b>أرقام الفصول</b> بدقة، وتكتب اسمك، ويجهز لك الموقع رسالة جاهزة تبعثها لنا على تيليجرام.', b: 'الاشتراك'},
  {h: '', t: '🤖 <b>بوت السادس AI</b>\n\nأوامر البوت: /daily سؤال اليوم · /exam العد التنازلي · /tip نصيحة مذاكرة · /verify تأكد من اشتراكك · /site رابط الموقع.\n\nافتح البوت واكتب <code>/start</code>: @alsads_ai_bot\n\nشاركوا القناة مع زملائكم، وبالتوفيق للجميع. 🌟', b: 'افتح الموقع'}
];
async function publishGuide(env, only){
  const out = [];
  for(let i = 0; i < GUIDE.length; i++){
    if(only && only !== i + 1) continue;
    const g = GUIDE[i];
    const kb = /^https:\/\//.test(env.SITE_URL || '') ? {inline_keyboard: [[{text: g.b, url: site(env, g.h)}]]} : undefined;
    const r = await send(env, env.CHANNEL, g.t, kb ? {reply_markup: kb} : {});
    out.push({n: i + 1, ok: !!r.ok, error: r.ok ? undefined : r.description});
    await new Promise(f => setTimeout(f, 1500));
  }
  return out;
}

async function setup(env, origin){
  const hook = await tg(env, 'setWebhook', {url: origin + '/webhook', secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message']});
  const cmds = await tg(env, 'setMyCommands', {commands: COMMANDS});
  await tg(env, 'setMyShortDescription', {short_description: 'رفيقك في السادس العلمي: أسئلة يومية وتذكيرات.'});
  await tg(env, 'setMyDescription', {description: 'بوت السادس AI: سؤال اليوم، العد التنازلي للامتحان، نصائح مذاكرة، والتحقق من اشتراكك بالقناة.'});
  return {webhook: hook.ok, commands: cmds.ok};
}

export default {
  async fetch(req, env, ctx){
    const url = new URL(req.url);
    if(url.pathname === '/setup'){
      if(!env.SETUP_KEY || url.searchParams.get('key') !== env.SETUP_KEY) return new Response('forbidden', {status: 403});
      if(!env.BOT_TOKEN || !env.WEBHOOK_SECRET) return new Response('BOT_TOKEN and WEBHOOK_SECRET must be set', {status: 500});
      return Response.json(await setup(env, url.origin));
    }
    if(url.pathname === '/publish'){
      if(!env.SETUP_KEY || url.searchParams.get('key') !== env.SETUP_KEY) return new Response('forbidden', {status: 403});
      if(!env.BOT_TOKEN || !env.CHANNEL) return new Response('BOT_TOKEN and CHANNEL must be set', {status: 500});
      const only = parseInt(url.searchParams.get('part') || '', 10) || 0;
      return Response.json(await publishGuide(env, only));
    }
    if(url.pathname === '/webhook' && req.method === 'POST'){
      if(!env.WEBHOOK_SECRET || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('forbidden', {status: 401});
      let u; try{ u = await req.json(); }catch(_){ return new Response('bad request', {status: 400}); }
      if(u && u.message) ctx.waitUntil(onMessage(env, u.message));
      return new Response('ok');
    }
    return new Response('السادس AI bot is running');
  },
  async scheduled(event, env, ctx){ ctx.waitUntil(morningPost(env)); }
};
