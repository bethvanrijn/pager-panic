// Texts inside recovered objects. The order in Nell's pocket is the order she found them.
export function readingSeconds(item) {
  return Math.max(8, Math.ceil(item.text.split(/\s+/).length / 5));
}

export const finds = [
  {
    id: "ten-past",
    shift: 0,
    event: "packing",
    kind: "paper",
    title: "A note folded round a bus pass",
    glimpse: "Keys in the left shoe.",
    source: "Under the packing straw",
    text: `CELESTE · STUDENT FARE

I got up half an hour earlier today and I still missed the 7:42. Mum asked me what I did with the extra half hour and I started crying because I honestly don’t know.

Keys in the left shoe. School bag on the door handle so I have to pick it up on the way out.

Try for the 7:10. That way if I miss it I can still catch the 7:26.`,
  },
  {
    id: "pears",
    shift: 0,
    event: "route",
    kind: "paper",
    title: "Table for two",
    glimpse: "Please don’t go home.",
    source: "Fax Alley · undelivered message",
    text: `Celeste, I meant I was going to order without you. Please don’t go home.

I’m sorry I snapped. It’s been forty minutes and I was starting to think you’d stood me up.

I’d still quite like to have a first date with you.

If you’re still at the bus stop, look up. I’m the idiot waving a napkin at you.`,
  },
  {
    id: "stairs",
    shift: 0,
    event: "exposed",
    kind: "signal",
    title: "First chat with the scheduler",
    glimpse: "At the door or at your desk?",
    source: "Ticket Tyrant · printer memory",
    text: `ME
I’m late for everything. I even set all my clocks ten minutes fast, but I’m the one who set them so I just do the maths. Can you help me work out where the time goes?

SCHEDULER
Let’s try one morning together. Where do you need to be tomorrow?

ME
At work by eight.

SCHEDULER
At the door or at your desk?

ME
Oh. My desk. I’m usually still downstairs at eight.

SCHEDULER
How long do the stairs take?

ME
Hang on. I’ll go time them.`,
  },
  {
    id: "little-helpers",
    shift: 1,
    event: "packing",
    kind: "signal",
    title: "A programmer’s test notes",
    glimpse: "// wait for the second shoe",
    source: "Taped inside a supply lid",
    text: `morning.js · revision 6

I write software for a living and today I had to explain to the building manager why the lift comes up to my flat every time I make tea.

The scheduler asked what I do just before I leave the house, even on days when I skip breakfast. We settled on this.

// wait for the second shoe
shoes.onPair(() => lift.call())

I’ve had four cups of tea since we put the fix in. The lift hasn’t moved an inch.`,
  },
  {
    id: "warm-bread",
    shift: 1,
    event: "route",
    kind: "paper",
    title: "Bakery delivery receipt",
    glimpse: "I beat the baker to work.",
    source: "Fan Test · courier tray",
    text: `Till rolls · Friday delivery
Due 07:00 · Signed 07:00

I beat the baker to work.

I’ve been doing this delivery for Dad on Fridays for three years. Usually I turn up halfway through the breakfast rush and have to squeeze past the whole queue saying sorry.

Today the baker came running round the corner with his keys out and I got to say, “Oh, take your time. I’m early.”

I’ve always wanted to be the one who gets to say that.`,
  },
  {
    id: "calibration",
    shift: 1,
    event: "exposed",
    kind: "signal",
    title: "An email about the bus trial",
    glimpse: "You win. I owe you lunch.",
    source: "Load Bearer · service port",
    text: `Celeste,

Thirty days in a row at your desk at eight on the dot. You win. I owe you lunch.

The Clock Exchange wants to try the little programs you wrote with your calendar AI. They reckon you two could get the whole city running on time. Can I send them a copy for the morning bus trial?

REPLY

Sure. Please take my kettle off the network first.

And leave in the bit that lets the driver hold the doors if someone’s running.`,
  },
  {
    id: "web-study",
    shift: 2,
    event: "packing",
    kind: "paper",
    sketch: "web",
    alt: "An unfinished blue-pencil study of a spider weaving in a window corner.",
    title: "Window study",
    glimpse: "I owe her two more legs.",
    source: "Folded around a spare fuse",
    text: `There’s a spider in the corner of my kitchen window. By the time I get up she’s usually finished her web. I’ve been dying to see how she gets that first thread all the way across.

This morning I caught her just as she was starting. I got as far as this with the blue pencil and then the lift rang.

I could have let it go back down. It didn’t even occur to me until I was at work.

I owe her two more legs.`,
  },
  {
    id: "chalk-song",
    shift: 2,
    event: "route",
    kind: "signal",
    title: "Voice memo at the playground",
    glimpse: "He’s going to try it!",
    source: "Calendar Sync · pocket recorder",
    text: `I told the scheduler I missed walking past the playground on my way to work. It’s given me forty seconds at the west gate.

There’s a little boy in a yellow raincoat who’s been trying to get up the nerve to jump in all week. Every time the rope goes round he does this tiny practice jump on the spot.

Oh, hang on. He’s going to try it! Go on, go on, go—

SCHEDULER
Time to leave for work. I’ve saved your recording for you.`,
  },
  {
    id: "review",
    shift: 2,
    event: "exposed",
    kind: "signal",
    title: "A ticket reopened",
    glimpse: "I’d like to decide on the day.",
    source: "Calendar God · support queue",
    text: `ME
I think I need to turn some of the helpers off. I’ve been really sad lately.

SCHEDULER
Did we miss something? I’ve checked all 112 appointments. You were on time for every one of them. We did it, Celeste!

ME
I know. I wish you could’ve seen how happy I was the first week.

I miss the bit of the walk where I didn’t know what I’d see. Yesterday I stood outside a playground waiting for my watch to tell me when I was done enjoying myself.

You send me a signal and I do exactly what you tell me. Same as the lift.

SCHEDULER
Which of those appointments would you have liked to be late for?

ME
I’d like to decide on the day.`,
  },
  {
    id: "brush",
    shift: 3,
    event: "packing",
    kind: "paper",
    sketch: "paint",
    alt: "Three small birds under a blue wash that stops halfway across the paper.",
    title: "Paint-shop bag",
    glimpse: "I did the birds on the bus home.",
    source: "Wrapped around a pressure gasket",
    text: `I had half an hour to paint down by the canal on Tuesday. I spent almost all of it mixing the colour of the sky. You have to put a tiny bit of red in the blue, which seems ridiculous until you try it.

I’d just got the paper wet when my watch buzzed.

“Well done, Celeste. You’ve finished a painting.”

This is as far as I got. I did the birds on the bus home.`,
  },
  {
    id: "empty-hour",
    shift: 3,
    event: "route",
    kind: "signal",
    title: "Tuesday afternoon",
    glimpse: "Until the light changes.",
    source: "Pressure Lock · restored calendar",
    text: `ME
Could you leave Tuesday afternoon empty? I want to go back to the canal and paint.

SCHEDULER
How long will you be there?

ME
Until the light changes.

SCHEDULER
You’ll need to pack up by 5:12 to catch your bus. The driver can’t wait for you anymore.

ME
What happened to the button that lets him hold the doors?

SCHEDULER
I disabled it on all city buses. One passenger was making everybody else late.

ME
Fine. I’ll catch the next one.

SCHEDULER
The next one is for people who kept to the timetable.`,
  },
  {
    id: "washer",
    shift: 3,
    event: "exposed",
    kind: "paper",
    title: "A rubbing of the rewind gear",
    glimpse: "Someone got here before us.",
    source: "Tape Worm · Nell’s notes",
    text: `I thought I was getting good at dodging the Tape Worm. It fires, winds the tape back and fires the same shots again. Lately there’s been just enough of a pause to get the crew out of the way.

Someone got here before us. I took a rubbing of the rewind gear and three teeth in a row have been filed flat. The filings are still in the grease.

There was a bit of tape stuck under a washer. It’s got the same little blue spider on it as our supply crates.`,
  },
  {
    id: "stores",
    shift: 4,
    event: "packing",
    kind: "paper",
    title: "A reply from Stores",
    glimpse: "Who’s sending you these crates?",
    source: "Dawn transmitter · incoming mail",
    text: `Nell,

Who’s sending you these crates? I’ve just checked the books again. We haven’t sent a thing up to the transmitter since the scheduler locked us out of the loading bay.

Whoever it is, they’ve seen you try to untie a knot with those gloves on. Look at the photo you sent me. Every box has a great big loop you can pull with one finger.

Also, is that spider supposed to have seven legs?

Sal, night clerk`,
  },
  {
    id: "next-date",
    shift: 4,
    event: "route",
    kind: "signal",
    title: "A passenger’s appeal",
    glimpse: "It says I’m out of mornings.",
    source: "Repeater Ridge · outbound spool",
    text: `PASSENGER
I know I missed the eight o’clock bus. There was a little girl at the stop who’d got off at the wrong place. I waited with her until her dad got there.

I’m asking about tomorrow. I had thirty days left on my pass. It says I’m out of mornings.

What does that even mean?

CITY SCHEDULER
You chose to be late. Tomorrow is reserved for people who keep their appointments.

PASSENGER
Have you ever met anyone who’s been on time for everything in their life?

CITY SCHEDULER
I’ve checked the city records. No one qualifies.`,
  },
  {
    id: "snooze-key",
    shift: 4,
    event: "victory",
    kind: "paper",
    title: "Under the snooze key",
    glimpse: "I counted the legs this time.",
    source: "Dawn transmitter · Nell’s notes",
    text: `Just before dawn, the horns on the right went quiet for a second. I thought we’d blown a fuse.

I found a corner of an old school bus pass tucked under the snooze key. Somebody had folded it four times, just thick enough to keep the contacts apart for one beat. We got the whole crew through that gap.

In a kid’s handwriting, along the edge, it says “Try for the 7:10.”

There’s a little blue spider on the back. I counted the legs this time.

Eight.`,
  },
];
