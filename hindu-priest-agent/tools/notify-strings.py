# सूचना/कैलेंडर की भाषा-कुंजियाँ (en, hi) → public/i18n.js में जोड़ता है। दोबारा चलाना सुरक्षित है।
import re, json
S = {
'nt.title':('Notifications','सूचनाएँ'),'nt.tab.all':('All','सभी'),'nt.tab.today':('Today','आज'),'nt.tab.soon':('Upcoming','आने वाले'),
'nt.empty':('No notifications yet. Turn on reminders in settings.','अभी कोई सूचना नहीं। सेटिंग में रिमाइंडर चालू करें।'),
'nt.empty.soon':('Nothing coming up. Turn on reminders in settings.','आगे कुछ नहीं है। सेटिंग में रिमाइंडर चालू करें।'),
'nt.markall':('Mark all read','सब पढ़ा हुआ करें'),'nt.keep':('Notifications are kept for 30 days','सूचनाएँ 30 दिन तक रखी जाती हैं'),
'nt.today':('Today','आज'),'nt.yday':('Yesterday','बीता कल'),'nt.tmrw':('Tomorrow','कल'),'nt.earlier':('Earlier','पहले'),
'nt.settings':('Notification settings','सूचना सेटिंग'),'nt.calendar':('My calendar','मेरा कैलेंडर'),
'nt.bell':('Notifications','सूचनाएँ'),'nt.menu':('Notifications and reminders','सूचनाएँ और रिमाइंडर'),
'nt.unread':('{n} unread','{n} अपठित'),
'ns.title':('Notification settings','सूचना सेटिंग'),
'ns.perm.off.h':('Notifications are off on this device','इस डिवाइस पर सूचनाएँ बंद हैं'),
'ns.perm.off.b':('Allow them so reminders can appear','अनुमति दें ताकि रिमाइंडर दिख सकें'),
'ns.perm.btn':('Allow','अनुमति दें'),
'ns.perm.blocked':('Blocked in the browser settings. Allow it for this site there.','ब्राउज़र की सेटिंग में बंद है। वहाँ इस साइट के लिए अनुमति दें।'),
'ns.perm.unsup':('This browser cannot show notifications. Reminders will appear inside the app.','यह ब्राउज़र सूचनाएँ नहीं दिखा सकता। रिमाइंडर ऐप के अंदर दिखेंगे।'),
'ns.note':('On the web, alerts appear while the app is open, and missed ones show up here when you return. The phone app will deliver them in the background.','वेब पर सूचना तभी आती है जब ऐप खुला हो, और छूटी हुई यहाँ दिख जाती हैं। फ़ोन ऐप में ये पीछे भी चलेंगी।'),
'ns.g.pan':('Panchang and daily rhythm','पंचांग और दिनचर्या'),
'ns.pan':('Daily panchang','रोज़ का पंचांग'),'ns.pan.s':('Tithi, nakshatra, Rahu Kaal','तिथि, नक्षत्र, राहुकाल'),
'ns.rahu':('Rahu Kaal reminder','राहुकाल याद दिलाएँ'),'ns.rahu.s':('15 minutes before','15 मिनट पहले'),
'ns.g.vrat':('Vrat and festivals','व्रत और त्योहार'),
'ns.vrat':('Vrat','व्रत'),'ns.vrat.s':('Ekadashi, Pradosh, Sankashti, Purnima, Amavasya','एकादशी, प्रदोष, संकष्टी, पूर्णिमा, अमावस्या'),
'ns.fest':('Festivals','त्योहार'),'ns.fest.s':('7 days before, the day before, and the day','7 दिन पहले, एक दिन पहले और उसी दिन'),
'ns.g.pooja':('Pooja, aarti and jaap','पूजा, आरती और जप'),
'ns.pooja':('Daily pooja','रोज़ की पूजा'),'ns.aarti':('Morning and evening aarti','सुबह-शाम आरती'),
'ns.jaap':('Jaap reminder','जप याद दिलाएँ'),'ns.jaap.s':('Also tells you when your jaap is complete','जप पूरा होने पर भी बताएगा'),
'ns.g.dar':('Live Darshan','लाइव दर्शन'),
'ns.dar':('Tell me when aarti is live','आरती लाइव होने पर बताएँ'),'ns.dar.s':('Chosen temples, while the app is open','चुने हुए मंदिर, जब ऐप खुला हो'),
'ns.g.quiet':('Quiet hours','शांत समय'),'ns.quiet':('No alerts during this time','इस दौरान कोई सूचना नहीं'),
'ns.from':('From','से'),'ns.to':('To','तक'),
'ns.g.pv':('Privacy','गोपनीयता'),
'ns.pv':('Alerts never show your name, birth details or questions on the lock screen. Your reminders stay on this device.','सूचना में आपका नाम, जन्म विवरण या प्रश्न कभी नहीं दिखते। आपके रिमाइंडर इसी डिवाइस में रहते हैं।'),
'ns.test':('Send a test notification','परीक्षण सूचना भेजें'),'ns.test.t':('Test: AcharyaJi','परीक्षण: आचार्य जी'),'ns.test.b':('Notifications are working.','सूचनाएँ ठीक काम कर रही हैं।'),
'ns.alloff':('Turn all off','सभी बंद करें'),'ns.rec':('Turn on recommended: vrat and festivals','सुझाई गई सूचनाएँ चालू करें: व्रत और त्योहार'),
'ns.time':('Time','समय'),'ns.saved':('Saved','सहेजा गया'),
'nm.pan.t':('Today: {tithi}','आज: {tithi}'),'nm.pan.b':('{paksha} paksha · {nak} · Rahu Kaal {rahu}','{paksha} पक्ष · {nak} · राहुकाल {rahu}'),
'nm.rahu.t':('Rahu Kaal soon','राहुकाल जल्द'),'nm.rahu.b':('{rahu}. Avoid starting new work.','{rahu}। नया काम शुरू करने से बचें।'),
'nm.t0':('Today: {name}','आज: {name}'),'nm.t1':('Tomorrow: {name}','कल: {name}'),'nm.t7':('In 7 days: {name}','7 दिन बाद: {name}'),
'nm.vrat.b':('Tap to see the details','जानकारी देखने के लिए टैप करें'),
'nv.eka':('Ekadashi vrat','एकादशी व्रत'),'nv.prad':('Pradosh vrat','प्रदोष व्रत'),'nv.sank':('Sankashti Chaturthi','संकष्टी चतुर्थी'),'nv.purn':('Purnima','पूर्णिमा'),'nv.amav':('Amavasya','अमावस्या'),
'nm.pooja.t':("Time for today's pooja",'आज की पूजा का समय'),'nm.pooja.b':('Open the pooja guide','पूजा की विधि खोलें'),
'nm.aarti.am':('Morning aarti','सुबह की आरती'),'nm.aarti.pm':('Evening aarti','शाम की आरती'),'nm.aarti.b':('Time for aarti','आरती का समय'),
'nm.jaap.t':('Time for your jaap','जप का समय'),'nm.jaap.b':('A few minutes of mantra jaap','कुछ मिनट मंत्र जप'),
'nm.jaap.done':('Jaap complete','जप पूर्ण हुआ'),'nm.jaap.done.b':('{n} repeats','{n} बार'),
'nm.dar.t':('{temple} · Aarti is live','{temple} · आरती लाइव'),'nm.dar.b':('Tap to watch darshan','दर्शन के लिए टैप करें'),
'nm.rem.0':('Today · {time}','आज · {time}'),'nm.rem.1':('Tomorrow · {time}','कल · {time}'),
'nc.title':('My calendar','मेरा कैलेंडर'),'nc.tab.cal':('Calendar','कैलेंडर'),'nc.tab.list':('My reminders','मेरे रिमाइंडर'),
'nc.lg.f':('Vrat or festival','व्रत या त्योहार'),'nc.lg.r':('My reminder','मेरा रिमाइंडर'),'nc.lg.b':('Birthday or anniversary','जन्मदिन या वर्षगाँठ'),
'nc.none':('Nothing on this day','इस दिन कुछ नहीं'),'nc.add':('+ Reminder','+ रिमाइंडर'),
'nc.new':('New reminder','नया रिमाइंडर'),'nc.edit':('Edit reminder','रिमाइंडर बदलें'),
'nc.name':('Name','नाम'),'nc.name.ph':("e.g. Grandmother's punyatithi",'जैसे: दादी जी की पुण्यतिथि'),
'nc.by':('Based on','किस आधार पर'),'nc.by.tithi':('Tithi','तिथि अनुसार'),'nc.by.date':('English date','अंग्रेज़ी तारीख'),
'nc.month':('Month','माह'),'nc.paksha':('Paksha','पक्ष'),'nc.shukla':('Shukla','शुक्ल'),'nc.krishna':('Krishna','कृष्ण'),'nc.tithi':('Tithi','तिथि'),'nc.date':('Date','तारीख'),
'nc.time':('Time','समय'),'nc.repeat':('Repeat','दोहराव'),
'nc.rep.once':('Once','एक बार'),'nc.rep.year':('Every year','हर वर्ष'),'nc.rep.month':('Every month, same tithi','हर माह, इसी तिथि पर'),'nc.rep.week':('Every week','हर सप्ताह'),
'nc.lead':('Remind me','याद दिलाएँ'),'nc.lead.0':('On the day','उसी दिन'),'nc.lead.1':('One day before and on the day','एक दिन पहले और उसी दिन'),
'nc.type':('Type','प्रकार'),'nc.ty.shraddh':('Shraddh or punyatithi','श्राद्ध या पुण्यतिथि'),'nc.ty.bday':('Birthday','जन्मदिन'),'nc.ty.anniv':('Anniversary','वर्षगाँठ'),'nc.ty.vrat':('Vrat','व्रत'),'nc.ty.jaap':('Jaap','जप'),'nc.ty.other':('Other','अन्य'),
'nc.save':('Save','सहेजें'),'nc.cancel':('Cancel','रद्द करें'),'nc.delete':('Delete','हटाएँ'),'nc.del.q':('Delete this reminder?','यह रिमाइंडर हटाएँ?'),
'nc.next':('Next: {date}','अगली: {date}'),'nc.nonext':('No date in the next 2 years','अगले 2 साल में तारीख नहीं'),
'nc.empty':('No reminders yet. Add one with the button above or pick a suggestion.','अभी कोई रिमाइंडर नहीं। ऊपर के बटन से जोड़ें या कोई सुझाव चुनें।'),
'nc.sugg':('Suggestions, one tap','सुझाव, एक टैप में'),
'sg.eka':('Ekadashi every month','हर माह एकादशी'),'sg.sank':('Sankashti Chaturthi every month','हर माह संकष्टी चतुर्थी'),'sg.purn':('Purnima Satyanarayan','पूर्णिमा सत्यनारायण'),'sg.amav':('Amavasya tarpan','अमावस्या तर्पण'),
'nc.export':('Send to phone calendar (.ics)','फ़ोन कैलेंडर में भेजें (.ics)'),'nc.export.s':('Dates for the next 2 years, works with Google and Apple Calendar','अगले 2 साल की तारीखें, Google और Apple Calendar में चलेगा'),
'nc.local':('Your reminders stay on this device only.','आपके रिमाइंडर सिर्फ़ इसी डिवाइस में रहते हैं।'),
'nc.rule':('For tithi reminders the date is the day on which the tithi is at sunrise.','तिथि के रिमाइंडर में वह दिन लिया जाता है जिस दिन सूर्योदय के समय वह तिथि हो।'),
'nc.rahu.btn':('Remind before Rahu Kaal','राहुकाल से पहले याद दिलाएँ'),'nc.rahu.on':('Rahu Kaal reminder is on','राहुकाल की याद चालू है'),
'nd.follow':('Tell me when live','लाइव होने पर बताएँ'),'nd.following':('Following','फ़ॉलो कर रहे हैं'),
'nc.on':('On','चालू'),'nc.off':('Off','बंद'),
}
p='public/i18n.js'; s=open(p,encoding='utf-8').read()
def ins(s, lang_idx, marker_val):
    m='      "nav.darshan": "%s",\n'%marker_val
    assert m in s, marker_val
    block=''.join('      %s: %s,\n'%(json.dumps(k),json.dumps(v[lang_idx],ensure_ascii=False)) for k,v in S.items())
    start=s.index(m)+len(m)
    # remove any previous insertion
    old=re.compile(r'(      "(?:nt|ns|nm|nv|nc|sg|nd)\.[^"]+": .*\n)+')
    mm=old.match(s,start)
    if mm: s=s[:start]+s[mm.end():]
    return s[:start]+block+s[start:]
s=ins(s,0,'Live Darshan'); s=ins(s,1,'लाइव दर्शन')
open(p,'w',encoding='utf-8').write(s)
print(len(S),'keys')
