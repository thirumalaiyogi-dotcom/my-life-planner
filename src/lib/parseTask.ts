/**
 * Reads a day and a time out of what the person typed, in English or Tamil, e.g.
 *   "நாளை 5 மணிக்கு Tuition" → tomorrow, 17:00, "Tuition"
 *   "Maths test tomorrow 10am" → tomorrow, 10:00, "Maths test"
 * A bare number ("Read 20 pages") is never taken as a time: it needs மணி, am/pm, or hh:mm.
 */
export type Parsed = { title: string; day: "today" | "tomorrow" | null; time: string | null };

const TOMORROW = /(^|\s)(நாளைக்கு|நாளை|tomorrow|tmrw)(?=\s|$)/i;
const TODAY = /(^|\s)(இன்றைக்கு|இன்று|இன்னைக்கு|today|tonight)(?=\s|$)/i;
const PART = "(காலை|மதியம்|மாலை|சாயங்காலம்|இரவு|ராத்திரி|morning|evening|night)?";
const TIME = new RegExp(
  `(^|\\s)(?:at\\s+)?${PART}\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|a\\.m\\.|p\\.m\\.|மணிக்கு|மணி|o'?clock)?(?=\\s|$)`, "i");

export function parseTask(raw: string): Parsed {
  let s = ` ${raw} `;
  let day: Parsed["day"] = null;
  if (TOMORROW.test(s)) { day = "tomorrow"; s = s.replace(TOMORROW, " "); }
  else if (TODAY.test(s)) { day = "today"; s = s.replace(TODAY, " "); }

  let time: string | null = null;
  const m = s.match(TIME);
  if (m) {
    const [whole, , part, hh, mm, suf] = m;
    // Only a real time: needs a suffix, minutes, or a part of day.
    if (suf || mm || part) {
      let h = Number(hh);
      const min = mm ? Number(mm) : 0;
      const p = (part ?? "").toLowerCase(), x = (suf ?? "").toLowerCase();
      if (h <= 23 && min <= 59) {
        if (/pm|p\.m\./.test(x) || /மாலை|சாயங்காலம்|இரவு|ராத்திரி|evening|night/.test(p) || (/மதியம்/.test(p) && h < 12)) { if (h < 12) h += 12; }
        else if (/am|a\.m\./.test(x) || /காலை|morning/.test(p)) { if (h === 12) h = 0; }
        else if (h >= 1 && h <= 7) h += 12; // "5 மணி" with nothing else most likely means 5 in the evening
        time = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
        s = s.replace(whole, " ");
      }
    }
  }
  const title = s.replace(/\s+/g, " ").trim().replace(/^(at|by|on)\s+|\s+(at|by|on)$/i, "");
  return { title: title || raw.trim(), day, time };
}
