export type Lang = "en" | "ta";
export const LANG_KEY = "mlp-lang";

let current: Lang = "en";
const listeners = new Set<(l: Lang) => void>();

export function getLang(): Lang {
  return current;
}

/** Used by LangProvider while rendering. */
export function _setCurrent(l: Lang) {
  current = l;
}

export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function setLang(l: Lang) {
  current = l;
  try { localStorage.setItem(LANG_KEY, l); } catch {}
  listeners.forEach((fn) => fn(l));
}

/** Translate an English UI string. Unknown strings fall back to English. `{name}` placeholders are filled from vars. */
export function t(en: string, vars?: Record<string, string | number>): string {
  let s = current === "ta" ? (TA[en] ?? en) : en;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Locale for dates and numbers. */
export function locale(): string {
  return current === "ta" ? "ta-IN" : "en-IN";
}

const TA: Record<string, string> = {
  // Navigation
  "Today": "இன்று", "Planner": "திட்டம்", "Habits": "பழக்கங்கள்", "Goals": "இலக்குகள்", "Track": "கண்காணிப்பு", "Reports": "அறிக்கைகள்",
  "Main": "முதன்மை", "Profile": "சுயவிவரம்", "Language": "மொழி",
  // Common
  "Loading…": "ஏற்றுகிறது…", "Save": "சேமி", "Saved": "சேமிக்கப்பட்டது", "Saved ✓": "சேமிக்கப்பட்டது ✓", "Saving…": "சேமிக்கிறது…",
  "Add": "சேர்", "Delete": "நீக்கு", "Cancel": "ரத்து", "Back": "பின்", "Continue": "தொடர்க", "Skip": "தவிர்", "Optional": "விருப்பம்",
  "Could not save. Check your connection.": "சேமிக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.",
  "Previous day": "முந்தைய நாள்", "Next day": "அடுத்த நாள்", "Previous month": "முந்தைய மாதம்", "Next month": "அடுத்த மாதம்",
  "Previous period": "முந்தைய காலம்", "Next period": "அடுத்த காலம்", "Back to today": "இன்றைக்குத் திரும்பு",
  "Good morning": "காலை வணக்கம்", "Good afternoon": "மதிய வணக்கம்", "Good evening": "மாலை வணக்கம்",
  "high": "அதிகம்", "medium": "நடுத்தரம்", "low": "குறைவு", "Priority": "முன்னுரிமை",
  "day": "நாள்", "days": "நாட்கள்", "done": "முடிந்தது", "not done": "முடியவில்லை",
  // Login
  "Welcome back": "மீண்டும் வருக", "Create your account": "உங்கள் கணக்கை உருவாக்குங்கள்", "Reset your password": "கடவுச்சொல்லை மீட்டமைக்கவும்",
  "Your name": "உங்கள் பெயர்", "Email": "மின்னஞ்சல்", "Password": "கடவுச்சொல்",
  "Please wait…": "காத்திருக்கவும்…", "Log in": "உள்நுழை", "Create account": "கணக்கை உருவாக்கு", "Send reset link": "மீட்டமைப்பு இணைப்பை அனுப்பு",
  "New here? Create an account": "புதியவரா? கணக்கை உருவாக்குங்கள்", "Forgot password?": "கடவுச்சொல் மறந்துவிட்டதா?",
  "Already have an account? Log in": "ஏற்கனவே கணக்கு உள்ளதா? உள்நுழையுங்கள்",
  "Check your email to confirm your account, then log in.": "உங்கள் மின்னஞ்சலில் கணக்கை உறுதிசெய்து, பிறகு உள்நுழையுங்கள்.",
  "We sent a password reset link to your email.": "கடவுச்சொல் மீட்டமைப்பு இணைப்பை உங்கள் மின்னஞ்சலுக்கு அனுப்பியுள்ளோம்.",
  "Something went wrong. Please try again.": "ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.",
  "One-time ₹99 for lifetime access · Payment coming soon": "ஒருமுறை ₹99 · வாழ்நாள் அணுகல் · கட்டணம் விரைவில்",
  "Plan your life. Build better habits. Achieve more.": "வாழ்க்கையைத் திட்டமிடுங்கள். நல்ல பழக்கங்களை வளருங்கள். அதிகம் சாதியுங்கள்.",
  // Today
  "Today's productivity": "இன்றைய செயல்திறன்", "{a} of {b} tasks done": "{b}-ல் {a} பணிகள் முடிந்தன", "{a} of {b} habits checked": "{b}-ல் {a} பழக்கங்கள் முடிந்தன",
  "Add a task or a habit to get started": "தொடங்க ஒரு பணி அல்லது பழக்கத்தைச் சேர்க்கவும்",
  "Completed": "முடிந்தவை", "Pending": "நிலுவையில்", "Best streak": "சிறந்த தொடர்", "Today's tasks": "இன்றைய பணிகள்", "See all": "அனைத்தும்",
  "No tasks yet.": "இன்னும் பணிகள் இல்லை.", "Plan your day": "நாளைத் திட்டமிடுங்கள்", "Daily habits": "தினசரி பழக்கங்கள்", "Manage": "நிர்வகி",
  "No habits yet.": "இன்னும் பழக்கங்கள் இல்லை.", "Create one": "ஒன்றை உருவாக்குங்கள்", "Goal progress": "இலக்கு முன்னேற்றம்", "All goals": "அனைத்து இலக்குகள்",
  "No goals yet.": "இன்னும் இலக்குகள் இல்லை.", "Set your first goal": "முதல் இலக்கை அமையுங்கள்", "{n}-day streak": "{n} நாள் தொடர்",
  // Onboarding
  "Welcome! Pick your first habits": "வருக! உங்கள் முதல் பழக்கங்களைத் தேர்வு செய்யுங்கள்", "Welcome, {name}! Pick your first habits": "வருக, {name}! உங்கள் முதல் பழக்கங்களைத் தேர்வு செய்யுங்கள்",
  "Start small. You can add, change or remove habits any time.": "சிறிதாகத் தொடங்குங்கள். பழக்கங்களை எப்போது வேண்டுமானாலும் சேர்க்கலாம், மாற்றலாம், நீக்கலாம்.",
  "Continue with {n} habits": "{n} பழக்கங்களுடன் தொடர்க", "Continue with 1 habit": "1 பழக்கத்துடன் தொடர்க",
  "What is one big goal for this year?": "இந்த ஆண்டுக்கான உங்கள் ஒரு பெரிய இலக்கு என்ன?", "We'll track your progress on the Today screen.": "உங்கள் முன்னேற்றத்தை இன்று திரையில் காட்டுவோம்.",
  "Type your goal…": "உங்கள் இலக்கை எழுதுங்கள்…", "Yearly goal": "ஆண்டு இலக்கு",
  "Set a monthly spending budget": "மாதச் செலவு வரம்பை அமையுங்கள்", "Optional. It helps the Finance tracker show how much is left.": "விருப்பம். எவ்வளவு மீதம் உள்ளது என்று நிதிப் பகுதி காட்ட இது உதவும்.",
  "Monthly budget in rupees": "மாத வரம்பு (ரூபாய்)", "Setting up…": "அமைக்கிறது…", "Start planning": "திட்டமிடத் தொடங்குங்கள்", "Step {n} of 3": "படி {n} / 3",
  "Drink 8 glasses of water": "8 டம்ளர் தண்ணீர் குடி", "Walk 30 minutes": "30 நிமிடம் நடை", "Read 10 pages": "10 பக்கங்கள் வாசி",
  "Meditate 10 minutes": "10 நிமிடம் தியானம்", "Exercise": "உடற்பயிற்சி", "Sleep before 10:30 pm": "இரவு 10:30-க்கு முன் தூக்கம்",
  "Write 3 things I'm grateful for": "நன்றி சொல்ல 3 விஷயங்கள் எழுது", "No sugar after 7 pm": "இரவு 7-க்கு பின் இனிப்பு இல்லை",
  "Read 24 books in 2027": "2027-ல் 24 புத்தகங்கள் வாசிக்க", "Walk 2 million steps": "20 லட்சம் அடிகள் நடக்க", "Save ₹1,00,000": "₹1,00,000 சேமிக்க", "Learn a new skill": "புதிய திறன் கற்க",
  "glasses": "டம்ளர்",
  // Planner
  "Daily planner": "தினசரி திட்டம்", "New task": "புதிய பணி", "Add a task…": "பணியைச் சேர்க்கவும்…", "Time": "நேரம்", "Tasks": "பணிகள்",
  "{a} of {b} done": "{b}-ல் {a} முடிந்தது", "No tasks for this day.": "இந்த நாளுக்குப் பணிகள் இல்லை.", "Notes": "குறிப்புகள்",
  "Personal notes for this day…": "இந்த நாளுக்கான தனிப்பட்ட குறிப்புகள்…", "Task title": "பணியின் பெயர்", "Done: {x}": "முடிந்தது: {x}", "Delete {x}": "{x} நீக்கு",
  "Task completed": "பணி முடிந்தது", "All tasks done for the day. Well done!": "இன்றைய எல்லாப் பணிகளும் முடிந்தன. அருமை!",
  // Habits
  "+ New habit": "+ புதிய பழக்கம்", "Habit name": "பழக்கத்தின் பெயர்", "e.g. Read 20 pages": "எ.கா. 20 பக்கங்கள் வாசி", "Daily target": "தினசரி இலக்கு",
  "Unit (optional)": "அலகு (விருப்பம்)", "glasses, pages…": "டம்ளர், பக்கங்கள்…", "Save habit": "பழக்கத்தைச் சேமி",
  "No habits yet. Tap “New habit” to create your first one.": "இன்னும் பழக்கங்கள் இல்லை. முதல் பழக்கத்தை உருவாக்க “புதிய பழக்கம்” அழுத்துங்கள்.",
  "{n}-day streak · target {x}": "{n} நாள் தொடர் · இலக்கு {x}", "HABIT CALENDAR": "பழக்க நாட்காட்டி", "{n} days": "{n} நாட்கள்",
  "Tap a past day to fix a missed check-in.": "தவறிய நாளைச் சரிசெய்ய அந்த நாளைத் தொடுங்கள்.",
  "Current streak": "தற்போதைய தொடர்", "Longest streak": "நீண்ட தொடர்", "This month": "இந்த மாதம்", "Remove “{x}”": "“{x}” நீக்கு",
  "Mark {x} done": "{x} முடிந்தது", "Mark {x} not done": "{x} முடியவில்லை", "Decrease {x}": "{x} குறை", "Increase {x}": "{x} கூட்டு",
  "{x} done · {n}-day streak!": "{x} முடிந்தது · {n} நாள் தொடர்!", "{x} done. Great start!": "{x} முடிந்தது. நல்ல தொடக்கம்!",
  // Goals
  "Yearly": "ஆண்டு", "Monthly": "மாதம்", "Weekly": "வாரம்", "Daily": "தினம்",
  "Add a yearly goal…": "ஆண்டு இலக்கைச் சேர்க்கவும்…", "Add a monthly goal…": "மாத இலக்கைச் சேர்க்கவும்…", "Add a weekly goal…": "வார இலக்கைச் சேர்க்கவும்…", "Add a daily goal…": "தினசரி இலக்கைச் சேர்க்கவும்…",
  "New goal": "புதிய இலக்கு", "{a} of {b} completed": "{b}-ல் {a} முடிந்தன", "No goals here yet.": "இங்கு இன்னும் இலக்குகள் இல்லை.",
  "Done ✓": "முடிந்தது ✓", "Mark done": "முடிந்ததாகக் குறி", "year": "ஆண்டு", "month": "மாதம்", "week": "வாரம்",
  // Track
  "Health": "ஆரோக்கியம்", "Growth": "வளர்ச்சி", "Finance": "நிதி",
  "Water (glasses)": "தண்ணீர் (டம்ளர்)", "Water goal": "தண்ணீர் இலக்கு", "Goal: {n} glasses a day": "இலக்கு: நாளொன்றுக்கு {n} டம்ளர்",
  "Walking": "நடை", "steps": "அடிகள்", "Workout": "உடற்பயிற்சி", "min": "நிமி", "Workout type": "பயிற்சி வகை", "Yoga, gym, cycling…": "யோகா, ஜிம், சைக்கிள்…",
  "Sleep": "தூக்கம்", "hours": "மணி", "Meditation": "தியானம்", "Healthy meals": "ஆரோக்கிய உணவுகள்", "What did you eat?": "என்ன சாப்பிட்டீர்கள்?",
  "e.g. idli, fruits, salad": "எ.கா. இட்லி, பழங்கள், சாலட்",
  "Reading": "வாசிப்பு", "Pages read": "வாசித்த பக்கங்கள்", "pages": "பக்கங்கள்", "Book": "புத்தகம்", "Book title": "புத்தகத்தின் பெயர்",
  "Learning": "கற்றல்", "Time spent": "செலவிட்ட நேரம்", "Topic": "தலைப்பு", "What did you learn?": "என்ன கற்றீர்கள்?",
  "Skill practice": "திறன் பயிற்சி", "Practice time": "பயிற்சி நேரம்", "Skill": "திறன்", "Guitar, coding, speaking…": "கிட்டார், கோடிங், பேச்சு…",
  "Gratitude journal": "நன்றி நாட்குறிப்பு", "3 things I'm grateful for today…": "இன்று நன்றி சொல்ல 3 விஷயங்கள்…",
  "Daily reflection": "தினசரி சிந்தனை", "What went well? What can I improve tomorrow?": "எது நன்றாக நடந்தது? நாளை எதை மேம்படுத்தலாம்?",
  "Add expense": "செலவைச் சேர்", "Amount (₹)": "தொகை (₹)", "Category": "வகை", "Date": "தேதி", "Note": "குறிப்பு",
  "Monthly summary": "மாதச் சுருக்கம்", "Budget used": "பயன்படுத்திய வரம்பு", "{x} over budget": "வரம்பை விட {x} அதிகம்", "{x} left this month": "இந்த மாதம் {x} மீதம்",
  "Monthly budget (₹)": "மாத வரம்பு (₹)", "e.g. 20000": "எ.கா. 20000", "Expenses": "செலவுகள்", "No expenses this month.": "இந்த மாதம் செலவுகள் இல்லை.",
  "Savings goals": "சேமிப்பு இலக்குகள்", "Add ₹": "₹ சேர்", "New goal, e.g. Emergency fund": "புதிய இலக்கு, எ.கா. அவசர நிதி", "Target ₹": "இலக்கு ₹",
  "Savings goal name": "சேமிப்பு இலக்கின் பெயர்", "Target amount": "இலக்குத் தொகை", "{a} of {b}": "{b}-ல் {a}",
  "Food": "உணவு", "Groceries": "மளிகை", "Bills": "கட்டணங்கள்", "Transport": "போக்குவரத்து", "Shopping": "ஷாப்பிங்", "Education": "கல்வி",
  "Entertainment": "பொழுதுபோக்கு", "Family": "குடும்பம்", "Other": "மற்றவை",
  // Reports
  "Tasks completed": "முடிந்த பணிகள்", "Done": "முடிந்தது", "Habit completion": "பழக்க நிறைவு", "Goal achievement": "இலக்கு சாதனை",
  "achieved · avg {n}%": "அடைந்தவை · சராசரி {n}%", "Goals show their current progress.": "இலக்குகள் தற்போதைய முன்னேற்றத்தைக் காட்டுகின்றன.",
  "Health & growth": "ஆரோக்கியம் & வளர்ச்சி", "Nothing tracked in this period yet.": "இந்தக் காலத்தில் இன்னும் எதுவும் பதிவு இல்லை.",
  "glasses water / day": "டம்ளர் தண்ணீர் / நாள்", "steps / day": "அடிகள் / நாள்", "sleep / night": "தூக்கம் / இரவு", "workout total": "மொத்த உடற்பயிற்சி",
  "meditation total": "மொத்த தியானம்", "pages read": "வாசித்த பக்கங்கள்", "learning + skills": "கற்றல் + திறன்", "gratitude entries": "நன்றிப் பதிவுகள்",
  "Averages over {n} logged days.": "பதிவான {n} நாட்களின் சராசரி.", "Spending": "செலவு", "No expenses in this period.": "இந்தக் காலத்தில் செலவுகள் இல்லை.",
  // Reminders
  "Reminders": "நினைவூட்டல்கள்", "Get a gentle nudge to plan your day and finish your habits.": "நாளைத் திட்டமிடவும் பழக்கங்களை முடிக்கவும் ஒரு சிறிய நினைவூட்டல்.",
  "Turn on reminders": "நினைவூட்டல்களை இயக்கு", "Morning: plan your day": "காலை: நாளைத் திட்டமிடுங்கள்", "Evening: habit check-in": "மாலை: பழக்கச் சரிபார்ப்பு",
  "Send a test": "சோதனை அனுப்பு", "Test sent. It should arrive in a few seconds.": "சோதனை அனுப்பப்பட்டது. சில விநாடிகளில் வரும்.",
  "Turn off on this device": "இந்தச் சாதனத்தில் நிறுத்து", "Reminders are on for this device.": "இந்தச் சாதனத்தில் நினைவூட்டல்கள் இயங்குகின்றன.",
  "Notifications are blocked. Allow them for this site in your browser settings, then try again.": "அறிவிப்புகள் தடுக்கப்பட்டுள்ளன. Browser settings-ல் இந்தத் தளத்துக்கு அனுமதி கொடுத்து மீண்டும் முயலுங்கள்.",
  "On iPhone, first add this app to your Home Screen (Share → Add to Home Screen), then open it from there to turn on reminders.": "iPhone-ல் முதலில் இந்த ஆப்பை Home Screen-ல் சேர்க்கவும் (Share → Add to Home Screen). பிறகு அங்கிருந்து திறந்து நினைவூட்டல்களை இயக்கவும்.",
  "This browser does not support reminders. Try Chrome on Android or a computer.": "இந்த browser நினைவூட்டல்களை ஆதரிக்கவில்லை. Android அல்லது கணினியில் Chrome பயன்படுத்துங்கள்.",
  "Could not turn on reminders. Please try again.": "நினைவூட்டல்களை இயக்க முடியவில்லை. மீண்டும் முயலுங்கள்.",
  "Never miss a day": "ஒரு நாளையும் தவறவிடாதீர்கள்", "Get a reminder each morning and evening.": "ஒவ்வொரு காலையும் மாலையும் நினைவூட்டல் பெறுங்கள்.",
  "Turn on": "இயக்கு", "Not now": "இப்போது வேண்டாம்",
  "You're offline. Showing your last saved data. Changes will not save until you reconnect.": "இணைய இணைப்பு இல்லை. கடைசியாகச் சேமித்த தரவு காட்டப்படுகிறது. இணைப்பு வந்ததும்தான் மாற்றங்கள் சேமிக்கப்படும்.",
  "Appearance": "தோற்றம்", "Auto": "தானியங்கி", "Light": "வெளிர்", "Dark": "இருள்",
  // Simpler app
  "More": "மேலும்", "Settings": "அமைப்புகள்", "Yearly, monthly, weekly and daily goals": "ஆண்டு, மாத, வார, தினசரி இலக்குகள்",
  "Plan other days and write notes": "மற்ற நாட்களைத் திட்டமிடுங்கள், குறிப்புகள் எழுதுங்கள்", "See your week and month at a glance": "உங்கள் வாரம், மாதம் ஒரே பார்வையில்",
  "Language, dark mode, reminders, account": "மொழி, இருள் தோற்றம், நினைவூட்டல்கள், கணக்கு",
  "Add a task for today…": "இன்றைக்கு ஒரு பணியைச் சேர்க்கவும்…", "Today's checklist": "இன்றைய பட்டியல்", "Daily habit": "தினசரி பழக்கம்",
  "Nothing here yet. Type a task above, or add a daily habit.": "இங்கு இன்னும் எதுவும் இல்லை. மேலே ஒரு பணியை எழுதுங்கள், அல்லது ஒரு தினசரி பழக்கத்தைச் சேர்க்கவும்.",
  "+ Add more": "+ மேலும் சேர்", "Show less": "குறைவாகக் காட்டு", "Workout, meditation, food": "உடற்பயிற்சி, தியானம், உணவு",
  "Book, learning, skills, reflection": "புத்தகம், கற்றல், திறன்கள், சிந்தனை",
  "Type the amount, then tap a category.": "தொகையை எழுதி, ஒரு வகையைத் தொடுங்கள்.", "+ Add note or change date": "+ குறிப்பு சேர் அல்லது தேதியை மாற்று",
  "Added {x} · {c}": "சேர்க்கப்பட்டது {x} · {c}", "Step {n} of 2": "படி {n} / 2",
  "Continue with Google": "Google மூலம் தொடர்க", "or use email": "அல்லது மின்னஞ்சல்",
  "Google sign-in is not available yet. Please use email for now.": "Google உள்நுழைவு இன்னும் தயாராகவில்லை. இப்போதைக்கு மின்னஞ்சல் பயன்படுத்துங்கள்.",
  // Redesign
  "Home": "முகப்பு",
  "Plan": "திட்டம்",
  "Water, walking, sleep, reading, gratitude": "தண்ணீர், நடை, தூக்கம், வாசிப்பு, நன்றி",
  "Goals done": "முடிந்த இலக்குகள்",
  "Today's progress": "இன்றைய முன்னேற்றம்",
  "All done! 🎉": "எல்லாம் முடிந்தது! 🎉",
  "Start with one small habit, like drinking water.": "தண்ணீர் குடிப்பது போன்ற ஒரு சிறிய பழக்கத்துடன் தொடங்குங்கள்.",
  "Type a task in the box above and tap +.": "மேலே உள்ள box-ல் ஒரு பணியை எழுதி + அழுத்துங்கள்.",
  "New habit": "புதிய பழக்கம்",
  "Remove this habit?": "இந்தப் பழக்கத்தை நீக்கவா?",
  "Remove": "நீக்கு",
  "“{x}” will be hidden. Your past check-ins are kept.": "“{x}” மறைக்கப்படும். பழைய பதிவுகள் அப்படியே இருக்கும்.",
  "Delete this task?": "இந்தப் பணியை நீக்கவா?",
  "Delete this goal?": "இந்த இலக்கை நீக்கவா?",
  "Delete this expense?": "இந்தச் செலவை நீக்கவா?",
  "Delete this savings goal?": "இந்தச் சேமிப்பு இலக்கை நீக்கவா?",
  "Log out?": "வெளியேறவா?",
  "You can log back in any time. Your data stays safe.": "எப்போது வேண்டுமானாலும் மீண்டும் உள்நுழையலாம். உங்கள் தரவு பாதுகாப்பாக இருக்கும்.",
  "Calendar": "நாட்காட்டி",
  "Week": "வாரம்",
  "Month": "மாதம்",
  "Previous": "முந்தையது",
  "Next": "அடுத்தது",
  "Add one above. Tap a day on the calendar to plan ahead.": "மேலே ஒன்றைச் சேர்க்கவும். முன்கூட்டியே திட்டமிட நாட்காட்டியில் ஒரு நாளைத் தொடுங்கள்.",
  "Spent this month": "இந்த மாதச் செலவு",
  "Budget": "வரம்பு",
  "Where it went": "எங்கே செலவானது",
  "Write one goal above. Small and clear works best.": "மேலே ஒரு இலக்கை எழுதுங்கள். சிறிய, தெளிவான இலக்கு சிறந்தது.",
  "Sign up": "பதிவு செய்",
  "Small steps every day add up to big results.": "தினமும் சிறு அடிகள், பெரிய வெற்றியாக மாறும்.",
  "Done is better than perfect.": "முழுமையை விட முடிப்பதே மேல்.",
  "You don't have to be great to start, but you have to start to be great.": "தொடங்க சிறந்தவராக இருக்கத் தேவையில்லை; சிறந்தவராக ஆகத் தொடங்கியே ஆக வேண்டும்.",
  "Focus on progress, not perfection.": "முழுமையில் அல்ல, முன்னேற்றத்தில் கவனம் செலுத்துங்கள்.",
  "One good habit can change your whole day.": "ஒரு நல்ல பழக்கம் உங்கள் முழு நாளையும் மாற்றும்.",
  "Discipline is choosing what you want most over what you want now.": "இப்போது வேண்டியதை விட, அதிகம் வேண்டியதைத் தேர்வு செய்வதே ஒழுக்கம்.",
  "Your future is created by what you do today.": "இன்று நீங்கள் செய்வதே உங்கள் எதிர்காலத்தை உருவாக்குகிறது.",
  "Be proud of how far you have come.": "எவ்வளவு தூரம் வந்துள்ளீர்கள் என்று பெருமைப்படுங்கள்.",
  "Start where you are. Use what you have. Do what you can.": "இருக்கும் இடத்திலிருந்து தொடங்குங்கள். உள்ளதைப் பயன்படுத்துங்கள். முடிந்ததைச் செய்யுங்கள்.",
  "A little progress each day is still progress.": "தினமும் கொஞ்சம் முன்னேற்றமும் முன்னேற்றமே.",
  // Flexibility (edit, repeat, income, categories)
  "+ Repeat / reminder": "+ மீண்டும் / நினைவூட்டல்", "+1 week": "+1 வாரம்", "1 hour before": "1 மணி நேரம் முன்", "10 min before": "10 நிமி. முன்",
  "30 min before": "30 நிமி. முன்", "Add category": "வகையைச் சேர்", "Add income": "வருமானம் சேர்", "All categories": "எல்லா வகைகளும்",
  "At start": "தொடங்கும் நேரத்தில்", "Business": "தொழில்", "Category name": "வகையின் பெயர்", "Close": "மூடு", "Edit": "திருத்து",
  "Edit expense": "செலவைத் திருத்து", "Edit goal": "இலக்கைத் திருத்து", "Edit habit": "பழக்கத்தைத் திருத்து", "Edit income": "வருமானத்தைத் திருத்து",
  "Edit savings goal": "சேமிப்பு இலக்கைத் திருத்து", "Edit task": "பணியைத் திருத்து", "Edit {x}": "{x} திருத்து", "Every day": "தினமும்",
  "Every month": "மாதந்தோறும்", "Every week": "வாரந்தோறும்", "Expense deleted": "செலவு நீக்கப்பட்டது", "From": "எதிலிருந்து", "Gift": "பரிசு",
  "Goal": "இலக்கு", "Goal deleted": "இலக்கு நீக்கப்பட்டது", "Habit removed": "பழக்கம் நீக்கப்பட்டது", "Hide": "மறை", "Icon": "சின்னம்",
  "Income": "வருமானம்", "Income added": "வருமானம் சேர்க்கப்பட்டது", "Income deleted": "வருமானம் நீக்கப்பட்டது", "Left": "மீதம்",
  "Move all to today": "அனைத்தும் இன்றைக்கு", "Move down": "கீழே நகர்த்து", "Move up": "மேலே நகர்த்து", "Moved to today": "இன்றைக்கு மாற்றப்பட்டது",
  "My categories": "என் வகைகள்", "No habits planned for today.": "இன்று திட்டமிட்ட பழக்கம் இல்லை.", "No reminder": "நினைவூட்டல் வேண்டாம்",
  "No time": "நேரம் இல்லை", "Nothing found.": "எதுவும் கிடைக்கவில்லை.", "Once": "ஒருமுறை", "Overspent": "கூடுதல் செலவு", "Period": "காலம்",
  "Reminder": "நினைவூட்டல்", "Removing a category keeps your old expenses.": "வகையை நீக்கினாலும் பழைய செலவுகள் அப்படியே இருக்கும்.",
  "Rent": "வாடகை", "Repeat": "மீண்டும்", "Rest day": "ஓய்வு நாள்", "Salary": "சம்பளம்", "Saved so far ₹": "இதுவரை சேமித்தது ₹",
  "Savings goal deleted": "சேமிப்பு இலக்கு நீக்கப்பட்டது", "Search": "தேடு", "Search expenses": "செலவுகளைத் தேடு", "Search tasks": "பணிகளைத் தேடு",
  "See": "பார்", "Set a time to get a reminder.": "நினைவூட்டல் பெற நேரத்தை அமைக்கவும்.", "Task deleted": "பணி நீக்கப்பட்டது",
  "That category already exists.": "இந்த வகை ஏற்கனவே உள்ளது.", "To": "வரை", "Tomorrow": "நாளை", "Type a word, e.g. doctor": "ஒரு சொல்லை எழுதுங்கள், உதா. டாக்டர்",
  "Type a word, e.g. petrol": "ஒரு சொல்லை எழுதுங்கள், உதா. பெட்ரோல்", "Undo": "திரும்பப் பெறு", "Which days?": "எந்த நாட்கள்?",
  "e.g. Freelance work": "உதா. பகுதிநேர வேலை", "e.g. Petrol, School fees": "உதா. பெட்ரோல், பள்ளிக் கட்டணம்", "{n} expenses": "{n} செலவுகள்",
  "{n} habits are set for other days.": "{n} பழக்கங்கள் மற்ற நாட்களுக்கு அமைக்கப்பட்டுள்ளன.",
  "{n} unfinished tasks from earlier days": "முந்தைய நாட்களில் முடிக்காத {n} பணிகள்",
  // Focus, timeline, routines
  "+ Duration / repeat / reminder": "+ நேர அளவு / மீண்டும் / நினைவூட்டல்", "Add a task at {x}": "{x} மணிக்கு பணி சேர்", "Add {n} habits": "{n} பழக்கங்களைச் சேர்",
  "After I… (optional)": "இதைச் செய்த பிறகு… (விருப்பம்)", "Afternoon": "மதியம்", "All your tasks are in the top 3.": "எல்லா பணிகளும் முக்கிய 3-ல் உள்ளன.",
  "Any time": "எந்த நேரமும்", "Break": "ஓய்வு", "Break over. Ready for the next round?": "ஓய்வு முடிந்தது. அடுத்த சுற்றுக்கு தயாரா?", "Calm mind": "அமைதியான மனம்",
  "Drink a glass of water": "ஒரு டம்ளர் தண்ணீர் குடி", "Eat one fruit": "ஒரு பழம் சாப்பிடு", "Evening": "மாலை", "Focus": "கவனம்",
  "Focus done! Take a 5 minute break.": "கவன நேரம் முடிந்தது! 5 நிமிடம் ஓய்வெடுங்கள்.", "Focus time": "கவன நேரம்", "Focus timer": "கவன டைமர்",
  "Focused on this task: {n} min": "இந்தப் பணியில் கவனம்: {n} நிமி.", "How long?": "எவ்வளவு நேரம்?", "I drink water": "தண்ணீர் குடித்த",
  "I get into bed": "படுக்கைக்குச் சென்ற", "I wake up": "எழுந்த",
  "Keep this screen open. Put your phone face down and do only this one thing.": "இந்தத் திரையைத் திறந்தே வையுங்கள். போனைக் கவிழ்த்து வைத்து இந்த ஒரு வேலையை மட்டும் செய்யுங்கள்.",
  "Learn a little every day.": "தினமும் கொஞ்சம் கற்றுக்கொள்ளுங்கள்.", "Learn something new for 20 minutes": "20 நிமிடம் புதிதாக ஒன்று கற்றுக்கொள்",
  "Less stress, better focus.": "குறைந்த மன அழுத்தம், அதிக கவனம்.", "List": "பட்டியல்", "Meditate 5 minutes": "5 நிமிடம் தியானம்",
  "Missed last time. Don't miss twice!": "கடந்த முறை விட்டுவிட்டீர்கள். இருமுறை விடாதீர்கள்!", "Morning": "காலை", "Morning routine": "காலை வழக்கம்",
  "No phone for the first 30 minutes": "எழுந்ததும் 30 நிமிடம் போன் வேண்டாம்", "No time set": "நேரம் அமைக்காதவை", "One of today's top 3": "இன்றைய முக்கிய 3-ல் ஒன்று",
  "Only 3 top tasks a day. Unstar one first.": "ஒரு நாளில் 3 முக்கிய பணிகள் மட்டும். முதலில் ஒன்றின் ⭐-ஐ நீக்குங்கள்.", "Pause": "நிறுத்து", "Pick from ready packs": "தயார் பொதிகளிலிருந்து தேர்வு செய்",
  "Planned: {h} · Tap an empty hour to add a task there.": "திட்டமிட்டது: {h} · காலி நேரத்தைத் தட்டி பணி சேர்க்கலாம்.", "Ready habit packs": "தயார் பழக்கப் பொதிகள்",
  "Resume": "தொடர்", "Revise today's notes": "இன்றைய குறிப்புகளைத் திருப்பிப் பார்", "Sleep by 10:30 pm": "இரவு 10:30-க்குள் தூங்கு",
  "Small daily steps for a fit body.": "ஆரோக்கியமான உடலுக்கு தினசரி சிறு அடிகள்.", "Start 25 min focus": "25 நிமி. கவனம் தொடங்கு",
  "Start small. You can change any habit later.": "சிறியதாகத் தொடங்குங்கள். எந்தப் பழக்கத்தையும் பிறகு மாற்றலாம்.", "Start the day calm and fresh.": "நாளை அமைதியாகவும் புத்துணர்வுடனும் தொடங்குங்கள்.",
  "Stop": "முடி", "Stretch for 5 minutes": "5 நிமிடம் உடலை நீட்டி மடக்கு", "Study & growth": "படிப்பு & வளர்ச்சி",
  "Tap ☆ on up to 3 tasks that matter most today. Do the hardest one first.": "இன்று மிக முக்கியமான 3 பணிகளில் ☆ தட்டுங்கள். கடினமானதை முதலில் செய்யுங்கள்.",
  "Tie the new habit to something you already do every day.": "தினமும் ஏற்கனவே செய்யும் ஒன்றுடன் புதிய பழக்கத்தை இணையுங்கள்.", "Timeline": "நேர அட்டவணை",
  "Today's top 3": "இன்றைய முக்கிய 3", "Top 3: {x}": "முக்கிய 3: {x}", "View": "பார்வை", "Wake up by 6 am": "காலை 6 மணிக்குள் எழு",
  "Walk 20 minutes": "20 நிமிடம் நட", "When?": "எப்போது?", "Write a short journal": "சிறு நாட்குறிப்பு எழுது", "after {x}": "{x} பிறகு",
  "dinner": "இரவு உணவுக்குப்", "e.g. brush my teeth": "உதா. பல் துலக்கிய", "now": "இப்போது",
  // Look & important dates
  "A bit short": "கொஞ்சம் குறைவு", "Add a glass of water": "ஒரு டம்ளர் தண்ணீர் சேர்", "Add birthdays, anniversaries, trips and exams. We'll remind you.": "பிறந்தநாள், திருமணநாள், பயணம், தேர்வுகளைச் சேர்க்கவும். நாங்கள் நினைவூட்டுவோம்.",
  "Add important date": "முக்கிய நாள் சேர்", "Amazing! Everything done today.": "அருமை! இன்றைய எல்லாம் முடிந்தது.", "Anniversary": "திருமணநாள்", "Birthday": "பிறந்தநாள்",
  "Colour": "நிறம்", "DONE": "முடிந்தது", "Daily tasks": "தினசரி பணிகள்", "Date deleted": "நாள் நீக்கப்பட்டது", "Day score": "இன்றைய மதிப்பெண்",
  "Edit date": "நாளைத் திருத்து", "Event": "நிகழ்ச்சி", "Every year": "ஒவ்வொரு வருடமும்", "Exam": "தேர்வு", "Good": "நன்று", "Hydrated": "போதுமான நீர்",
  "Important dates": "முக்கிய நாட்கள்", "Last {n} weeks": "கடந்த {n} வாரங்கள்", "MARK DONE": "முடிந்தது என குறி", "No important dates yet.": "இன்னும் முக்கிய நாட்கள் இல்லை.",
  "Remind me the day before and on the day": "முந்தைய நாளும் அன்றும் நினைவூட்டு", "TAP +1": "+1 தட்டு", "Tap to log": "பதிவு செய்ய தட்டு", "Title": "தலைப்பு",
  "To (optional)": "வரை (விருப்பம்)", "Today!": "இன்று!", "Trip": "பயணம்", "Water": "தண்ணீர்", "What is it?": "என்ன நாள்?",
  "e.g. Amma's birthday, Trip to Ooty": "உதா. அம்மா பிறந்தநாள், ஊட்டி பயணம்", "in {n} days": "{n} நாளில்", "this week": "இந்த வாரம்",
  // Health rings & trends
  "Average": "சராசரி", "Best day": "சிறந்த நாள்", "Daily goal": "தினசரி இலக்கு", "Exact amount": "சரியான அளவு", "Goal reached": "இலக்கை அடைந்தது",
  "Green line = your daily goal": "பச்சைக் கோடு = உங்கள் தினசரி இலக்கு", "Metric": "அளவீடு", "Trends": "போக்குகள்", "goal": "இலக்கு", "meals": "உணவுகள்",
  "optional": "விருப்பம்", "{a} of {b} goals reached": "{b}-ல் {a} இலக்குகள் அடைந்தன",
  "Aa": "அ",
  "Text size": "எழுத்து அளவு",
  "Normal": "சாதாரணம்",
  "Large": "பெரியது",
  "Extra large": "மிகப் பெரியது",
  // Profile
  "Signed in as": "உள்நுழைந்தவர்", "New password": "புதிய கடவுச்சொல்", "Change password": "கடவுச்சொல்லை மாற்று", "Password updated.": "கடவுச்சொல் மாற்றப்பட்டது.",
  "Log out": "வெளியேறு",
  // Welcome
  "2027 – MY LIFE PLANNER": "2027 – என் வாழ்க்கைத் திட்டம்",
  "Your day, your habits, your goals, your health and your money, together in one simple app.": "உங்கள் நாள், பழக்கங்கள், இலக்குகள், ஆரோக்கியம், பணம் எல்லாம் ஒரே எளிய ஆப்பில்.",
  "Get started": "தொடங்குங்கள்", "I already have an account": "எனக்கு ஏற்கனவே கணக்கு உள்ளது",
  "₹99 once · lifetime access · works on phone and computer": "ஒருமுறை ₹99 · வாழ்நாள் அணுகல் · போனிலும் கணினியிலும்",
  "Everything you need, nothing you don't": "தேவையானது எல்லாம், தேவையற்றது எதுவும் இல்லை",
  "Six simple trackers that work together on one Today screen.": "ஒரே இன்று திரையில் இணைந்து செயல்படும் 6 எளிய பகுதிகள்.",
  "Habit tracker": "பழக்கக் கண்காணிப்பு", "Health & fitness": "ஆரோக்கியம் & உடற்தகுதி", "Personal growth": "தனிப்பட்ட வளர்ச்சி", "Money": "பணம்",
  "To-dos with priorities, a time for each task and notes for the day.": "முன்னுரிமையுடன் பணிகள், ஒவ்வொன்றுக்கும் நேரம், அன்றைய குறிப்புகள்.",
  "Unlimited habits, one-tap check-ins, streaks and a monthly calendar.": "வரம்பற்ற பழக்கங்கள், ஒரே தொடுதலில் பதிவு, தொடர்கள், மாத நாட்காட்டி.",
  "Yearly, monthly, weekly and daily goals with progress you can see.": "ஆண்டு, மாத, வார, தினசரி இலக்குகள் மற்றும் தெளிவான முன்னேற்றம்.",
  "Water, walking, workouts, sleep, meditation and healthy food.": "தண்ணீர், நடை, உடற்பயிற்சி, தூக்கம், தியானம், ஆரோக்கிய உணவு.",
  "Reading, learning, skills, a gratitude journal and daily reflection.": "வாசிப்பு, கற்றல், திறன்கள், நன்றி நாட்குறிப்பு, தினசரி சிந்தனை.",
  "Daily expenses, a monthly budget, savings goals and a clear summary.": "தினசரி செலவுகள், மாத வரம்பு, சேமிப்பு இலக்குகள், தெளிவான சுருக்கம்.",
  "Private by design": "முழுமையான தனியுரிமை", "Only you can see your data. It is protected in the database itself.": "உங்கள் தரவை நீங்கள் மட்டுமே பார்க்க முடியும். அது database-லேயே பாதுகாக்கப்படுகிறது.",
  "See your progress": "முன்னேற்றத்தைப் பாருங்கள்", "Streaks, weekly and monthly reports show how far you have come.": "தொடர்கள், வார & மாத அறிக்கைகள் நீங்கள் எவ்வளவு முன்னேறியுள்ளீர்கள் என்று காட்டும்.",
  "Install like an app": "ஆப் போல நிறுவுங்கள்", "Add it to your home screen. No app store needed.": "முகப்புத் திரையில் சேர்க்கலாம். App store தேவையில்லை.",
  "ONE SIMPLE PRICE": "ஒரே எளிய விலை", "One-time payment. Lifetime access. No subscription.": "ஒருமுறை கட்டணம். வாழ்நாள் அணுகல். மாதச் சந்தா இல்லை.",
  "7-day money-back guarantee": "7 நாள் பணம் திருப்பி உத்தரவாதம்",
};
