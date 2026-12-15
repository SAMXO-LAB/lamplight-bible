import type { SceneSpec } from "./chapters";

/** Bible stories: original editorial retellings in summary form (not Scripture text). */

export const STORY_CATEGORIES = [
  "Creation", "Abraham", "Joseph", "Moses", "Exodus", "David", "Solomon", "Prophets",
  "Birth of Jesus", "Miracles of Jesus", "Parables of Jesus", "Crucifixion", "Resurrection",
  "Apostles", "Early Church", "Revelation",
] as const;
export type StoryCategory = (typeof STORY_CATEGORIES)[number];

export interface Story {
  slug: string;
  title: string;
  category: StoryCategory;
  /** Human-readable passage range */
  passage: string;
  /** First chapter to open, e.g. "GEN.1" */
  start: string;
  summary: string[];
  characters: string[];
  lessons: string[];
  related: string[]; // chapter ids
  scene: SceneSpec;
  seed: number;
}

export const STORIES: Story[] = [
  {
    slug: "creation", title: "The Creation of the World", category: "Creation", passage: "Genesis 1–2", start: "GEN.1", seed: 101,
    summary: [
      "Before there was anything at all, there was God. The earth lay formless and empty, darkness covered the deep, and the Spirit of God hovered over the waters. Then God spoke, and light came into being.",
      "Over six days God shaped and filled His world: day and night, sky and sea, dry land and growing things, sun, moon and stars, creatures of water and air, and animals of every kind. After each work He saw that it was good.",
      "Last of all God made humankind in His own image, male and female, and gave them the care of the earth. On the seventh day He rested. Genesis 2 draws close to the first man, formed from dust and filled with God's breath, and the first woman, made as his companion, in a garden watered by rivers.",
    ],
    characters: ["God", "Adam", "Eve"],
    lessons: ["The world is God's good gift.", "Every person bears the image of God.", "Rest is woven into creation."],
    related: ["GEN.1", "GEN.2", "PSA.104", "JHN.1"],
    scene: { motif: "creation", time: "dawn", water: true },
  },
  {
    slug: "the-fall", title: "The Garden and the Fall", category: "Creation", passage: "Genesis 3", start: "GEN.3", seed: 102,
    summary: [
      "In the garden there was one tree whose fruit God had forbidden. The serpent questioned God's word and goodness, and the woman ate, then gave to her husband, and he ate.",
      "At once their eyes were opened and they knew shame. When God walked in the garden they hid, and He called, “Where are you?” Blame passed from the man to the woman to the serpent.",
      "God spoke words of judgment, yet in them was a promise: one born of the woman would crush the serpent's head. God made garments of skin to clothe them, and sent them out of Eden, guarding the way to the tree of life.",
    ],
    characters: ["Adam", "Eve", "The serpent", "God"],
    lessons: ["Sin begins by doubting God's goodness.", "God seeks those who hide.", "Grace appears even in judgment."],
    related: ["GEN.3", "ROM.5", "REV.22"],
    scene: { motif: "fall", time: "dusk" },
  },
  {
    slug: "noah", title: "Noah and the Ark", category: "Creation", passage: "Genesis 6–9", start: "GEN.6", seed: 103,
    summary: [
      "As violence spread over the earth, God grieved. But Noah walked with God, and God told him to build an ark and bring his family and pairs of every kind of animal into it.",
      "The rain fell for forty days and the waters rose above the mountains, but the ark floated safely. After many months the waters went down, and a dove returned with an olive leaf.",
      "Noah came out and worshipped. God promised never again to destroy the earth by flood, and set His rainbow in the clouds as the sign of His covenant with every living creature.",
    ],
    characters: ["Noah", "Noah's family", "God"],
    lessons: ["Faithfulness may mean obeying before others understand.", "God preserves those who trust Him.", "His promises are signed in the sky."],
    related: ["GEN.6", "GEN.7", "GEN.8", "GEN.9", "HEB.11"],
    scene: { motif: "ark", time: "day", water: true },
  },
  {
    slug: "call-of-abraham", title: "The Call of Abraham", category: "Abraham", passage: "Genesis 12; 15", start: "GEN.12", seed: 104,
    summary: [
      "God called Abram to leave his homeland and go to a land He would show him, promising to make him a great nation and to bless all the families of the earth through him.",
      "Abram went, though he did not know where. Years passed with no child, and Abram wondered aloud. God brought him outside and told him to count the stars: so would his descendants be.",
      "Abram believed the Lord, and God counted it to him as righteousness. God sealed His promise with a covenant, and later renamed him Abraham, father of many nations.",
    ],
    characters: ["Abraham", "Sarah", "Lot", "God"],
    lessons: ["Faith follows God before the map is clear.", "God's promises are bigger than our limitations."],
    related: ["GEN.12", "GEN.15", "GEN.17", "ROM.4", "HEB.11"],
    scene: { motif: "stars", time: "night" },
  },
  {
    slug: "abraham-and-isaac", title: "Abraham and Isaac on Mount Moriah", category: "Abraham", passage: "Genesis 21–22", start: "GEN.22", seed: 105,
    summary: [
      "In their old age Abraham and Sarah received the promised son, Isaac, whose name means laughter. Then God tested Abraham, asking him to offer Isaac on a mountain in Moriah.",
      "Abraham rose early and went. When Isaac asked where the lamb was, his father answered that God would provide. At the altar the Angel of the Lord called out and stopped Abraham's hand.",
      "A ram was caught in a thicket nearby, and Abraham offered it instead. He named the place The Lord Will Provide, and God renewed His promise to bless the nations through Abraham's offspring.",
    ],
    characters: ["Abraham", "Isaac", "Sarah", "The Angel of the Lord"],
    lessons: ["God provides what He requires.", "Trust holds even when we do not understand."],
    related: ["GEN.21", "GEN.22", "HEB.11", "JHN.1"],
    scene: { motif: "altar", time: "dawn" },
  },
  {
    slug: "joseph-sold", title: "Joseph and His Brothers", category: "Joseph", passage: "Genesis 37; 39–41", start: "GEN.37", seed: 106,
    summary: [
      "Jacob loved Joseph more than his other sons and gave him a richly ornamented coat. Joseph dreamed that his family would bow to him, and his brothers hated him for it.",
      "They threw him into a pit and sold him to traders bound for Egypt. There he served Potiphar faithfully, was falsely accused, and was sent to prison, yet the Lord was with him.",
      "In prison Joseph interpreted dreams. When Pharaoh dreamed of fat and thin cows, Joseph explained seven years of plenty and seven of famine, and Pharaoh made him ruler over Egypt.",
    ],
    characters: ["Joseph", "Jacob", "Reuben", "Judah", "Potiphar", "Pharaoh"],
    lessons: ["God is present in the pit and the prison.", "Integrity matters when no one is watching."],
    related: ["GEN.37", "GEN.39", "GEN.41"],
    scene: { motif: "well", time: "dusk" },
  },
  {
    slug: "joseph-forgives", title: "Joseph Forgives", category: "Joseph", passage: "Genesis 42–45; 50", start: "GEN.45", seed: 107,
    summary: [
      "Famine drove Joseph's brothers to Egypt to buy grain. They bowed before the governor without recognising him. Joseph tested them and found that they had changed: Judah offered himself in place of young Benjamin.",
      "Joseph could hold back no longer. Weeping, he told them, “I am Joseph.” He assured them that God had sent him ahead to preserve life.",
      "Jacob's whole family came to Egypt. Years later, when the brothers feared revenge, Joseph said that what they had meant for evil, God had meant for good.",
    ],
    characters: ["Joseph", "Judah", "Benjamin", "Jacob"],
    lessons: ["Forgiveness flows from trusting God's providence.", "Repentance shows itself in changed lives."],
    related: ["GEN.44", "GEN.45", "GEN.50", "ROM.8"],
    scene: { motif: "river", time: "dusk", water: true },
  },
  {
    slug: "burning-bush", title: "Moses and the Burning Bush", category: "Moses", passage: "Exodus 2–4", start: "EXO.3", seed: 108,
    summary: [
      "Born when Pharaoh ordered Hebrew boys to be killed, Moses was hidden in a basket on the Nile and raised in Pharaoh's palace. As a man he fled to Midian after killing an Egyptian.",
      "Forty years later, tending sheep at Horeb, he saw a bush burning but not consumed. God called him by name, told him to remove his sandals, and said He had heard His people's cry.",
      "God revealed His name, I AM WHO I AM, and sent Moses to Pharaoh. Moses protested his weakness, but God promised to be with him and gave him Aaron as a spokesman.",
    ],
    characters: ["Moses", "God", "Aaron", "Jethro"],
    lessons: ["God sees suffering and acts.", "Calling rests on God's presence, not our ability."],
    related: ["EXO.2", "EXO.3", "EXO.4", "ACT.7"],
    scene: { motif: "bush", time: "dusk" },
  },
  {
    slug: "ten-commandments", title: "The Ten Commandments", category: "Moses", passage: "Exodus 19–20; 32–34", start: "EXO.20", seed: 109,
    summary: [
      "Three months after leaving Egypt, Israel camped at Mount Sinai. God descended on the mountain in fire, cloud and thunder, and spoke the Ten Commandments.",
      "While Moses was on the mountain receiving the tablets, the people made a golden calf. Moses interceded for them, and God revealed Himself as merciful and gracious, slow to anger and abounding in goodness and truth.",
      "The covenant was renewed, and God's glory would dwell among His people in the tabernacle.",
    ],
    characters: ["Moses", "Aaron", "The Israelites", "God"],
    lessons: ["God's law flows from His rescue.", "Intercession matters.", "God's mercy is greater than our failure."],
    related: ["EXO.19", "EXO.20", "EXO.32", "EXO.34", "DEU.5"],
    scene: { motif: "mountain", time: "storm" },
  },
  {
    slug: "red-sea", title: "Crossing the Red Sea", category: "Exodus", passage: "Exodus 12–15", start: "EXO.14", seed: 110,
    summary: [
      "After ten plagues and the first Passover, Pharaoh let Israel go. But soon he changed his mind and pursued them with chariots to the shore of the sea.",
      "The people were terrified. Moses told them to stand still and see the salvation of the Lord. The pillar of cloud moved between Israel and Egypt.",
      "Moses stretched out his hand, a strong east wind blew all night, and the sea divided. Israel walked through on dry ground. When the Egyptians followed, the waters returned. On the far shore Moses and Miriam led the people in song.",
    ],
    characters: ["Moses", "Miriam", "Pharaoh", "The Israelites"],
    lessons: ["God makes a way where there is no way.", "Deliverance leads to worship."],
    related: ["EXO.12", "EXO.14", "EXO.15", "PSA.77"],
    scene: { motif: "sea", time: "night", water: true },
  },
  {
    slug: "manna-wilderness", title: "Bread from Heaven", category: "Exodus", passage: "Exodus 16–17", start: "EXO.16", seed: 111,
    summary: [
      "In the wilderness the people grumbled for food. God rained down bread from heaven each morning, called manna, enough for each day, with a double portion before the Sabbath.",
      "When they thirsted at Rephidim, God told Moses to strike the rock, and water flowed out.",
      "Through daily provision God taught His people to trust Him one day at a time. Jesus later called Himself the true bread from heaven.",
    ],
    characters: ["Moses", "Aaron", "The Israelites"],
    lessons: ["God provides daily bread.", "Trust is learned one day at a time."],
    related: ["EXO.16", "EXO.17", "JHN.6", "MAT.6"],
    scene: { motif: "field", time: "dawn" },
  },
  {
    slug: "david-goliath", title: "David and Goliath", category: "David", passage: "1 Samuel 16–17", start: "1SA.17", seed: 112,
    summary: [
      "God sent Samuel to anoint a new king from among Jesse's sons. Passing over the tall and impressive brothers, He chose the youngest, David, a shepherd, for the Lord looks on the heart.",
      "The Philistine giant Goliath taunted Israel's army for forty days. David arrived with food for his brothers and could not bear to hear the living God defied.",
      "Refusing Saul's armour, he went out with his staff, his sling and five smooth stones, declaring that the battle was the Lord's. One stone struck the giant, and Israel was delivered.",
    ],
    characters: ["David", "Goliath", "Saul", "Samuel", "Jesse"],
    lessons: ["God looks on the heart.", "Courage comes from knowing who God is."],
    related: ["1SA.16", "1SA.17", "PSA.23"],
    scene: { motif: "hill", time: "day" },
  },
  {
    slug: "david-king", title: "David the King", category: "David", passage: "2 Samuel 5–7; 11–12; Psalm 51", start: "2SA.7", seed: 113,
    summary: [
      "David became king over all Israel, captured Jerusalem and brought the ark of God there with dancing and joy.",
      "God promised David a house: a descendant whose kingdom would last for ever, a promise fulfilled in Jesus, the Son of David.",
      "Yet David fell into grievous sin with Bathsheba and arranged her husband's death. Confronted by the prophet Nathan, he repented, and his prayer of confession became Psalm 51.",
    ],
    characters: ["David", "Bathsheba", "Nathan", "Uriah"],
    lessons: ["God's covenant love is steadfast.", "Even the greatest need repentance.", "Confession brings restoration."],
    related: ["2SA.6", "2SA.7", "2SA.12", "PSA.51"],
    scene: { motif: "harp", time: "dusk" },
  },
  {
    slug: "solomon-wisdom", title: "The Wisdom of Solomon", category: "Solomon", passage: "1 Kings 3; 10", start: "1KI.3", seed: 114,
    summary: [
      "God appeared to the young king Solomon in a dream and said, “Ask! What shall I give you?” Solomon asked for an understanding heart to govern God's people.",
      "Pleased, God gave him wisdom and also riches and honour. Solomon's wisdom was soon tested when two women claimed the same baby, and his judgment revealed the true mother.",
      "His fame spread so far that the Queen of Sheba came to test him with hard questions, and left praising the Lord.",
    ],
    characters: ["Solomon", "The two mothers", "The Queen of Sheba"],
    lessons: ["Wisdom is worth asking for.", "God gives generously."],
    related: ["1KI.3", "1KI.10", "PRO.1", "JAS.1"],
    scene: { motif: "crown", time: "day" },
  },
  {
    slug: "solomon-temple", title: "Solomon Builds the Temple", category: "Solomon", passage: "1 Kings 6–8", start: "1KI.8", seed: 115,
    summary: [
      "In the fourth year of his reign Solomon began building the temple in Jerusalem, with cedar, gold and carved cherubim.",
      "When the ark was brought into the Most Holy Place, the cloud of God's glory filled the house so that the priests could not stand to minister.",
      "Solomon knelt and prayed a great prayer of dedication, asking God to hear from heaven whenever His people prayed toward this place.",
    ],
    characters: ["Solomon", "The priests", "Hiram of Tyre"],
    lessons: ["God delights to dwell with His people.", "Prayer is at the heart of worship."],
    related: ["1KI.6", "1KI.8", "2CH.7"],
    scene: { motif: "temple", time: "day" },
  },
  {
    slug: "elijah-carmel", title: "Elijah on Mount Carmel", category: "Prophets", passage: "1 Kings 17–19", start: "1KI.18", seed: 116,
    summary: [
      "In the days of King Ahab, the prophet Elijah announced a drought. Ravens fed him by a brook, and a widow's flour and oil did not run out.",
      "On Mount Carmel he challenged the prophets of Baal. They called on their god all day with no answer. Elijah drenched his altar with water and prayed, and fire fell from heaven.",
      "Afterward, exhausted and afraid, Elijah fled into the wilderness. God fed him, and met him not in wind, earthquake or fire, but in a still small voice.",
    ],
    characters: ["Elijah", "Ahab", "Jezebel", "The widow of Zarephath"],
    lessons: ["The Lord alone is God.", "God gently restores the weary."],
    related: ["1KI.17", "1KI.18", "1KI.19", "JAS.5"],
    scene: { motif: "fire", time: "dusk" },
  },
  {
    slug: "daniel-lions", title: "Daniel in the Lions' Den", category: "Prophets", passage: "Daniel 6", start: "DAN.6", seed: 117,
    summary: [
      "Daniel served faithfully in the Persian court, and jealous officials could find no fault in him except his devotion to God.",
      "They persuaded King Darius to forbid prayer to anyone but the king for thirty days. Daniel kept praying three times a day at his open window.",
      "He was thrown into the lions' den. At dawn the anxious king found him alive: God had sent His angel and shut the lions' mouths.",
    ],
    characters: ["Daniel", "King Darius"],
    lessons: ["Habitual prayer builds courage.", "God is able to deliver."],
    related: ["DAN.3", "DAN.6", "HEB.11"],
    scene: { motif: "lion", time: "night" },
  },
  {
    slug: "jonah", title: "Jonah and the Great Fish", category: "Prophets", passage: "Jonah 1–4", start: "JON.1", seed: 118,
    summary: [
      "God told Jonah to preach against Nineveh, but Jonah boarded a ship going the other way. A great storm arose, and the sailors threw him overboard at his request.",
      "God prepared a great fish to swallow him, and after three days and nights Jonah was cast onto dry land. This time he went to Nineveh, and the whole city repented.",
      "Jonah was angry at God's mercy. God used a plant, a worm and the hot wind to show him that He cares for every person in that great city.",
    ],
    characters: ["Jonah", "The sailors", "The king of Nineveh"],
    lessons: ["We cannot outrun God.", "His compassion reaches our enemies."],
    related: ["JON.1", "JON.2", "JON.3", "JON.4", "MAT.12"],
    scene: { motif: "boat", time: "storm", water: true },
  },
  {
    slug: "nativity", title: "The Birth of Jesus", category: "Birth of Jesus", passage: "Luke 1–2; Matthew 1–2", start: "LUK.2", seed: 119,
    summary: [
      "The angel Gabriel was sent to a young woman named Mary in Nazareth, announcing that she would conceive by the Holy Spirit and bear a son, to be called Jesus.",
      "A census brought Mary and Joseph to Bethlehem, where Jesus was born and laid in a manger because there was no room in the inn.",
      "That night an angel appeared to shepherds with good news of great joy, and a multitude of the heavenly host praised God. Later, wise men followed a star from the East to worship the child.",
    ],
    characters: ["Jesus", "Mary", "Joseph", "Gabriel", "The shepherds", "The wise men"],
    lessons: ["God comes in humility.", "Good news is for everyone."],
    related: ["LUK.1", "LUK.2", "MAT.1", "MAT.2", "ISA.9"],
    scene: { motif: "nativity", time: "night" },
  },
  {
    slug: "jesus-in-temple", title: "The Boy Jesus in the Temple", category: "Birth of Jesus", passage: "Luke 2:41–52", start: "LUK.2", seed: 120,
    summary: [
      "When Jesus was twelve, His family travelled to Jerusalem for the Passover. On the way home His parents realised He was missing.",
      "After three days they found Him in the temple, listening to the teachers and asking questions, and all who heard Him were amazed at His understanding.",
      "“Did you not know that I must be about My Father's business?” He went home with them and grew in wisdom and stature, and in favour with God and men.",
    ],
    characters: ["Jesus", "Mary", "Joseph", "The teachers"],
    lessons: ["Jesus knew His Father from His youth.", "Growth in wisdom is part of a faithful life."],
    related: ["LUK.2"],
    scene: { motif: "temple", time: "day" },
  },
  {
    slug: "feeding-5000", title: "Feeding the Five Thousand", category: "Miracles of Jesus", passage: "John 6; Mark 6", start: "JHN.6", seed: 121,
    summary: [
      "A great crowd followed Jesus to a remote hillside. As evening came, the disciples had nothing to give them but a boy's five barley loaves and two small fish.",
      "Jesus had the people sit on the green grass, gave thanks, and distributed the food. Everyone ate and was satisfied, and twelve baskets of fragments were gathered.",
      "The next day Jesus taught that He Himself is the bread of life; whoever comes to Him will never hunger.",
    ],
    characters: ["Jesus", "Philip", "Andrew", "A boy with loaves and fish"],
    lessons: ["Small offerings in Jesus' hands become abundance.", "Jesus satisfies our deepest hunger."],
    related: ["JHN.6", "MRK.6", "MAT.14"],
    scene: { motif: "hill", time: "dusk", water: true },
  },
  {
    slug: "calming-storm", title: "Jesus Calms the Storm", category: "Miracles of Jesus", passage: "Mark 4:35–41", start: "MRK.4", seed: 122,
    summary: [
      "One evening Jesus and His disciples set out across the Sea of Galilee. A fierce windstorm arose and waves broke into the boat, while Jesus slept on a cushion.",
      "The frightened disciples woke Him: “Teacher, do You not care that we are perishing?” He rose, rebuked the wind, and said to the sea, “Peace, be still!”",
      "There was a great calm. The disciples asked one another in awe, “Who can this be, that even the wind and the sea obey Him?”",
    ],
    characters: ["Jesus", "The disciples"],
    lessons: ["Jesus is Lord over every storm.", "Fear gives way to awe when we see who He is."],
    related: ["MRK.4", "MAT.8", "PSA.107"],
    scene: { motif: "boat", time: "storm", water: true },
  },
  {
    slug: "lazarus", title: "The Raising of Lazarus", category: "Miracles of Jesus", passage: "John 11", start: "JHN.11", seed: 123,
    summary: [
      "Lazarus, the brother of Martha and Mary, fell ill in Bethany. Jesus loved this family, yet He waited two days before going. By the time He arrived, Lazarus had been in the tomb four days.",
      "Martha met Him and Jesus said, “I am the resurrection and the life.” When He saw Mary weeping, Jesus wept too.",
      "At the tomb He prayed and called with a loud voice, “Lazarus, come forth!” The man who had died came out, bound in grave clothes. Many believed in Him.",
    ],
    characters: ["Jesus", "Lazarus", "Martha", "Mary"],
    lessons: ["Jesus shares our grief.", "He has power over death."],
    related: ["JHN.11", "JHN.12", "1CO.15"],
    scene: { motif: "tomb", time: "day" },
  },
  {
    slug: "prodigal-son", title: "The Prodigal Son", category: "Parables of Jesus", passage: "Luke 15", start: "LUK.15", seed: 124,
    summary: [
      "A younger son asked for his inheritance, left for a far country, and wasted it all. When famine came, he found himself feeding pigs and longing for their food.",
      "Coming to himself, he decided to go home and ask to be a hired servant. But while he was still far off, his father saw him, ran to him, and embraced him.",
      "The father called for the best robe, a ring and a feast, for his son was lost and is found. The elder brother refused to celebrate, and the father pleaded with him too.",
    ],
    characters: ["The father", "The younger son", "The elder son"],
    lessons: ["God runs to welcome the repentant.", "Grace invites both rebels and the self-righteous home."],
    related: ["LUK.15", "PSA.103"],
    scene: { motif: "road", time: "dusk" },
  },
  {
    slug: "good-samaritan", title: "The Good Samaritan", category: "Parables of Jesus", passage: "Luke 10:25–37", start: "LUK.10", seed: 125,
    summary: [
      "A lawyer asked Jesus what he must do to inherit eternal life, and then, wanting to justify himself, asked, “And who is my neighbour?”",
      "Jesus told of a man beaten by robbers on the road to Jericho. A priest and a Levite passed by on the other side. But a Samaritan had compassion, bandaged his wounds, and paid for his care at an inn.",
      "“Which of these was a neighbour?” The one who showed mercy. “Go and do likewise.”",
    ],
    characters: ["Jesus", "The lawyer", "The Samaritan"],
    lessons: ["Love crosses boundaries.", "Mercy is the mark of a true neighbour."],
    related: ["LUK.10", "LEV.19"],
    scene: { motif: "road", time: "day" },
  },
  {
    slug: "sower", title: "The Parable of the Sower", category: "Parables of Jesus", passage: "Matthew 13; Mark 4", start: "MAT.13", seed: 126,
    summary: [
      "A sower scattered seed. Some fell on the path and birds ate it; some on rocky ground, sprouting quickly and withering; some among thorns that choked it; and some on good soil, producing a great harvest.",
      "Jesus explained that the seed is the word of the kingdom, and the soils are the hearts that hear it.",
      "The good soil is the one who hears the word, understands it and bears fruit with patience.",
    ],
    characters: ["Jesus", "The sower", "The crowds"],
    lessons: ["How we hear matters.", "God's word bears fruit in receptive hearts."],
    related: ["MAT.13", "MRK.4", "LUK.8"],
    scene: { motif: "field", time: "day" },
  },
  {
    slug: "last-supper-and-cross", title: "The Last Supper and the Cross", category: "Crucifixion", passage: "John 13; 18–19; Luke 22–23", start: "JHN.19", seed: 127,
    summary: [
      "On the night He was betrayed, Jesus washed His disciples' feet and shared the Passover with them, giving them bread and wine as His body and blood of the new covenant.",
      "In Gethsemane He prayed in anguish, “Not My will, but Yours, be done.” He was arrested, tried and condemned, and Peter denied knowing Him three times.",
      "Jesus was crucified at Golgotha between two criminals. He forgave those who crucified Him, promised paradise to a repentant thief, and cried, “It is finished.”",
    ],
    characters: ["Jesus", "Peter", "Judas", "Pilate", "Mary", "John"],
    lessons: ["Love serves and sacrifices.", "The cross is the price of our forgiveness."],
    related: ["JHN.13", "LUK.22", "LUK.23", "JHN.19", "ISA.53"],
    scene: { motif: "cross", time: "storm" },
  },
  {
    slug: "resurrection", title: "The Resurrection", category: "Resurrection", passage: "Matthew 28; John 20", start: "JHN.20", seed: 128,
    summary: [
      "Early on the first day of the week, women came to the tomb with spices and found the stone rolled away. Angels told them, “He is not here; for He is risen.”",
      "Mary Magdalene wept outside the tomb until a man she thought was the gardener spoke her name, and she knew it was Jesus.",
      "That evening He appeared to His disciples, showed them His hands and side, and said, “Peace be with you.” A week later Thomas believed: “My Lord and my God!”",
    ],
    characters: ["Jesus", "Mary Magdalene", "Peter", "John", "Thomas"],
    lessons: ["Death is defeated.", "The risen Jesus knows us by name."],
    related: ["MAT.28", "LUK.24", "JHN.20", "1CO.15"],
    scene: { motif: "tomb", time: "dawn" },
  },
  {
    slug: "emmaus", title: "The Road to Emmaus", category: "Resurrection", passage: "Luke 24:13–35", start: "LUK.24", seed: 129,
    summary: [
      "Two discouraged disciples walked to Emmaus, talking about all that had happened. Jesus joined them, but they did not recognise Him.",
      "Beginning with Moses and all the Prophets, He explained the things concerning Himself in all the Scriptures.",
      "At supper He took bread, blessed and broke it, and their eyes were opened. They hurried back to Jerusalem: “Did not our heart burn within us?”",
    ],
    characters: ["Jesus", "Cleopas", "His companion"],
    lessons: ["All Scripture points to Christ.", "Jesus walks with us in our disappointment."],
    related: ["LUK.24"],
    scene: { motif: "road", time: "dusk" },
  },
  {
    slug: "pentecost", title: "Pentecost", category: "Apostles", passage: "Acts 1–2", start: "ACT.2", seed: 130,
    summary: [
      "Before ascending, Jesus told His disciples to wait in Jerusalem for the promise of the Father. Ten days later, on Pentecost, a sound like a rushing wind filled the house.",
      "Tongues of fire rested on each of them, and they began to speak in other languages. Pilgrims from many nations heard the wonderful works of God in their own tongues.",
      "Peter preached that Jesus, crucified, had been raised and made Lord and Christ. About three thousand believed and were baptised.",
    ],
    characters: ["Peter", "The apostles", "The crowd"],
    lessons: ["The Spirit empowers ordinary people.", "The gospel is for every nation."],
    related: ["ACT.1", "ACT.2", "JOL.2", "JHN.14"],
    scene: { motif: "fire", time: "day" },
  },
  {
    slug: "paul-conversion", title: "Paul on the Damascus Road", category: "Apostles", passage: "Acts 9", start: "ACT.9", seed: 131,
    summary: [
      "Saul of Tarsus was determined to stamp out the followers of Jesus. On the road to Damascus a light from heaven flashed around him and he fell to the ground.",
      "A voice said, “Saul, Saul, why are you persecuting Me?” It was Jesus. Blinded, Saul was led into the city, where he fasted and prayed.",
      "God sent Ananias to lay hands on him. Something like scales fell from his eyes, he was baptised, and immediately began proclaiming that Jesus is the Son of God.",
    ],
    characters: ["Paul", "Ananias", "Barnabas"],
    lessons: ["No one is beyond grace.", "God uses unlikely messengers."],
    related: ["ACT.9", "ACT.22", "GAL.1"],
    scene: { motif: "light", time: "day" },
  },
  {
    slug: "early-church", title: "The First Believers", category: "Early Church", passage: "Acts 2:42–47; 4", start: "ACT.4", seed: 132,
    summary: [
      "The first believers devoted themselves to the apostles' teaching, fellowship, breaking of bread and prayer. They shared their possessions so that no one was in need.",
      "When Peter and John healed a lame man at the temple gate, they were arrested. Before the council they boldly declared there is no other name by which we must be saved.",
      "Released, they prayed for boldness, the place was shaken, and they continued speaking God's word with courage.",
    ],
    characters: ["Peter", "John", "Barnabas"],
    lessons: ["Community is central to faith.", "Prayer brings boldness."],
    related: ["ACT.2", "ACT.3", "ACT.4"],
    scene: { motif: "temple", time: "dawn" },
  },
  {
    slug: "paul-shipwreck", title: "Paul's Journey to Rome", category: "Early Church", passage: "Acts 27–28", start: "ACT.27", seed: 133,
    summary: [
      "Paul, a prisoner, sailed for Rome to appeal to Caesar. A great storm drove the ship for two weeks until all hope seemed lost.",
      "Paul stood up and encouraged everyone: an angel had told him that not one life would be lost. The ship ran aground off Malta, and all reached shore safely.",
      "At last Paul reached Rome, where under house arrest he welcomed all who came to him, preaching the kingdom of God with all confidence.",
    ],
    characters: ["Paul", "Luke", "Julius the centurion"],
    lessons: ["God's purposes prevail through storms.", "Faith steadies others."],
    related: ["ACT.27", "ACT.28"],
    scene: { motif: "boat", time: "storm", water: true },
  },
  {
    slug: "new-jerusalem", title: "A New Heaven and a New Earth", category: "Revelation", passage: "Revelation 21–22", start: "REV.21", seed: 134,
    summary: [
      "John saw a new heaven and a new earth, and the holy city, New Jerusalem, coming down out of heaven from God, prepared as a bride.",
      "A loud voice declared that God's dwelling is now with His people. He will wipe away every tear; there will be no more death, sorrow, crying or pain.",
      "The city shone with the glory of God. A river of the water of life flowed from His throne, and the tree of life grew for the healing of the nations. “Surely I am coming quickly.”",
    ],
    characters: ["John", "God", "The Lamb"],
    lessons: ["The story ends with God dwelling with us.", "All things will be made new."],
    related: ["REV.21", "REV.22", "ISA.65", "GEN.2"],
    scene: { motif: "city", time: "dawn" },
  },
];

export const STORY_BY_SLUG = new Map(STORIES.map((s) => [s.slug, s]));
