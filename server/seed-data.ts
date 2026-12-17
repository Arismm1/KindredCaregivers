// Example community content so the forum does not look empty on first launch.
// Demo members have no wallet, so they cannot receive tips.

export interface SeedMember {
  key: string
  name: string
  region: string
}

export interface SeedReply {
  by: string
  body: string
  hoursAgo: number
}

export interface SeedThread {
  category: string
  by: string
  title: string
  body: string
  hoursAgo: number
  replies: SeedReply[]
}

export const SEED_MEMBERS: SeedMember[] = [
  { key: 'demo-quietharbor', name: 'QuietHarbor', region: 'Canada' },
  { key: 'demo-sunrisetea', name: 'SunriseTea_Mei', region: 'Singapore' },
  { key: 'demo-lamarea', name: 'LaMarea', region: 'Spain' },
  { key: 'demo-nightshift', name: 'NightShiftDaughter', region: 'Philippines' },
  { key: 'demo-oakember', name: 'OakAndEmber', region: 'United Kingdom' },
  { key: 'demo-kofi', name: 'Kofi_Steady', region: 'Ghana' },
  { key: 'demo-bluebell', name: 'BluebellMum', region: 'Australia' },
  { key: 'demo-patientriver', name: 'PatientRiver', region: 'India' },
  { key: 'demo-walkingsteps', name: 'WalkingSteps', region: 'Germany' },
  { key: 'demo-heron', name: 'HopefulHeron', region: 'United States' },
]

export const SEED_THREADS: SeedThread[] = [
  // ---- Vent & Support ----
  {
    category: 'vent-support',
    by: 'demo-nightshift',
    title: 'I snapped at Mama today and I feel awful',
    body: 'She asked me the same question six times in an hour and on the seventh I raised my voice. She looked so small afterwards. I know she cannot help it, and I still feel like the worst daughter alive. Does everyone have days like this?',
    hoursAgo: 5,
    replies: [
      { by: 'demo-quietharbor', body: 'Yes. Every single one of us. You apologised with your tone afterwards, I am sure, and she probably already forgot the moment. Be as gentle with yourself as you are with her.', hoursAgo: 4 },
      { by: 'demo-oakember', body: 'I keep a sticky note on the fridge that says "tired is not the same as unkind". Helps me on the bad evenings.', hoursAgo: 3 },
      { by: 'demo-kofi', body: 'The fact that it hurts you shows how much you care. Take a breath, make some tea, start fresh tomorrow.', hoursAgo: 2 },
    ],
  },
  {
    category: 'vent-support',
    by: 'demo-heron',
    title: 'Nobody asks how I am doing anymore',
    body: 'Everyone asks about Dad, and that is fair. But it has been two years and I realised last week that nobody has asked about me in months. I am not looking for pity, I just needed to say it somewhere.',
    hoursAgo: 26,
    replies: [
      { by: 'demo-bluebell', body: 'Consider this me asking: how are you doing? Really. I am listening.', hoursAgo: 25 },
      { by: 'demo-sunrisetea', body: 'I felt invisible like this too. It helped when I told one friend exactly what I needed: "ask me about me for five minutes". Small, but it worked.', hoursAgo: 22 },
    ],
  },
  {
    category: 'vent-support',
    by: 'demo-walkingsteps',
    title: 'Guilt about wanting a weekend off',
    body: 'I love my husband and I would do this all again. But I caught myself daydreaming about a hotel room with no schedule, and then I felt guilty for hours. Is it normal to want to disappear for a bit?',
    hoursAgo: 60,
    replies: [
      { by: 'demo-lamarea', body: 'Completely normal. Wanting rest is not the same as wanting to leave. You cannot pour from an empty cup, as the cliche goes, but it is cliche because it is true.', hoursAgo: 58 },
      { by: 'demo-patientriver', body: 'Daydreaming about rest is your mind asking for it. Please listen to it. I started with one free afternoon a week and it changed everything.', hoursAgo: 55 },
      { by: 'demo-quietharbor', body: 'No guilt allowed here. You are doing a hard job without a day off.', hoursAgo: 50 },
    ],
  },

  // ---- Healthcare Navigation ----
  {
    category: 'healthcare-navigation',
    by: 'demo-oakember',
    title: 'How I organise appointments, letters and phone numbers in one binder',
    body: 'After missing a follow-up because a letter got buried, I made a simple binder: one section per professional, a calendar sheet at the front, and a page of questions to ask before each visit. Not medical advice, just paperwork sanity. Happy to share the layout if it helps anyone.',
    hoursAgo: 12,
    replies: [
      { by: 'demo-heron', body: 'Yes please. I use a pile on the kitchen counter and it is not working. Would love to see the layout.', hoursAgo: 11 },
      { by: 'demo-kofi', body: 'We do a version of this with a notebook. Writing the questions down beforehand means I stop forgetting half of them once we are in the room.', hoursAgo: 9 },
      { by: 'demo-sunrisetea', body: 'A phone photo of every letter in a dedicated album saved me twice already.', hoursAgo: 8 },
    ],
  },
  {
    category: 'healthcare-navigation',
    by: 'demo-patientriver',
    title: 'Getting through a long waiting list: what helped you stay sane?',
    body: 'We have been told to expect a long wait for a specialist appointment. In the meantime I am trying to keep everything written down and stay in touch with the clinic. Any tips from people who have been through a wait like this, especially on staying organised and calm? Please keep it to practical tips, not medical advice.',
    hoursAgo: 40,
    replies: [
      { by: 'demo-lamarea', body: 'We asked the clinic to put us on a cancellation list and called back politely every few weeks. Being a friendly, familiar voice helped.', hoursAgo: 38 },
      { by: 'demo-bluebell', body: 'Keep a running log of dates and what you were told on each call. It saved me from repeating the whole story every time. And always ask your own doctor about anything health-related.', hoursAgo: 30 },
    ],
  },
  {
    category: 'healthcare-navigation',
    by: 'demo-bluebell',
    title: 'Understanding hospital discharge paperwork',
    body: 'Mum came home last month and I got a stack of forms I did not understand. What I learned: ask for a named contact before you leave, ask what each form is for, and ask who to call if you are unsure. The staff were glad to explain once I asked. Wish I had asked sooner.',
    hoursAgo: 90,
    replies: [
      { by: 'demo-heron', body: 'Great reminder. I now bring a notepad and ask them to spell names and repeat dates.', hoursAgo: 88 },
      { by: 'demo-walkingsteps', body: 'In Germany I also found a patient advice office at the hospital. Worth asking if your hospital has something similar.', hoursAgo: 80 },
    ],
  },

  // ---- Shared Experiences ----
  {
    category: 'shared-experiences',
    by: 'demo-kofi',
    title: 'A small win: Dad laughed at breakfast today',
    body: 'It has been a quiet month. This morning I put on an old radio song from his youth and he tapped the table and laughed out loud. Ten seconds of joy. I wanted to tell people who would understand how big that is.',
    hoursAgo: 8,
    replies: [
      { by: 'demo-sunrisetea', body: 'This made my eyes water. Those ten seconds are worth everything. Thank you for sharing.', hoursAgo: 7 },
      { by: 'demo-nightshift', body: 'Music always reaches Mama too. Her old church hymns still make her hum along.', hoursAgo: 6 },
      { by: 'demo-oakember', body: 'Keep that song on the shelf for the harder days.', hoursAgo: 5 },
    ],
  },
  {
    category: 'shared-experiences',
    by: 'demo-lamarea',
    title: 'What does a normal day look like for you?',
    body: 'I wake at 6, medicines on the table, breakfast, a short walk if the weather is kind, lunch, a nap for both of us, then the evening routine. I would love to read how other caregivers shape their days, especially if you work as well. Different countries, different rhythms.',
    hoursAgo: 30,
    replies: [
      { by: 'demo-heron', body: 'I work remote from 9 to 3 and Dad has a neighbour who sits with him. Evenings are ours. It took us a year to find this rhythm.', hoursAgo: 28 },
      { by: 'demo-patientriver', body: 'Joint family here, so the duties are shared among aunts and cousins. It is lovely but there is always someone with an opinion!', hoursAgo: 26 },
      { by: 'demo-walkingsteps', body: 'Same routine every day helps my husband most. Anything unexpected makes the evening harder.', hoursAgo: 20 },
    ],
  },
  {
    category: 'shared-experiences',
    by: 'demo-sunrisetea',
    title: 'Things nobody told me when I became a caregiver',
    body: 'Nobody told me how much of it would be admin. Nobody told me I would grieve things that had not happened yet. Nobody told me how kind strangers could be. What would you add to the list?',
    hoursAgo: 120,
    replies: [
      { by: 'demo-quietharbor', body: 'Nobody told me that asking for help is a skill you have to practise.', hoursAgo: 118 },
      { by: 'demo-bluebell', body: 'Nobody told me how much laughter there would still be. Strange, but true.', hoursAgo: 110 },
    ],
  },

  // ---- Respite & Volunteers ----
  {
    category: 'respite-volunteers',
    by: 'demo-quietharbor',
    title: 'First time using a respite service: nervous but it went fine',
    body: 'I booked a few hours of respite care last week. I spent the whole time checking my phone, then walked around a park and cried a little from relief. If you are on the fence, I just wanted to say it was okay. Start small and see how it feels.',
    hoursAgo: 16,
    replies: [
      { by: 'demo-oakember', body: 'The first time is the hardest. By the third I actually read a book. Well done for taking that step.', hoursAgo: 15 },
      { by: 'demo-lamarea', body: 'Did you visit the place beforehand? It helped me to meet the carer once before the first booking.', hoursAgo: 12 },
      { by: 'demo-quietharbor', body: 'Yes, a short visit first helped a lot. I would recommend that too.', hoursAgo: 10 },
    ],
  },
  {
    category: 'respite-volunteers',
    by: 'demo-heron',
    title: 'Looking for a friendly visitor for an afternoon a week',
    body: 'Dad enjoys chess and old war documentaries. If anyone knows how to find volunteer visitors through a local church, community centre or charity, I would love to hear how you did it. I am in a mid-sized city but the idea probably works anywhere.',
    hoursAgo: 52,
    replies: [
      { by: 'demo-kofi', body: 'Our local church had a visiting group I did not know about. Ask your community leader, they usually know someone.', hoursAgo: 50 },
      { by: 'demo-bluebell', body: 'Try the community centre noticeboard and local volunteer centres. Many have a befriending scheme with background-checked volunteers.', hoursAgo: 45 },
    ],
  },
  {
    category: 'respite-volunteers',
    by: 'demo-walkingsteps',
    title: 'Offering to help: I am a retired teacher with free mornings',
    body: 'I looked after my husband for years and I understand how tiring it is. I now have free Tuesday and Thursday mornings and would be glad to chat on a video call, read aloud to your loved one, or just keep someone company so you can rest. No cost, no strings.',
    hoursAgo: 100,
    replies: [
      { by: 'demo-nightshift', body: 'What a generous offer. Reading aloud would mean a lot to my mother. Is there a way to message you privately?', hoursAgo: 96 },
      { by: 'demo-patientriver', body: 'This is what this community is about. Thank you.', hoursAgo: 90 },
    ],
  },
]
