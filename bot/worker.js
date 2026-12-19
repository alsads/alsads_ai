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
