// The 4-week Instagram plan: one entry per day, in posting order.
// [day label, training, shoot or prep, post (null = rest day, nothing to post), caption idea]
const ROWS = [
  ["Mon", "Rest", "Write intro script. Film 60-sec intro at home (vertical, window light). Edit tonight in CapCut.", null, "Week 1: Launch"],
  ["Tue", "Chest + Shoulders", "3-4 clips: warm-up set, heaviest working set, one form cue, 5-sec gym B-roll.", "Intro video", "Hi, I'm Prithvi. Here's what this channel is about and what I'm building in 2027."],
  ["Wed", "Back", "Pull-up, row and lat pulldown clips plus one selfie clip between sets.", "Chest and shoulders in 30 sec", "Full chest and shoulder day in 30 seconds."],
  ["Thu", "Arms", "Curl and triceps superset clips, close-up of the pump.", "Back day highlights", "3 exercises for a wider back."],
  ["Fri", "Legs", "Squat or leg press clips plus one leg-day-face selfie.", "Arm day superset", "The 2 arm exercises I never skip."],
  ["Sat", "Chest + Shoulders", "30-sec talking-head clip: 3 chest mistakes (film between sets) plus normal clips.", "Leg day clip", "Leg day: no more skipping."],
  ["Sun", "Back", "Back clips plus a short end-of-week selfie (Week 1 done).", "3 chest mistakes (talking head)", "Stop doing this on bench press."],
  ["Mon", "Rest", "Batch-edit this week's clips, write captions, schedule posts.", null, "Week 2: Form fixes"],
  ["Tue", "Chest + Shoulders", "Incline press and lateral raise clips from the side angle.", "Week 1 recap", "Week 1 of my gym channel: what I learned."],
  ["Wed", "Back", "Row form clips: wrong vs right, same angle.", "Incline press: do this, not that", "This one tweak fixes your incline press."],
  ["Thu", "Arms", "Strict vs cheating curl clips (split screen) plus a 30-sec talking clip on 2027 gym goals.", "Row form fix", "Your rows feel light because of this."],
  ["Fri", "Legs", "Squat depth clip, side angle.", "My 2027 gym goals (talking head)", "New year, real targets: here are my 2027 gym goals."],
  ["Sat", "Chest + Shoulders", "Talking-head clip: myth that chest needs 20 sets a week.", "Strict vs cheating curls", "Ego curls vs strict curls: see the difference."],
  ["Sun", "Back", "Back clips plus end-of-week selfie.", "Squat depth fix", "Are you really hitting depth?"],
  ["Mon", "Rest", "Batch-edit, schedule posts, script the day-in-my-life vlog.", null, "Week 3: Vlogs and lifestyle"],
  ["Tue", "Chest + Shoulders", "Vlog clips all day: breakfast, office walk-out, gym entry, chest session.", "Week 2 recap", "Week 2: what changed in my form."],
  ["Wed", "Back", "Pre-gym routine after office, back session clips.", "Gym after a 10-hour workday (vlog)", "I train after work. Here's how I stay consistent."],
  ["Thu", "Arms", "15-sec post-gym protein dinner cook-along.", "Back session highlights", "The back day that finally clicked."],
  ["Fri", "Legs", "Leg clips plus a quick shot of your gym setup or equipment.", "My post-gym protein dinner", "High-protein dinner in 10 minutes."],
  ["Sat", "Chest + Shoulders", "30-sec talking head: my split explained (chest and shoulders, back, arms, legs).", "Arm pump finisher", "The finisher that fries your arms."],
  ["Sun", "Back", "Back clips plus a selfie recap.", "My weekly split explained", "My 6-day split in 45 seconds."],
  ["Mon", "Rest", "Batch-edit, ask followers for questions via Stories.", null, "Week 4: Q&A and progress"],
  ["Tue", "Chest + Shoulders", "Chest clips plus a Q&A talking-head clip: can you train 6 days after work?", "Week 3 recap", "Week 3: what a 10-hour workday does to my training."],
  ["Wed", "Back", "Back clips plus a progress clip (same angle and light each time).", "Q&A: training 6 days after work", "Can you train 6 days a week with a full-time job?"],
  ["Thu", "Arms", "Arm clips plus a close-up of a new exercise variation.", "Chest and shoulders (new variation)", "I swapped one exercise. Here's the result."],
  ["Fri", "Legs", "Leg press and Romanian deadlift clips.", "Back day tip", "One cue to feel your lats working."],
  ["Sat", "Chest + Shoulders", "30-sec talking head: what I learned in 3 weeks.", "Leg day clip", "Leg day, no excuses."],
  ["Sun", "Back", "Month recap clips plus a best-moments selfie.", "1 month of posting: what worked", "What I learned from posting daily for a month."]
];

export default ROWS.map(function (r, i) {
  return { id: "c" + String(i + 1).padStart(2, "0"), n: i + 1, day: r[0], training: r[1], prep: r[2], post: r[3], hook: r[4], rest: r[1] === "Rest" };
});
