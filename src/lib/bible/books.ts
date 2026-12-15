/**
 * Canon metadata for the 66 books of the Protestant Bible.
 *
 * The introductions, background notes and author notes below are original
 * editorial summaries written for this site. They are NOT Scripture text and
 * are never shown as NKJV.
 *
 * `id` is the USFM / API.Bible book code, which the scripture providers use.
 */

export type Testament = "OT" | "NT";

export type Section =
  | "Law"
  | "History"
  | "Wisdom & Poetry"
  | "Major Prophets"
  | "Minor Prophets"
  | "Gospels"
  | "Acts"
  | "Pauline Epistles"
  | "General Epistles"
  | "Prophecy";

export type Motif =
  | "dawn"
  | "flame"
  | "tablets"
  | "tent"
  | "wilderness"
  | "walls"
  | "sword"
  | "wheat"
  | "crown"
  | "temple"
  | "scroll"
  | "harp"
  | "lamp"
  | "vine"
  | "rose"
  | "tears"
  | "wheels"
  | "lion"
  | "wave"
  | "dove"
  | "cross"
  | "fish"
  | "ship"
  | "letter"
  | "anchor"
  | "star"
  | "city";

export interface BookMeta {
  id: string; // USFM code, e.g. GEN
  slug: string; // URL slug, e.g. genesis
  name: string; // Display name
  short: string; // Short label, e.g. Gen
  testament: Testament;
  section: Section;
  chapters: number;
  author: string;
  date: string;
  intro: string;
  background: string;
  keyThemes: string[];
  motif: Motif;
}

export const BOOKS: BookMeta[] = [
  // ───────────────────────── LAW ─────────────────────────
  {
    id: "GEN", slug: "genesis", name: "Genesis", short: "Gen", testament: "OT", section: "Law", chapters: 50,
    author: "Traditionally attributed to Moses",
    date: "Events from creation to c. 1800 BC; composed traditionally c. 1440–1400 BC",
    intro: "The book of beginnings: the creation of the heavens and the earth, the first human family, the fall, the flood, and the calling of Abraham, whose family God promises to bless and through whom all nations will be blessed.",
    background: "Genesis moves from universal history (chapters 1–11) to the story of one family across four generations: Abraham, Isaac, Jacob and Joseph. It closes with Israel's family settled in Egypt, setting the stage for the Exodus.",
    keyThemes: ["Creation", "Covenant", "Promise", "Providence"], motif: "dawn",
  },
  {
    id: "EXO", slug: "exodus", name: "Exodus", short: "Exod", testament: "OT", section: "Law", chapters: 40,
    author: "Traditionally attributed to Moses",
    date: "Events c. 15th or 13th century BC",
    intro: "God hears the cry of His enslaved people, raises up Moses, and delivers Israel from Egypt with mighty signs. At Sinai He gives His law and comes to dwell among them in the tabernacle.",
    background: "Exodus spans Israel's oppression in Egypt, the ten plagues and Passover, the crossing of the Red Sea, the covenant at Mount Sinai, and the detailed building of the tabernacle, where God's glory fills the tent.",
    keyThemes: ["Deliverance", "Law", "Presence", "Worship"], motif: "flame",
  },
  {
    id: "LEV", slug: "leviticus", name: "Leviticus", short: "Lev", testament: "OT", section: "Law", chapters: 27,
    author: "Traditionally attributed to Moses",
    date: "Given at Sinai, c. 15th or 13th century BC",
    intro: "A manual of holiness for a people living near a holy God: sacrifices, priesthood, purity, feasts and the Day of Atonement, summed up in the call, “Be holy, for I am holy.”",
    background: "Leviticus was given while Israel camped at Sinai. It instructs the Levitical priests and the people in worship and everyday life, and introduces the sacrificial system that the New Testament sees fulfilled in Christ.",
    keyThemes: ["Holiness", "Atonement", "Sacrifice", "Priesthood"], motif: "tent",
  },
  {
    id: "NUM", slug: "numbers", name: "Numbers", short: "Num", testament: "OT", section: "Law", chapters: 36,
    author: "Traditionally attributed to Moses",
    date: "Covers roughly forty years of wilderness wandering",
    intro: "Named for its two censuses, Numbers tells of Israel's journey from Sinai to the edge of Canaan: of unbelief and rebellion, of forty years in the wilderness, and of God's patient faithfulness.",
    background: "A generation that refused to enter the promised land dies in the desert, while a new generation is prepared to inherit it. Memorable episodes include the twelve spies, the bronze serpent and Balaam's blessing.",
    keyThemes: ["Faithfulness", "Unbelief", "Guidance", "Discipline"], motif: "wilderness",
  },
  {
    id: "DEU", slug: "deuteronomy", name: "Deuteronomy", short: "Deut", testament: "OT", section: "Law", chapters: 34,
    author: "Traditionally attributed to Moses (the account of his death added later)",
    date: "Delivered on the plains of Moab before the conquest",
    intro: "Moses' farewell sermons to a new generation: a retelling of the law and a call to love the Lord with all the heart, soul and strength, and to choose life.",
    background: "Standing on the plains of Moab, Moses renews the covenant before Israel crosses the Jordan. The book contains the Shema (6:4–5) and ends with Moses viewing the land from Mount Nebo.",
    keyThemes: ["Covenant", "Love for God", "Obedience", "Remembrance"], motif: "tablets",
  },

  // ───────────────────────── HISTORY ─────────────────────────
  {
    id: "JOS", slug: "joshua", name: "Joshua", short: "Josh", testament: "OT", section: "History", chapters: 24,
    author: "Traditionally attributed to Joshua, with later additions",
    date: "Events following Moses' death",
    intro: "Under Joshua's leadership Israel crosses the Jordan, sees the walls of Jericho fall, and receives its inheritance in the land God promised to Abraham.",
    background: "The book records the conquest and the division of Canaan among the twelve tribes. It closes with Joshua's challenge: “As for me and my house, we will serve the Lord.”",
    keyThemes: ["Courage", "Promise fulfilled", "Inheritance", "Faithfulness"], motif: "walls",
  },
  {
    id: "JDG", slug: "judges", name: "Judges", short: "Judg", testament: "OT", section: "History", chapters: 21,
    author: "Unknown; Jewish tradition suggests Samuel",
    date: "The period between Joshua and the monarchy",
    intro: "A turbulent age when “everyone did what was right in his own eyes.” Israel turns from God, suffers oppression, cries out, and is rescued by judges such as Deborah, Gideon and Samson.",
    background: "Judges traces a repeating cycle of sin, servitude, supplication and salvation, spiraling downward until the nation longs for a king.",
    keyThemes: ["Cycles of sin", "Deliverance", "Leadership", "Mercy"], motif: "sword",
  },
  {
    id: "RUT", slug: "ruth", name: "Ruth", short: "Ruth", testament: "OT", section: "History", chapters: 4,
    author: "Unknown",
    date: "Set in the days of the judges",
    intro: "A quiet, luminous story of loyalty and redemption. Ruth the Moabitess clings to her mother-in-law Naomi, gleans in the fields of Boaz, and becomes an ancestor of King David.",
    background: "Set against the dark backdrop of Judges, Ruth shows God's providence in ordinary lives and introduces the idea of the kinsman-redeemer.",
    keyThemes: ["Loyalty", "Redemption", "Providence", "Kindness"], motif: "wheat",
  },
  {
    id: "1SA", slug: "1-samuel", name: "1 Samuel", short: "1 Sam", testament: "OT", section: "History", chapters: 31,
    author: "Unknown; draws on records of Samuel, Nathan and Gad",
    date: "c. 1100–1010 BC",
    intro: "Israel moves from judges to kings. The prophet Samuel anoints Saul, whose reign falters, and then David, the shepherd who defeats Goliath and waits patiently for God's timing.",
    background: "The book contrasts Saul's outward stature with David's heart for God, reminding readers that “the Lord looks at the heart.”",
    keyThemes: ["Kingship", "Obedience", "The heart", "God's choice"], motif: "crown",
  },
  {
    id: "2SA", slug: "2-samuel", name: "2 Samuel", short: "2 Sam", testament: "OT", section: "History", chapters: 24,
    author: "Unknown",
    date: "c. 1010–970 BC",
    intro: "The reign of David: his triumphs, God's everlasting covenant with his house, his grievous sin with Bathsheba, and the sorrowful consequences within his family.",
    background: "2 Samuel presents David as both the model king and a fallible man, and records the Davidic covenant (chapter 7) that anticipates the Messiah.",
    keyThemes: ["Covenant", "Repentance", "Kingship", "Consequences"], motif: "harp",
  },
  {
    id: "1KI", slug: "1-kings", name: "1 Kings", short: "1 Kgs", testament: "OT", section: "History", chapters: 22,
    author: "Unknown",
    date: "c. 970–850 BC",
    intro: "Solomon's wisdom and the glory of the temple give way to a divided kingdom. The prophet Elijah confronts Ahab and the prophets of Baal on Mount Carmel.",
    background: "1 Kings evaluates each king by faithfulness to God. After Solomon, the kingdom splits into Israel in the north and Judah in the south.",
    keyThemes: ["Wisdom", "Worship", "Idolatry", "Prophetic voice"], motif: "temple",
  },
  {
    id: "2KI", slug: "2-kings", name: "2 Kings", short: "2 Kgs", testament: "OT", section: "History", chapters: 25,
    author: "Unknown",
    date: "c. 850–560 BC",
    intro: "Elisha's ministry, the long decline of both kingdoms, the fall of Samaria to Assyria and finally of Jerusalem to Babylon, with flashes of reform under Hezekiah and Josiah.",
    background: "2 Kings explains the exile as the result of persistent covenant unfaithfulness, yet ends with a glimmer of hope as David's heir is released from prison.",
    keyThemes: ["Judgment", "Reform", "Exile", "Hope"], motif: "flame",
  },
  {
    id: "1CH", slug: "1-chronicles", name: "1 Chronicles", short: "1 Chr", testament: "OT", section: "History", chapters: 29,
    author: "Traditionally attributed to Ezra",
    date: "Written after the exile, c. 450–400 BC",
    intro: "A retelling of Israel's story for those returning from exile, beginning with genealogies from Adam and focusing on David and his preparations for the temple.",
    background: "Chronicles reminds a small post-exilic community of its roots, its worship and God's promises to David's line.",
    keyThemes: ["Heritage", "Worship", "Davidic promise", "Identity"], motif: "scroll",
  },
  {
    id: "2CH", slug: "2-chronicles", name: "2 Chronicles", short: "2 Chr", testament: "OT", section: "History", chapters: 36,
    author: "Traditionally attributed to Ezra",
    date: "Written after the exile",
    intro: "From Solomon's dedication of the temple to the decree of Cyrus, 2 Chronicles follows the kings of Judah and highlights seasons of humble repentance and renewal.",
    background: "It contains the well-loved promise of 7:14 and ends with an invitation to rebuild the house of God.",
    keyThemes: ["Temple", "Repentance", "Revival", "Restoration"], motif: "temple",
  },
  {
    id: "EZR", slug: "ezra", name: "Ezra", short: "Ezra", testament: "OT", section: "History", chapters: 10,
    author: "Traditionally attributed to Ezra",
    date: "c. 538–457 BC",
    intro: "The exiles return from Babylon to rebuild the temple, and Ezra the scribe leads a spiritual renewal grounded in the Law of God.",
    background: "Ezra records two returns: one under Zerubbabel to rebuild the temple and a later one under Ezra himself to restore covenant faithfulness.",
    keyThemes: ["Return", "Rebuilding", "Scripture", "Renewal"], motif: "scroll",
  },
  {
    id: "NEH", slug: "nehemiah", name: "Nehemiah", short: "Neh", testament: "OT", section: "History", chapters: 13,
    author: "Nehemiah, with Ezra's possible involvement",
    date: "c. 445–430 BC",
    intro: "A cupbearer to the Persian king prays, plans and leads the rebuilding of Jerusalem's walls in fifty-two days, despite fierce opposition.",
    background: "Nehemiah is a model of prayerful leadership. The book also records the public reading of the Law and the people's renewed covenant.",
    keyThemes: ["Prayer", "Leadership", "Perseverance", "Restoration"], motif: "walls",
  },
  {
    id: "EST", slug: "esther", name: "Esther", short: "Esth", testament: "OT", section: "History", chapters: 10,
    author: "Unknown",
    date: "Set in the Persian court, c. 483–473 BC",
    intro: "A Jewish orphan becomes queen of Persia and risks her life to save her people from destruction, perhaps having come to the kingdom “for such a time as this.”",
    background: "God's name never appears in Esther, yet His providence is woven through every turn of the story, which explains the origin of the Feast of Purim.",
    keyThemes: ["Providence", "Courage", "Deliverance", "Reversal"], motif: "crown",
  },

  // ───────────────────────── WISDOM & POETRY ─────────────────────────
  {
    id: "JOB", slug: "job", name: "Job", short: "Job", testament: "OT", section: "Wisdom & Poetry", chapters: 42,
    author: "Unknown",
    date: "Setting patriarchal; date of writing uncertain",
    intro: "A blameless man loses everything and wrestles honestly with suffering. His friends offer easy answers, but God Himself answers from the whirlwind.",
    background: "Job is a profound poetic exploration of suffering, justice and the sovereignty of God, ending with Job's restoration and a deeper knowledge of God.",
    keyThemes: ["Suffering", "Sovereignty", "Faith", "Wisdom"], motif: "wilderness",
  },
  {
    id: "PSA", slug: "psalms", name: "Psalms", short: "Ps", testament: "OT", section: "Wisdom & Poetry", chapters: 150,
    author: "David, Asaph, the sons of Korah, Solomon, Moses and others",
    date: "Composed over roughly a thousand years",
    intro: "Israel's songbook and prayer book: 150 songs of praise, lament, thanksgiving, trust and longing that give voice to every season of the soul.",
    background: "The Psalms are arranged in five books, each ending with a doxology. Jesus and the apostles quote them more than any other Old Testament book.",
    keyThemes: ["Praise", "Lament", "Trust", "Kingship of God"], motif: "harp",
  },
  {
    id: "PRO", slug: "proverbs", name: "Proverbs", short: "Prov", testament: "OT", section: "Wisdom & Poetry", chapters: 31,
    author: "Mainly Solomon, with Agur and Lemuel",
    date: "c. 970–700 BC",
    intro: "Concise wisdom for daily life, beginning with this foundation: “The fear of the Lord is the beginning of knowledge.”",
    background: "Proverbs contrasts the paths of wisdom and folly in speech, work, friendship, money and family, and closes with a portrait of the virtuous woman.",
    keyThemes: ["Wisdom", "The fear of the Lord", "Character", "Speech"], motif: "lamp",
  },
  {
    id: "ECC", slug: "ecclesiastes", name: "Ecclesiastes", short: "Eccl", testament: "OT", section: "Wisdom & Poetry", chapters: 12,
    author: "“The Preacher,” traditionally Solomon",
    date: "Traditionally 10th century BC",
    intro: "An honest search for meaning “under the sun” that finds every pursuit fleeting apart from God, and concludes: fear God and keep His commandments.",
    background: "Ecclesiastes includes the famous poem “To everything there is a season” (chapter 3) and invites readers to enjoy God's gifts with humility.",
    keyThemes: ["Meaning", "Mortality", "Contentment", "Fear of God"], motif: "wave",
  },
  {
    id: "SNG", slug: "song-of-solomon", name: "Song of Solomon", short: "Song", testament: "OT", section: "Wisdom & Poetry", chapters: 8,
    author: "Traditionally Solomon",
    date: "Traditionally 10th century BC",
    intro: "A lyrical celebration of love between a bride and her beloved, full of gardens, vineyards and spring.",
    background: "The Song honors faithful love. Jewish and Christian readers have also long seen in it a picture of God's love for His people.",
    keyThemes: ["Love", "Beauty", "Devotion", "Faithfulness"], motif: "rose",
  },

  // ───────────────────────── MAJOR PROPHETS ─────────────────────────
  {
    id: "ISA", slug: "isaiah", name: "Isaiah", short: "Isa", testament: "OT", section: "Major Prophets", chapters: 66,
    author: "Isaiah son of Amoz",
    date: "Ministry c. 740–680 BC",
    intro: "The grandest of the prophets: visions of God's holiness, warnings of judgment, and radiant promises of comfort, of the Suffering Servant, and of new heavens and a new earth.",
    background: "Isaiah ministered in Jerusalem through the reigns of four kings. The New Testament quotes him often as foretelling the Messiah.",
    keyThemes: ["Holiness", "Salvation", "Messiah", "Comfort"], motif: "flame",
  },
  {
    id: "JER", slug: "jeremiah", name: "Jeremiah", short: "Jer", testament: "OT", section: "Major Prophets", chapters: 52,
    author: "Jeremiah, with his scribe Baruch",
    date: "Ministry c. 627–580 BC",
    intro: "The weeping prophet warns Judah for forty years before Jerusalem falls, yet also promises a new covenant written on the heart.",
    background: "Jeremiah suffered rejection, imprisonment and grief, but his words of hope (29:11; 31:31–34) have comforted generations.",
    keyThemes: ["Judgment", "New covenant", "Faithfulness", "Hope"], motif: "tears",
  },
  {
    id: "LAM", slug: "lamentations", name: "Lamentations", short: "Lam", testament: "OT", section: "Major Prophets", chapters: 5,
    author: "Traditionally Jeremiah",
    date: "Shortly after 586 BC",
    intro: "Five poems of grief over fallen Jerusalem, at whose center shines the confession, “Great is Your faithfulness.”",
    background: "Most of the poems are acrostics, ordered by the Hebrew alphabet, giving structure to overwhelming sorrow.",
    keyThemes: ["Grief", "Faithfulness", "Mercy", "Repentance"], motif: "tears",
  },
  {
    id: "EZK", slug: "ezekiel", name: "Ezekiel", short: "Ezek", testament: "OT", section: "Major Prophets", chapters: 48,
    author: "Ezekiel son of Buzi, a priest",
    date: "Ministry c. 593–571 BC in Babylon",
    intro: "A priest among the exiles sees the glory of God on wheels of fire, the valley of dry bones brought to life, and a river of life flowing from a renewed temple.",
    background: "Ezekiel's vivid visions and sign-acts explain Jerusalem's fall and promise a new heart and a new spirit for God's people.",
    keyThemes: ["Glory of God", "Renewal", "Responsibility", "Restoration"], motif: "wheels",
  },
  {
    id: "DAN", slug: "daniel", name: "Daniel", short: "Dan", testament: "OT", section: "Major Prophets", chapters: 12,
    author: "Daniel",
    date: "Set c. 605–530 BC in Babylon and Persia",
    intro: "Faithfulness in a foreign court: the fiery furnace, the lions' den, and visions of kingdoms that rise and fall before the everlasting kingdom of God.",
    background: "The first half of Daniel tells stories of courage; the second half records apocalyptic visions, including the Son of Man coming with the clouds.",
    keyThemes: ["Faithfulness", "Sovereignty", "Prophecy", "Courage"], motif: "lion",
  },

  // ───────────────────────── MINOR PROPHETS ─────────────────────────
  {
    id: "HOS", slug: "hosea", name: "Hosea", short: "Hos", testament: "OT", section: "Minor Prophets", chapters: 14,
    author: "Hosea son of Beeri", date: "Ministry c. 755–715 BC",
    intro: "Commanded to marry an unfaithful wife, Hosea lives out God's relentless love for wayward Israel.",
    background: "Hosea prophesied to the northern kingdom in its final decades, calling it to return to the Lord who heals.",
    keyThemes: ["Steadfast love", "Unfaithfulness", "Return", "Healing"], motif: "dove",
  },
  {
    id: "JOL", slug: "joel", name: "Joel", short: "Joel", testament: "OT", section: "Minor Prophets", chapters: 3,
    author: "Joel son of Pethuel", date: "Uncertain",
    intro: "A devastating locust plague becomes a call to repentance and a promise that God will pour out His Spirit on all flesh.",
    background: "Peter quotes Joel 2 on the day of Pentecost.",
    keyThemes: ["Day of the Lord", "Repentance", "Holy Spirit", "Restoration"], motif: "wilderness",
  },
  {
    id: "AMO", slug: "amos", name: "Amos", short: "Amos", testament: "OT", section: "Minor Prophets", chapters: 9,
    author: "Amos, a shepherd of Tekoa", date: "c. 760 BC",
    intro: "A shepherd from Judah thunders against Israel's injustice: “Let justice run down like water.”",
    background: "Amos preached during a time of prosperity in the north, exposing complacency and oppression of the poor.",
    keyThemes: ["Justice", "Righteousness", "Judgment", "Restoration"], motif: "wave",
  },
  {
    id: "OBA", slug: "obadiah", name: "Obadiah", short: "Obad", testament: "OT", section: "Minor Prophets", chapters: 1,
    author: "Obadiah", date: "Likely after 586 BC",
    intro: "The shortest Old Testament book announces judgment on proud Edom and the coming kingdom of the Lord.",
    background: "Edom, descended from Esau, rejoiced at Jerusalem's fall; Obadiah declares that pride goes before destruction.",
    keyThemes: ["Pride", "Justice", "Kingdom of God"], motif: "walls",
  },
  {
    id: "JON", slug: "jonah", name: "Jonah", short: "Jonah", testament: "OT", section: "Minor Prophets", chapters: 4,
    author: "Traditionally Jonah", date: "8th century BC setting",
    intro: "A reluctant prophet runs from God, is swallowed by a great fish, and learns that God's compassion reaches even Israel's enemies in Nineveh.",
    background: "Jesus referred to the sign of Jonah as a picture of His death and resurrection.",
    keyThemes: ["Mercy", "Obedience", "Repentance", "God's compassion"], motif: "fish",
  },
  {
    id: "MIC", slug: "micah", name: "Micah", short: "Mic", testament: "OT", section: "Minor Prophets", chapters: 7,
    author: "Micah of Moresheth", date: "c. 735–700 BC",
    intro: "Micah names Bethlehem as the birthplace of a coming ruler and sums up true religion: do justly, love mercy, walk humbly with God.",
    background: "A contemporary of Isaiah, Micah addressed both Samaria and Jerusalem.",
    keyThemes: ["Justice", "Mercy", "Humility", "Messiah"], motif: "star",
  },
  {
    id: "NAM", slug: "nahum", name: "Nahum", short: "Nah", testament: "OT", section: "Minor Prophets", chapters: 3,
    author: "Nahum the Elkoshite", date: "c. 663–612 BC",
    intro: "A poem of judgment against cruel Nineveh, and comfort for the oppressed: “The Lord is good, a stronghold in the day of trouble.”",
    background: "Nineveh, which repented in Jonah's day, had returned to violence; it fell in 612 BC.",
    keyThemes: ["Justice", "God's power", "Refuge"], motif: "wave",
  },
  {
    id: "HAB", slug: "habakkuk", name: "Habakkuk", short: "Hab", testament: "OT", section: "Minor Prophets", chapters: 3,
    author: "Habakkuk", date: "c. 609–598 BC",
    intro: "A prophet questions God about injustice, waits on his watchtower, and learns that “the just shall live by his faith.”",
    background: "The book ends with a soaring prayer of trust even when the fig tree does not blossom.",
    keyThemes: ["Faith", "Questions", "Trust", "Joy"], motif: "walls",
  },
  {
    id: "ZEP", slug: "zephaniah", name: "Zephaniah", short: "Zeph", testament: "OT", section: "Minor Prophets", chapters: 3,
    author: "Zephaniah, a descendant of Hezekiah", date: "c. 640–620 BC",
    intro: "Warnings of the day of the Lord give way to the tender image of God rejoicing over His people with singing.",
    background: "Zephaniah prophesied during Josiah's reign, likely encouraging his reforms.",
    keyThemes: ["Day of the Lord", "Humility", "Joy", "Restoration"], motif: "harp",
  },
  {
    id: "HAG", slug: "haggai", name: "Haggai", short: "Hag", testament: "OT", section: "Minor Prophets", chapters: 2,
    author: "Haggai", date: "520 BC",
    intro: "Haggai stirs the returned exiles to stop neglecting God's house and finish rebuilding the temple.",
    background: "His four dated messages were delivered within a few months and led to renewed work on the temple.",
    keyThemes: ["Priorities", "Rebuilding", "Presence of God"], motif: "temple",
  },
  {
    id: "ZEC", slug: "zechariah", name: "Zechariah", short: "Zech", testament: "OT", section: "Minor Prophets", chapters: 14,
    author: "Zechariah son of Berechiah", date: "c. 520–480 BC",
    intro: "Night visions and messianic prophecies, including the King coming to Jerusalem, lowly and riding on a donkey.",
    background: "A contemporary of Haggai, Zechariah encouraged the rebuilding with visions of God's future glory.",
    keyThemes: ["Hope", "Messiah", "Restoration", "Holiness"], motif: "lamp",
  },
  {
    id: "MAL", slug: "malachi", name: "Malachi", short: "Mal", testament: "OT", section: "Minor Prophets", chapters: 4,
    author: "Malachi (“my messenger”)", date: "c. 450–430 BC",
    intro: "The final Old Testament prophet confronts careless worship and promises a messenger who will prepare the way of the Lord.",
    background: "Written in a question-and-answer style, Malachi closes the Old Testament looking forward to the Sun of Righteousness.",
    keyThemes: ["Faithfulness", "Worship", "Covenant", "Expectation"], motif: "dawn",
  },

  // ───────────────────────── GOSPELS ─────────────────────────
  {
    id: "MAT", slug: "matthew", name: "Matthew", short: "Matt", testament: "NT", section: "Gospels", chapters: 28,
    author: "Matthew (Levi), the tax collector and apostle", date: "c. AD 50–70",
    intro: "Jesus as the promised King of Israel, who fulfills the Law and the Prophets, teaches the Sermon on the Mount, and sends His disciples to all nations.",
    background: "Written with Jewish readers in mind, Matthew is arranged around five great discourses and cites Old Testament prophecy throughout.",
    keyThemes: ["Kingdom of heaven", "Fulfillment", "Discipleship", "Messiah"], motif: "crown",
  },
  {
    id: "MRK", slug: "mark", name: "Mark", short: "Mark", testament: "NT", section: "Gospels", chapters: 16,
    author: "John Mark, traditionally drawing on Peter's preaching", date: "c. AD 55–65",
    intro: "The swiftest Gospel: Jesus the Servant moves “immediately” from miracle to miracle toward the cross, giving His life as a ransom for many.",
    background: "Likely written for believers in Rome, Mark emphasizes Jesus' deeds and the cost of following Him.",
    keyThemes: ["Servanthood", "Authority", "Suffering", "Faith"], motif: "lion",
  },
  {
    id: "LUK", slug: "luke", name: "Luke", short: "Luke", testament: "NT", section: "Gospels", chapters: 24,
    author: "Luke the physician, companion of Paul", date: "c. AD 60–62",
    intro: "An orderly account of Jesus, the Savior of all people: the nativity, the parables of the lost, compassion for outsiders, and the road to Emmaus.",
    background: "Luke researched carefully and wrote for Theophilus. His Gospel is the first of a two-volume work completed in Acts.",
    keyThemes: ["Salvation", "Compassion", "Prayer", "Joy"], motif: "star",
  },
  {
    id: "JHN", slug: "john", name: "John", short: "John", testament: "NT", section: "Gospels", chapters: 21,
    author: "John the apostle, “the disciple whom Jesus loved”", date: "c. AD 85–95",
    intro: "“In the beginning was the Word.” John reveals Jesus as the eternal Son through seven signs and the “I am” sayings, written so that readers may believe and have life.",
    background: "John's Gospel is reflective and theological, with extended conversations and the Upper Room discourse (chapters 13–17).",
    keyThemes: ["Belief", "Eternal life", "Light", "Love"], motif: "dove",
  },

  // ───────────────────────── ACTS ─────────────────────────
  {
    id: "ACT", slug: "acts", name: "Acts", short: "Acts", testament: "NT", section: "Acts", chapters: 28,
    author: "Luke", date: "c. AD 62",
    intro: "The risen Jesus ascends, the Holy Spirit comes at Pentecost, and the gospel spreads from Jerusalem to Judea, Samaria and the ends of the earth.",
    background: "Acts follows Peter in the early chapters and Paul's missionary journeys in the later chapters, ending with Paul preaching in Rome.",
    keyThemes: ["Holy Spirit", "Mission", "Church", "Witness"], motif: "ship",
  },

  // ───────────────────────── PAULINE EPISTLES ─────────────────────────
  {
    id: "ROM", slug: "romans", name: "Romans", short: "Rom", testament: "NT", section: "Pauline Epistles", chapters: 16,
    author: "Paul", date: "c. AD 57",
    intro: "Paul's fullest explanation of the gospel: all have sinned, all may be justified by faith, and nothing can separate believers from the love of God.",
    background: "Written from Corinth to a church Paul had not yet visited, Romans has shaped Christian thought more than almost any other letter.",
    keyThemes: ["Righteousness", "Faith", "Grace", "New life"], motif: "letter",
  },
  {
    id: "1CO", slug: "1-corinthians", name: "1 Corinthians", short: "1 Cor", testament: "NT", section: "Pauline Epistles", chapters: 16,
    author: "Paul", date: "c. AD 55",
    intro: "Pastoral counsel to a gifted but divided church, including the great chapter on love and the hope of resurrection.",
    background: "Corinth was a wealthy port city; Paul addresses factions, morality, worship and spiritual gifts.",
    keyThemes: ["Unity", "Love", "Resurrection", "Holiness"], motif: "letter",
  },
  {
    id: "2CO", slug: "2-corinthians", name: "2 Corinthians", short: "2 Cor", testament: "NT", section: "Pauline Epistles", chapters: 13,
    author: "Paul", date: "c. AD 56",
    intro: "Paul's most personal letter: treasure in jars of clay, comfort in affliction, and strength made perfect in weakness.",
    background: "Paul defends his ministry against critics and encourages generous giving.",
    keyThemes: ["Comfort", "Weakness and strength", "Reconciliation", "Generosity"], motif: "letter",
  },
  {
    id: "GAL", slug: "galatians", name: "Galatians", short: "Gal", testament: "NT", section: "Pauline Epistles", chapters: 6,
    author: "Paul", date: "c. AD 49–55",
    intro: "A passionate defense of freedom in Christ: justification by faith, not by works of the law, and life led by the Spirit.",
    background: "Paul writes to churches being pressured to adopt the law as a condition of acceptance.",
    keyThemes: ["Freedom", "Grace", "Faith", "Fruit of the Spirit"], motif: "letter",
  },
  {
    id: "EPH", slug: "ephesians", name: "Ephesians", short: "Eph", testament: "NT", section: "Pauline Epistles", chapters: 6,
    author: "Paul", date: "c. AD 60–62",
    intro: "Every spiritual blessing in Christ, salvation by grace through faith, one new people in Him, and the armor of God.",
    background: "One of Paul's prison letters, likely circulated among several churches in Asia Minor.",
    keyThemes: ["Grace", "Unity", "The church", "Spiritual warfare"], motif: "letter",
  },
  {
    id: "PHP", slug: "philippians", name: "Philippians", short: "Phil", testament: "NT", section: "Pauline Epistles", chapters: 4,
    author: "Paul", date: "c. AD 61",
    intro: "A letter of joy from prison: to live is Christ, to have the mind of Christ, and to find peace that surpasses understanding.",
    background: "Paul thanks a beloved church for its partnership and support.",
    keyThemes: ["Joy", "Humility", "Contentment", "Peace"], motif: "letter",
  },
  {
    id: "COL", slug: "colossians", name: "Colossians", short: "Col", testament: "NT", section: "Pauline Epistles", chapters: 4,
    author: "Paul", date: "c. AD 60–62",
    intro: "Christ is supreme over all creation and sufficient for every need; therefore set your mind on things above.",
    background: "Paul answers teaching that diminished Christ, presenting Him as the image of the invisible God.",
    keyThemes: ["Supremacy of Christ", "New life", "Wisdom"], motif: "letter",
  },
  {
    id: "1TH", slug: "1-thessalonians", name: "1 Thessalonians", short: "1 Thess", testament: "NT", section: "Pauline Epistles", chapters: 5,
    author: "Paul", date: "c. AD 50–51",
    intro: "Encouragement to a young church: faith, love and hope, and comfort about those who have died in Christ.",
    background: "Among Paul's earliest letters, written shortly after he was forced to leave Thessalonica.",
    keyThemes: ["Hope", "Holiness", "Second coming", "Encouragement"], motif: "letter",
  },
  {
    id: "2TH", slug: "2-thessalonians", name: "2 Thessalonians", short: "2 Thess", testament: "NT", section: "Pauline Epistles", chapters: 3,
    author: "Paul", date: "c. AD 51–52",
    intro: "Clarifying the day of the Lord and urging the church to stand firm and keep working faithfully.",
    background: "Written soon after the first letter to correct confusion about Christ's return.",
    keyThemes: ["Perseverance", "Second coming", "Diligence"], motif: "letter",
  },
  {
    id: "1TI", slug: "1-timothy", name: "1 Timothy", short: "1 Tim", testament: "NT", section: "Pauline Epistles", chapters: 6,
    author: "Paul", date: "c. AD 62–64",
    intro: "Guidance for a young pastor in Ephesus on sound teaching, prayer, church leadership and godliness with contentment.",
    background: "One of the Pastoral Epistles, addressed to Paul's “true son in the faith.”",
    keyThemes: ["Sound doctrine", "Leadership", "Godliness"], motif: "letter",
  },
  {
    id: "2TI", slug: "2-timothy", name: "2 Timothy", short: "2 Tim", testament: "NT", section: "Pauline Epistles", chapters: 4,
    author: "Paul", date: "c. AD 66–67",
    intro: "Paul's final letter: guard the gospel, endure hardship, preach the word. “I have fought the good fight.”",
    background: "Written from a Roman prison shortly before Paul's martyrdom.",
    keyThemes: ["Faithfulness", "Scripture", "Endurance"], motif: "letter",
  },
  {
    id: "TIT", slug: "titus", name: "Titus", short: "Titus", testament: "NT", section: "Pauline Epistles", chapters: 3,
    author: "Paul", date: "c. AD 63–65",
    intro: "Instructions for establishing churches in Crete, showing how grace trains believers to live godly lives.",
    background: "Titus was a Gentile coworker of Paul left to appoint elders in Crete.",
    keyThemes: ["Grace", "Good works", "Leadership"], motif: "letter",
  },
  {
    id: "PHM", slug: "philemon", name: "Philemon", short: "Phlm", testament: "NT", section: "Pauline Epistles", chapters: 1,
    author: "Paul", date: "c. AD 60–62",
    intro: "A short, tender appeal asking Philemon to welcome back his runaway slave Onesimus as a beloved brother.",
    background: "A window into how the gospel reshapes relationships.",
    keyThemes: ["Forgiveness", "Reconciliation", "Brotherhood"], motif: "letter",
  },

  // ───────────────────────── GENERAL EPISTLES ─────────────────────────
  {
    id: "HEB", slug: "hebrews", name: "Hebrews", short: "Heb", testament: "NT", section: "General Epistles", chapters: 13,
    author: "Unknown", date: "Before AD 70",
    intro: "Jesus is better: better than angels, Moses and the old priesthood. The great hall of faith in chapter 11 calls readers to run with endurance.",
    background: "Written to believers tempted to turn back, Hebrews presents Christ as the great High Priest and final sacrifice.",
    keyThemes: ["Supremacy of Christ", "Faith", "Endurance", "Priesthood"], motif: "anchor",
  },
  {
    id: "JAS", slug: "james", name: "James", short: "Jas", testament: "NT", section: "General Epistles", chapters: 5,
    author: "James, the brother of Jesus", date: "c. AD 45–50",
    intro: "Practical wisdom for genuine faith: joy in trials, taming the tongue, caring for the poor, and faith that works.",
    background: "Possibly the earliest New Testament letter, echoing the Sermon on the Mount.",
    keyThemes: ["Living faith", "Wisdom", "Speech", "Endurance"], motif: "letter",
  },
  {
    id: "1PE", slug: "1-peter", name: "1 Peter", short: "1 Pet", testament: "NT", section: "General Epistles", chapters: 5,
    author: "Peter the apostle", date: "c. AD 62–64",
    intro: "Living hope for scattered believers who suffer for their faith, called to be a royal priesthood.",
    background: "Written to Christians across Asia Minor facing hostility.",
    keyThemes: ["Hope", "Suffering", "Holiness", "Identity"], motif: "letter",
  },
  {
    id: "2PE", slug: "2-peter", name: "2 Peter", short: "2 Pet", testament: "NT", section: "General Epistles", chapters: 3,
    author: "Peter the apostle", date: "c. AD 65–68",
    intro: "Grow in grace and knowledge, beware false teachers, and wait for the day of the Lord with patience.",
    background: "Peter's farewell letter, written knowing his death was near.",
    keyThemes: ["Growth", "Truth", "Patience"], motif: "letter",
  },
  {
    id: "1JN", slug: "1-john", name: "1 John", short: "1 John", testament: "NT", section: "General Epistles", chapters: 5,
    author: "John the apostle", date: "c. AD 85–95",
    intro: "God is light and God is love. John writes so that believers may know they have eternal life.",
    background: "A pastoral letter offering tests of genuine faith: belief, obedience and love.",
    keyThemes: ["Love", "Light", "Assurance", "Truth"], motif: "lamp",
  },
  {
    id: "2JN", slug: "2-john", name: "2 John", short: "2 John", testament: "NT", section: "General Epistles", chapters: 1,
    author: "John, “the elder”", date: "c. AD 85–95",
    intro: "A brief note to “the elect lady” urging love and faithfulness to the truth.",
    background: "Warns against welcoming teachers who deny that Christ came in the flesh.",
    keyThemes: ["Truth", "Love"], motif: "letter",
  },
  {
    id: "3JN", slug: "3-john", name: "3 John", short: "3 John", testament: "NT", section: "General Epistles", chapters: 1,
    author: "John, “the elder”", date: "c. AD 85–95",
    intro: "A personal letter commending Gaius for his hospitality to traveling believers.",
    background: "Contrasts generous Gaius with domineering Diotrephes.",
    keyThemes: ["Hospitality", "Truth"], motif: "letter",
  },
  {
    id: "JUD", slug: "jude", name: "Jude", short: "Jude", testament: "NT", section: "General Epistles", chapters: 1,
    author: "Jude, the brother of James", date: "c. AD 65–80",
    intro: "An urgent call to contend for the faith, ending with one of Scripture's most beautiful doxologies.",
    background: "Jude warns against those who turn grace into license.",
    keyThemes: ["Faithfulness", "Perseverance", "Praise"], motif: "letter",
  },

  // ───────────────────────── PROPHECY ─────────────────────────
  {
    id: "REV", slug: "revelation", name: "Revelation", short: "Rev", testament: "NT", section: "Prophecy", chapters: 22,
    author: "John, exiled on Patmos", date: "c. AD 95",
    intro: "The unveiling of Jesus Christ: letters to seven churches, the Lamb upon the throne, the defeat of evil, and the New Jerusalem where God wipes away every tear.",
    background: "Written in apocalyptic imagery to encourage persecuted churches that Christ reigns and will make all things new.",
    keyThemes: ["Victory", "Worship", "Judgment", "New creation"], motif: "city",
  },
];

export const BOOK_BY_SLUG = new Map(BOOKS.map((b) => [b.slug, b]));
export const BOOK_BY_ID = new Map(BOOKS.map((b) => [b.id, b]));

export const OLD_TESTAMENT = BOOKS.filter((b) => b.testament === "OT");
export const NEW_TESTAMENT = BOOKS.filter((b) => b.testament === "NT");

export const TOTAL_CHAPTERS = BOOKS.reduce((n, b) => n + b.chapters, 0); // 1189

export function getBook(slugOrId: string): BookMeta | undefined {
  return BOOK_BY_SLUG.get(slugOrId.toLowerCase()) ?? BOOK_BY_ID.get(slugOrId.toUpperCase());
}

/** Ordered list of every chapter in the canon. */
export function allChapters(): { book: BookMeta; chapter: number; index: number }[] {
  const out: { book: BookMeta; chapter: number; index: number }[] = [];
  let i = 0;
  for (const book of BOOKS) for (let c = 1; c <= book.chapters; c++) out.push({ book, chapter: c, index: i++ });
  return out;
}

export function adjacentChapter(book: BookMeta, chapter: number, dir: 1 | -1): { book: BookMeta; chapter: number } | null {
  const c = chapter + dir;
  if (c >= 1 && c <= book.chapters) return { book, chapter: c };
  const idx = BOOKS.indexOf(book) + dir;
  if (idx < 0 || idx >= BOOKS.length) return null;
  const nb = BOOKS[idx];
  return { book: nb, chapter: dir === 1 ? 1 : nb.chapters };
}

export const SECTIONS: Section[] = [
  "Law", "History", "Wisdom & Poetry", "Major Prophets", "Minor Prophets",
  "Gospels", "Acts", "Pauline Epistles", "General Epistles", "Prophecy",
];

export function chapterLabel(book: BookMeta, chapter: number) {
  return book.id === "PSA" ? `Psalm ${chapter}` : `${book.name} ${chapter}`;
}
