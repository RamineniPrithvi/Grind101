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


/* ---------- the rest of the year: days 29 to 364, built from idea banks ---------- */
export const BLOCKS = [
  { name: "Launch", angle: "Introduce yourself, keep every post simple and post on time." },
  { name: "Strength basics", angle: "Tie each tip to adding weight safely and cleanly." },
  { name: "Muscle growth", angle: "Explain why a tip builds muscle: tension, volume, effort." },
  { name: "Mobility and injury prevention", angle: "Show the warm-up, the setup or the fix that keeps people training." },
  { name: "Food and protein", angle: "Link each lift to what you eat to recover and grow." },
  { name: "Halfway check", angle: "Show real progress, answer questions and share what you would change." },
  { name: "Advanced techniques", angle: "Go deeper: tempo, pauses, drop sets and smarter programming." },
  { name: "Discipline and lifestyle", angle: "Show how you train around work, sleep and a busy day." },
  { name: "Training on a budget", angle: "Home, small-gym and low-cost versions of every move." },
  { name: "Myths and mistakes", angle: "Correct what people get wrong, with proof on camera." },
  { name: "Challenges and PRs", angle: "Set a target, film the attempt, show the result." },
  { name: "Transformation", angle: "Before and after, the numbers and the habits behind them." },
  { name: "Year in review", angle: "Look back, thank your viewers and set up next year." }
];

// [exercise, key cue, common mistake]
const TOPICS = {
  "Chest + Shoulders": ["chest", [
    ["Bench press", "shoulder blades pinched, feet planted, bar to the lower chest", "flaring the elbows to 90 degrees"],
    ["Incline dumbbell press", "bench at 30 degrees, elbows slightly tucked", "setting the bench too steep so the shoulders take over"],
    ["Cable fly", "soft elbows, hug a barrel, squeeze at the middle", "turning the fly into a press"],
    ["Push-up", "ribs down, body in one line, chest to the floor", "sagging hips and half reps"],
    ["Dip", "lean forward slightly, lower until the shoulder is below the elbow", "going too deep with shoulders rolling forward"],
    ["Overhead press", "squeeze the glutes, stack the bar over the mid-foot", "leaning back and pressing with the lower back"],
    ["Lateral raise", "lead with the elbows, stop at shoulder height", "swinging the weight with the whole body"],
    ["Rear delt fly", "chest supported, thumbs down, pull wide", "using the traps and shrugging"],
    ["Machine chest press", "seat height so the handles line up with the mid-chest", "letting the shoulders roll up and forward"],
    ["Arnold press", "rotate smoothly, keep the ribs down", "rushing the rotation"],
    ["Front raise", "light weight, slow lowering, no swing", "going too heavy and rocking"],
    ["Landmine press", "press up and slightly forward, stay tall", "twisting through the torso"],
    ["Pec deck", "elbows at shoulder height, pause at the squeeze", "letting the weight stack crash between reps"],
    ["Close-grip push-up", "elbows in, slow lowering, full lockout", "flaring the elbows out"]
  ]],
  "Back": ["lats", [
    ["Pull-up", "start from a dead hang, drive the elbows down", "kipping and cutting the range"],
    ["Lat pulldown", "chest up, pull the bar to the collarbone", "leaning far back and yanking with the arms"],
    ["Barbell row", "hinge to about 45 degrees, bar to the lower ribs", "standing up with every rep"],
    ["Seated cable row", "sit tall, pull the elbows behind you", "rocking the torso to move the weight"],
    ["Deadlift", "bar over the mid-foot, brace, push the floor away", "rounding the lower back off the floor"],
    ["T-bar row", "chest supported or braced, squeeze the shoulder blades", "jerking the weight with the hips"],
    ["Face pull", "pull to the forehead, thumbs back, pause", "pulling to the chest with heavy weight"],
    ["Single-arm dumbbell row", "pull the elbow to the hip, keep the shoulders square", "twisting to lift more weight"],
    ["Straight-arm pulldown", "soft elbows, sweep the bar to the thighs", "bending the elbows and turning it into a pushdown"],
    ["Chin-up", "chest to the bar, control the way down", "dropping fast from the top"],
    ["Rack pull", "start just below the knee, lock out with the glutes", "hyperextending the back at the top"],
    ["Dumbbell shrug", "straight up and down, hold the top", "rolling the shoulders in circles"],
    ["Hyperextension", "hinge at the hips, stop at a straight line", "arching past neutral at the top"],
    ["Inverted row", "body in a plank, pull the chest to the bar", "letting the hips drop"]
  ]],
  "Arms": ["arms", [
    ["Barbell curl", "elbows pinned to the sides, squeeze at the top", "swinging the torso to finish the rep"],
    ["Hammer curl", "neutral grip, slow lowering", "letting the elbows drift forward"],
    ["Preacher curl", "full stretch at the bottom, no bounce", "dropping the weight into the bottom position"],
    ["Cable curl", "constant tension, elbows still", "stepping back and leaning to cheat"],
    ["Triceps pushdown", "elbows tucked, full lockout", "flaring the elbows and leaning over the bar"],
    ["Skull crusher", "lower to the forehead, elbows pointing up", "letting the elbows flare wide"],
    ["Overhead triceps extension", "elbows close to the ears, deep stretch", "arching the lower back"],
    ["Close-grip bench press", "hands shoulder width, elbows tucked", "gripping too narrow and hurting the wrists"],
    ["Concentration curl", "elbow braced on the thigh, slow squeeze", "swaying the shoulder"],
    ["Incline dumbbell curl", "arms hang behind the body, long stretch", "lifting the shoulders off the bench"],
    ["Bench dip", "shoulders down, elbows back, controlled depth", "going too deep and pinching the shoulder"],
    ["Wrist curl", "forearms on the thighs, full range", "using momentum with the arms"],
    ["Reverse curl", "overhand grip, wrists straight", "letting the wrists bend back"],
    ["Cable triceps kickback", "upper arm parallel to the floor, squeeze", "swinging the whole arm"]
  ]],
  "Legs": ["quads", [
    ["Squat", "brace, knees track the toes, hit your depth", "knees caving in and cutting depth"],
    ["Leg press", "feet shoulder width, lower until the hips stay flat", "letting the lower back peel off the seat"],
    ["Romanian deadlift", "push the hips back, bar close to the legs", "rounding the back to reach lower"],
    ["Walking lunge", "long steps, upright chest, front heel down", "short steps that load the knee"],
    ["Leg extension", "pause at the top, slow lowering", "swinging the weight up"],
    ["Leg curl", "hips pinned down, full squeeze", "lifting the hips off the pad"],
    ["Bulgarian split squat", "back foot on the bench, drop straight down", "standing too close and tipping forward"],
    ["Hip thrust", "chin tucked, ribs down, squeeze the glutes", "arching the lower back at the top"],
    ["Standing calf raise", "full stretch, pause at the top", "bouncing through half reps"],
    ["Front squat", "elbows high, torso upright", "letting the elbows drop and the bar roll"],
    ["Hack squat", "feet low for quads, control the bottom", "bouncing out of the hole"],
    ["Step-up", "drive through the whole front foot", "pushing off the back leg"],
    ["Goblet squat", "elbows inside the knees, sit between the legs", "letting the heels lift"],
    ["Sumo deadlift", "wide stance, push the knees out, chest up", "starting with the hips too high"]
  ]]
};
// [title, what to shoot, caption]  ({t} exercise, {l} exercise in lowercase, {c} cue, {m} common mistake, {g} target muscle)
const FORMATS = [
  ["{t}: the form fix", "Film 3 reps from the side at the same angle each time. Show the wrong rep first, then the right one. Key cue: {c}.", "Fix your {l} in one set: {c}."],
  ["3 {l} mistakes", "Talking-head clip (30 sec, film it between sets): name the 3 mistakes, then show each on camera. Start with this one: {m}.", "Stop doing this on {l}: {m}."],
  ["How I do {l}", "Film your warm-up and 3 working sets with weight and reps shown on screen. Note your rest time.", "My exact {l} sets, reps and rest."],
  ["{t}: beginner vs advanced", "Film one light, controlled set and one heavy set from the same angle. Show what changes between them.", "{t}: what changes as you get stronger."],
  ["The {l} myth", "30-sec talking head: the thing people repeat about {l}, then the proof on camera. Tie it back to this cue: {c}.", "The {l} advice everyone repeats is wrong."],
  ["Heavy {l} attempt", "Film a heavy top set from the side. Prop the phone at hip height. Cut to the best rep and the reaction.", "Going heavy on {l} today. Did it move?"],
  ["{t} without the usual gear", "Show a swap for {l} using dumbbells or bodyweight. Same muscle, simpler setup. Show where you feel it.", "No setup for {l}? Do this instead."],
  ["Slow {l}: 3-second lowering", "Film one set with a 3-second lowering phase and a rep counter on screen. Add a close-up of the working muscle.", "Slow down your {l} and feel the difference."],
  ["Feel your {g} on {l}", "Close-up of the muscle working, with a voiceover of one cue: {c}.", "One cue to feel your {g} on {l}."],
  ["{t} in 30 seconds", "One-take tip clip with a single cue: {c}. Add a close-up of the setup.", "30 seconds on {l}: {c}."]
];
const REST_TASKS = [
  ["Batch edit and schedule", "Edit this week's clips in one sitting, write the captions and schedule the posts for 7:30 PM."],
  ["Check what worked", "Open Instagram insights. Note the top 2 posts by saves and shares and the weakest one. Write one lesson for next week."],
  ["Script the talking heads", "Write 3 short scripts (a hook in the first 2 seconds, one point, one call to action) for the next two weeks."],
  ["Stories Q&A and monthly review", "Post a question box in Stories and pick the best question for a post. Write down this month's numbers: followers, reach and the best post."]
];
const low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
const fill = (tpl, t, cue, mist, g) => tpl.split("{t}").join(t).split("{l}").join(low(t)).split("{c}").join(cue).split("{m}").join(mist).split("{g}").join(g);

function build() {
  const rows = ROWS.map((r, i) => ({ day: r[0], training: r[1], prep: r[2], post: r[3], hook: r[4], rest: r[1] === "Rest" }));
  const WEEK = ["Rest", "Chest + Shoulders", "Back", "Arms", "Legs", "Chest + Shoulders", "Back"];
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const used = { "Chest + Shoulders": 0, "Back": 0, "Arms": 0, "Legs": 0 };
  for (let n = 28; n < 364; n++) {
    const b = Math.floor(n / 28), w = Math.floor((n % 28) / 7), d = n % 7, theme = BLOCKS[b];
    const training = WEEK[d];
    if (training === "Rest") {
      const rt = REST_TASKS[w];
      rows.push({ day: DAYS[d], training, prep: rt[1], post: null, hook: "Month " + (b + 1) + ": " + theme.name, rest: true, restTitle: rt[0] });
      continue;
    }
    const kind = TOPICS[training], k = used[training]++;
    const topic = kind[1][k % 14], fmt = FORMATS[(Math.floor(k / 14) * 3 + (k % 14) % 3 + (training.length % 4)) % 10];
    let title = fill(fmt[0], topic[0], topic[1], topic[2], kind[0]), prep = fill(fmt[1], topic[0], topic[1], topic[2], kind[0]), hook = fill(fmt[2], topic[0], topic[1], topic[2], kind[0]);
    if (w === 0 && d === 1) { title = "Month " + (b + 1) + " kickoff: " + theme.name; prep = "30-sec talking head: what this month covers and one thing viewers will learn. Add normal gym clips."; hook = "This month: " + theme.name.toLowerCase() + ". Here is the plan."; }
    else if (w === 3 && d === 6) { title = "Month " + (b + 1) + " recap"; prep = "Cut your best clips from the month into 30 seconds and say one lesson you learned."; hook = "Month " + (b + 1) + " done: what worked and what I'm changing."; }
    else prep += " Month angle: " + theme.angle;
    rows.push({ day: DAYS[d], training, prep, post: title, hook, rest: false });
  }
  return rows.map((r, i) => Object.assign({ id: "c" + String(i + 1).padStart(2, "0"), n: i + 1, b: Math.floor(i / 28) }, r));
}
export default build();

// Spare ideas for days with creator's block: not tied to a muscle group.
export const IDEAS = [
  ["What I eat in a day for muscle", "Film each meal as you cook or eat it, with protein shown on screen. 30 to 45 seconds.", "Everything I eat in a day, with the protein."],
  ["Rate my gym setup", "Walk through your gym or home setup and say what you would buy first and what you would skip.", "The only gear you actually need."],
  ["Gym mistakes I made in year one", "Talking head, one mistake per cut, with a short clip of each.", "I wasted a year doing these."],
  ["Read the comments: gym myths", "Screen-record 3 comments, answer each in 10 seconds on camera.", "You asked, I answered."],
  ["Train with me: full set, no talking", "Film one full exercise from start to finish with music and the numbers on screen.", "Train with me. No talking, just work."],
  ["My pre-workout routine after office", "Film what you eat, pack and do between work and the gym.", "How I get to the gym after a full workday."],
  ["Warm-up that takes 5 minutes", "Show 4 moves in a row with on-screen timers.", "My 5-minute warm-up before heavy lifts."],
  ["Before you buy that supplement", "Talking head: what the product does, what the evidence says, what to buy instead.", "Do you need it? Let's check."],
  ["Heavy vs light: which builds muscle?", "Film the same lift heavy and light, then explain what matters in one line.", "Heavy or light? Both, and here is how."],
  ["The 10-minute finisher", "Film a fast superset finisher with a timer on screen.", "Ten minutes. Fried muscles."],
  ["What 1 week of progress looks like", "Same angle, same light, same pose. Show this week next to last week.", "Progress is slow. Here is week-over-week."],
  ["Gym etiquette in 30 seconds", "Fast cuts of 5 things people should and should not do at the gym.", "Five unwritten gym rules."],
  ["How I stay consistent", "Talking head, 3 habits that keep you training on busy days.", "The 3 habits that keep me going."],
  ["Beginner's first week plan", "Whiteboard or notes app on screen, walk through 3 days.", "Your first gym week, planned for you."],
  ["Meal prep for the week", "Time-lapse of one prep session with a plate count at the end.", "One hour of prep, five days of food."],
  ["Soreness: should you train today?", "Talking head, explain soreness vs pain with a simple rule.", "Sore or injured? Here is how to tell."],
  ["Cheap protein sources in India", "Show 5 foods with the price and grams of protein per serving.", "Protein on a budget."],
  ["My sleep and recovery routine", "Film your evening wind-down: food, screen time, reading.", "Recovery is where the muscle is built."],
  ["Reacting to a viral workout", "Screen-record a viral clip and react to it in 30 seconds.", "Is this workout actually good?"],
  ["Story time: my worst gym day", "Talking head story with 3 beats: what happened, what you learned, what you do now.", "The day I almost quit."],
  ["Equipment I wish I'd bought sooner", "Show 3 items with the price and how you use each.", "Three things that changed my training."],
  ["A day at the office and gym", "Vlog cuts: morning, office, gym, dinner. Keep each cut under 3 seconds.", "A 14-hour day in 40 seconds."],
  ["What I'd tell my first-day self", "Voiceover over gym clips with 3 pieces of advice.", "Day one, I needed to hear this."],
  ["Compare: machine vs free weight", "Same muscle, two tools, same angle. Say when you use each.", "Machine or free weight? Both have a job."],
  ["Mobility minute for desk workers", "Show 3 stretches you can do at a desk, 20 seconds each.", "For everyone who sits all day."],
  ["Your questions about my split", "Film a Q&A against the gym background, 3 questions.", "Six days, four muscle groups, here is why."],
  ["Gym fails and wins", "Quick cuts of failed reps and good lifts from this month with a joke caption.", "Highs and lows of this month."],
  ["How much protein do you really need?", "Talking head with a number range, a simple formula and an example plate.", "Your protein number, in 30 seconds."],
  ["New personal best", "Film the lift, the weight on the bar and your reaction.", "New PR. Months of work in one rep."],
  ["Home workout with no equipment", "Film a 5-move circuit in a small room with on-screen rep counts.", "No gym today? Do this."],
  ["Phone filming tips for gym clips", "Show 3 camera angles that look good and where to prop the phone.", "How I film my workouts with one phone."],
  ["What my grocery bill looks like", "Show the cart or receipt and tell what you buy for protein.", "My weekly protein shop and what it costs."],
  ["A tip you have never heard", "Pick one small cue from your own training and show it in the clearest way.", "One tiny tweak, big difference."],
  ["Do this instead of scrolling", "Talking head: 3 things to do in 10 minutes that help your training.", "Ten minutes you can use better."],
  ["Gym pet peeves", "Cuts of things that annoy you, with a funny caption.", "Gym pet peeves, ranked."],
  ["Your feedback: what should I post next?", "Poll in Stories and a short video asking for suggestions.", "You pick the next video."],
  ["Three exercises I stopped doing", "Talking head with the reason and the replacement for each.", "I dropped these. Here is why."],
  ["My supplement shelf", "Show each item, the price and why you take it or not.", "What I take and what I skip."],
  ["Questions beginners are afraid to ask", "Answer 3 in a short clip each, with a friendly tone.", "No question is dumb. Ask away."]
].map((r) => ({ post: r[0], prep: r[1], hook: r[2] }));
