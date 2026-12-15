import type { SceneSpec } from "./chapters";

/** Editorial reference content (not Scripture). Dates are approximate and follow commonly cited conservative chronologies. */

export interface TimelineEvent {
  era: string;
  date: string;
  title: string;
  text: string;
  chapter: string; // chapter id to read
}

export const ERAS = ["Beginnings", "Patriarchs", "Exodus & Wilderness", "Conquest & Judges", "United Kingdom", "Divided Kingdom", "Exile & Return", "Life of Jesus", "Early Church", "New Creation"] as const;

export const TIMELINE: TimelineEvent[] = [
  { era: "Beginnings", date: "In the beginning", title: "Creation", text: "God creates the heavens and the earth and makes humanity in His image.", chapter: "GEN.1" },
  { era: "Beginnings", date: "Primeval history", title: "The Fall", text: "Adam and Eve disobey; sin and death enter the world, along with the first promise of redemption.", chapter: "GEN.3" },
  { era: "Beginnings", date: "Primeval history", title: "The Flood", text: "God preserves Noah's family in the ark and makes a covenant with all creation.", chapter: "GEN.7" },
  { era: "Beginnings", date: "Primeval history", title: "Tower of Babel", text: "Human pride is scattered and languages are confused.", chapter: "GEN.11" },
  { era: "Patriarchs", date: "c. 2000 BC", title: "The call of Abraham", text: "God promises Abraham land, descendants and blessing for all nations.", chapter: "GEN.12" },
  { era: "Patriarchs", date: "c. 1900 BC", title: "Isaac offered on Moriah", text: "Abraham's faith is tested and God provides a ram.", chapter: "GEN.22" },
  { era: "Patriarchs", date: "c. 1850 BC", title: "Jacob becomes Israel", text: "Jacob wrestles with God and receives a new name.", chapter: "GEN.32" },
  { era: "Patriarchs", date: "c. 1880–1800 BC", title: "Joseph in Egypt", text: "Sold by his brothers, Joseph rises to rule Egypt and saves his family.", chapter: "GEN.45" },
  { era: "Exodus & Wilderness", date: "c. 1446 BC", title: "The Exodus", text: "God delivers Israel from Egypt through Moses, the Passover and the Red Sea.", chapter: "EXO.14" },
  { era: "Exodus & Wilderness", date: "c. 1446 BC", title: "The Law at Sinai", text: "God gives the Ten Commandments and makes a covenant with Israel.", chapter: "EXO.20" },
  { era: "Exodus & Wilderness", date: "c. 1446–1406 BC", title: "Forty years in the wilderness", text: "A generation wanders after refusing to enter the land.", chapter: "NUM.14" },
  { era: "Conquest & Judges", date: "c. 1406 BC", title: "Jericho falls", text: "Joshua leads Israel across the Jordan into Canaan.", chapter: "JOS.6" },
  { era: "Conquest & Judges", date: "c. 1380–1050 BC", title: "The judges", text: "Deborah, Gideon, Samson and others deliver a wayward nation.", chapter: "JDG.2" },
  { era: "Conquest & Judges", date: "c. 1100 BC", title: "Ruth and Boaz", text: "A Moabite widow becomes an ancestor of David.", chapter: "RUT.4" },
  { era: "United Kingdom", date: "c. 1050 BC", title: "Saul becomes king", text: "Israel asks for a king like the nations.", chapter: "1SA.10" },
  { era: "United Kingdom", date: "c. 1025 BC", title: "David and Goliath", text: "A shepherd boy defeats the Philistine champion.", chapter: "1SA.17" },
  { era: "United Kingdom", date: "c. 1003 BC", title: "David's covenant", text: "God promises David an everlasting kingdom.", chapter: "2SA.7" },
  { era: "United Kingdom", date: "c. 959 BC", title: "Solomon's temple", text: "The glory of the Lord fills the temple in Jerusalem.", chapter: "1KI.8" },
  { era: "Divided Kingdom", date: "c. 931 BC", title: "The kingdom divides", text: "Israel in the north and Judah in the south go separate ways.", chapter: "1KI.12" },
  { era: "Divided Kingdom", date: "c. 860 BC", title: "Elijah on Mount Carmel", text: "Fire from heaven shows that the Lord is God.", chapter: "1KI.18" },
  { era: "Divided Kingdom", date: "c. 740 BC", title: "Isaiah's vision", text: "Isaiah sees the Lord high and lifted up.", chapter: "ISA.6" },
  { era: "Divided Kingdom", date: "722 BC", title: "Fall of Samaria", text: "Assyria conquers the northern kingdom.", chapter: "2KI.17" },
  { era: "Exile & Return", date: "586 BC", title: "Jerusalem destroyed", text: "Babylon burns the temple and carries Judah into exile.", chapter: "2KI.25" },
  { era: "Exile & Return", date: "c. 539 BC", title: "Daniel in the lions' den", text: "Daniel stays faithful under Persian rule.", chapter: "DAN.6" },
  { era: "Exile & Return", date: "538 BC", title: "The return", text: "Cyrus allows the exiles to go home and rebuild.", chapter: "EZR.1" },
  { era: "Exile & Return", date: "c. 474 BC", title: "Queen Esther", text: "Esther risks her life to save her people.", chapter: "EST.4" },
  { era: "Exile & Return", date: "445 BC", title: "Nehemiah rebuilds the walls", text: "Jerusalem's walls are rebuilt in fifty-two days.", chapter: "NEH.6" },
  { era: "Life of Jesus", date: "c. 5–4 BC", title: "The birth of Jesus", text: "The Word becomes flesh in Bethlehem.", chapter: "LUK.2" },
  { era: "Life of Jesus", date: "c. AD 27", title: "Baptism and temptation", text: "Jesus is baptised by John and tested in the wilderness.", chapter: "MAT.3" },
  { era: "Life of Jesus", date: "c. AD 28", title: "Sermon on the Mount", text: "Jesus teaches the way of the kingdom.", chapter: "MAT.5" },
  { era: "Life of Jesus", date: "c. AD 29", title: "Lazarus raised", text: "Jesus declares, I am the resurrection and the life.", chapter: "JHN.11" },
  { era: "Life of Jesus", date: "c. AD 30–33", title: "The crucifixion", text: "Jesus dies on the cross for the sins of the world.", chapter: "JHN.19" },
  { era: "Life of Jesus", date: "Three days later", title: "The resurrection", text: "Jesus rises from the dead and appears to His followers.", chapter: "JHN.20" },
  { era: "Early Church", date: "Fifty days later", title: "Pentecost", text: "The Holy Spirit is poured out and the church is born.", chapter: "ACT.2" },
  { era: "Early Church", date: "c. AD 34", title: "Saul's conversion", text: "The persecutor meets the risen Christ.", chapter: "ACT.9" },
  { era: "Early Church", date: "c. AD 46–57", title: "Paul's missionary journeys", text: "Churches are planted across Asia Minor and Greece.", chapter: "ACT.13" },
  { era: "Early Church", date: "c. AD 60", title: "Paul reaches Rome", text: "The gospel is preached in the heart of the empire.", chapter: "ACT.28" },
  { era: "New Creation", date: "c. AD 95", title: "John's Revelation", text: "The risen Christ reveals the end of the story.", chapter: "REV.1" },
  { era: "New Creation", date: "The age to come", title: "The New Jerusalem", text: "God dwells with His people and makes all things new.", chapter: "REV.21" },
];

export interface Character {
  slug: string;
  name: string;
  title: string;
  era: string;
  bio: string[];
  story: string[]; // story slugs
  chapters: string[];
  scene: SceneSpec;
  seed: number;
}

export const CHARACTERS: Character[] = [
  { slug: "abraham", name: "Abraham", title: "Father of the faithful", era: "Patriarchs", seed: 201, scene: { motif: "stars", time: "night" },
    bio: ["Born in Ur of the Chaldeans, Abram was called by God to leave his homeland for an unknown land. God promised him a great nation, a land, and that through him all families of the earth would be blessed.", "His long wait for a son tested his faith, and his willingness to offer Isaac became a picture of trust in God's provision. The New Testament holds him up as the example of righteousness by faith."],
    story: ["call-of-abraham", "abraham-and-isaac"], chapters: ["GEN.12", "GEN.15", "GEN.22", "ROM.4", "HEB.11"] },
  { slug: "moses", name: "Moses", title: "Deliverer and lawgiver", era: "Exodus & Wilderness", seed: 202, scene: { motif: "bush", time: "dusk" },
    bio: ["Saved as a baby in a basket on the Nile and raised in Pharaoh's court, Moses fled to Midian, where God met him in the burning bush.", "He led Israel out of Egypt, received the Law at Sinai and guided the people through forty years in the wilderness. He saw the promised land from Mount Nebo but did not enter it."],
    story: ["burning-bush", "red-sea", "ten-commandments"], chapters: ["EXO.3", "EXO.14", "EXO.20", "DEU.34"] },
  { slug: "ruth", name: "Ruth", title: "The loyal Moabitess", era: "Conquest & Judges", seed: 203, scene: { motif: "field", time: "dawn" },
    bio: ["A widow from Moab, Ruth refused to leave her mother-in-law Naomi and chose Naomi's people and God as her own.", "Gleaning in the fields of Boaz, she found kindness and redemption, and became the great-grandmother of King David."],
    story: [], chapters: ["RUT.1", "RUT.2", "RUT.4"] },
  { slug: "david", name: "David", title: "Shepherd king", era: "United Kingdom", seed: 204, scene: { motif: "harp", time: "dusk" },
    bio: ["The youngest son of Jesse, David was anointed while still a shepherd, defeated Goliath and served in Saul's court before becoming king.", "A man after God's own heart, he wrote many psalms, brought the ark to Jerusalem and received God's covenant of an everlasting throne. His failures and repentance are recorded honestly."],
    story: ["david-goliath", "david-king"], chapters: ["1SA.16", "1SA.17", "2SA.7", "PSA.23", "PSA.51"] },
  { slug: "solomon", name: "Solomon", title: "The wise king", era: "United Kingdom", seed: 205, scene: { motif: "temple", time: "day" },
    bio: ["David's son Solomon asked God for wisdom and was given wisdom, wealth and honour. He built the temple in Jerusalem.", "Proverbs, Ecclesiastes and the Song of Solomon are associated with him. In later life his many foreign wives turned his heart toward other gods."],
    story: ["solomon-wisdom", "solomon-temple"], chapters: ["1KI.3", "1KI.8", "PRO.1", "ECC.12"] },
  { slug: "elijah", name: "Elijah", title: "Prophet of fire", era: "Divided Kingdom", seed: 206, scene: { motif: "fire", time: "dusk" },
    bio: ["Elijah confronted King Ahab and Queen Jezebel during Israel's slide into Baal worship.", "After the victory on Mount Carmel he fled in despair, and God met him in a still small voice. He was taken to heaven in a whirlwind."],
    story: ["elijah-carmel"], chapters: ["1KI.17", "1KI.18", "1KI.19", "2KI.2"] },
  { slug: "isaiah", name: "Isaiah", title: "The evangelical prophet", era: "Divided Kingdom", seed: 207, scene: { motif: "temple", time: "dawn" },
    bio: ["Isaiah prophesied in Jerusalem for decades, beginning with a vision of the Lord's holiness.", "His book holds some of Scripture's clearest promises of the Messiah, including the virgin birth, the Prince of Peace and the Suffering Servant."],
    story: [], chapters: ["ISA.6", "ISA.9", "ISA.40", "ISA.53"] },
  { slug: "daniel", name: "Daniel", title: "Faithful in exile", era: "Exile & Return", seed: 208, scene: { motif: "lion", time: "night" },
    bio: ["Taken to Babylon as a youth, Daniel refused to compromise his faith while serving foreign kings with excellence.", "He interpreted dreams, survived the lions' den and received visions of God's everlasting kingdom."],
    story: ["daniel-lions"], chapters: ["DAN.1", "DAN.3", "DAN.6", "DAN.7"] },
  { slug: "esther", name: "Esther", title: "Queen for such a time", era: "Exile & Return", seed: 209, scene: { motif: "crown", time: "dusk" },
    bio: ["An orphan raised by her cousin Mordecai, Esther became queen of Persia.", "When a decree threatened her people, she risked her life to approach the king, and the Jews were delivered."],
    story: [], chapters: ["EST.2", "EST.4", "EST.7"] },
  { slug: "mary", name: "Mary", title: "Mother of Jesus", era: "Life of Jesus", seed: 210, scene: { motif: "nativity", time: "night" },
    bio: ["A young woman of Nazareth, Mary responded to the angel Gabriel with humble faith: let it be to me according to your word.", "She gave birth to Jesus in Bethlehem, treasured all these things in her heart, stood at the cross, and was among the believers praying before Pentecost."],
    story: ["nativity"], chapters: ["LUK.1", "LUK.2", "JHN.2", "JHN.19", "ACT.1"] },
  { slug: "jesus", name: "Jesus", title: "The Christ, the Son of the living God", era: "Life of Jesus", seed: 211, scene: { motif: "hill", time: "day", water: true },
    bio: ["Born in Bethlehem and raised in Nazareth, Jesus began His public ministry around the age of thirty, proclaiming the kingdom of God, healing the sick and forgiving sinners.", "He was crucified under Pontius Pilate, rose on the third day, and ascended to the Father. The whole Bible points to Him."],
    story: ["nativity", "calming-storm", "lazarus", "last-supper-and-cross", "resurrection"], chapters: ["JHN.1", "MAT.5", "JHN.11", "JHN.19", "JHN.20"] },
  { slug: "peter", name: "Peter", title: "The rock", era: "Life of Jesus", seed: 212, scene: { motif: "boat", time: "dawn", water: true },
    bio: ["A Galilean fisherman called to follow Jesus, Simon was renamed Peter. Bold and impulsive, he confessed Jesus as the Christ and later denied Him three times.", "Restored by the risen Lord, he preached at Pentecost, led the Jerusalem church and wrote two letters."],
    story: ["pentecost", "early-church"], chapters: ["MAT.16", "JHN.21", "ACT.2", "1PE.1"] },
  { slug: "mary-magdalene", name: "Mary Magdalene", title: "First witness of the resurrection", era: "Life of Jesus", seed: 213, scene: { motif: "tomb", time: "dawn" },
    bio: ["Freed by Jesus from seven demons, Mary of Magdala followed and supported His ministry.", "She stood near the cross and was the first to see the risen Lord, who called her by name and sent her to tell the disciples."],
    story: ["resurrection"], chapters: ["LUK.8", "JHN.19", "JHN.20"] },
  { slug: "paul", name: "Paul", title: "Apostle to the Gentiles", era: "Early Church", seed: 214, scene: { motif: "light", time: "day" },
    bio: ["Saul of Tarsus, a zealous Pharisee, persecuted the church until the risen Jesus confronted him on the road to Damascus.", "As Paul he travelled thousands of miles planting churches and wrote thirteen New Testament letters before his martyrdom in Rome."],
    story: ["paul-conversion", "paul-shipwreck"], chapters: ["ACT.9", "ACT.13", "ACT.27", "ROM.8", "2TI.4"] },
  { slug: "john", name: "John", title: "The beloved disciple", era: "Early Church", seed: 215, scene: { motif: "city", time: "dawn" },
    bio: ["A son of Zebedee and one of the Twelve, John was part of Jesus' inner circle and cared for His mother after the crucifixion.", "He wrote the Gospel of John, three letters and the Revelation received on Patmos."],
    story: ["new-jerusalem"], chapters: ["JHN.13", "JHN.19", "1JN.4", "REV.1", "REV.21"] },
];

export interface Place {
  id: string;
  name: string;
  lat: number;
  lon: number;
  note: string;
  chapters: string[];
}

export const PLACES: Place[] = [
  { id: "ur", name: "Ur", lat: 30.96, lon: 46.1, note: "Abraham's birthplace in Mesopotamia.", chapters: ["GEN.11"] },
  { id: "haran", name: "Haran", lat: 36.86, lon: 39.03, note: "Where Abraham's family settled before he went on to Canaan.", chapters: ["GEN.12"] },
  { id: "babylon", name: "Babylon", lat: 32.54, lon: 44.42, note: "Capital of the empire that exiled Judah.", chapters: ["DAN.1", "PSA.137"] },
  { id: "nineveh", name: "Nineveh", lat: 36.36, lon: 43.15, note: "Assyrian capital where Jonah preached.", chapters: ["JON.3"] },
  { id: "susa", name: "Susa (Shushan)", lat: 32.19, lon: 48.25, note: "Persian royal city of Esther and Nehemiah.", chapters: ["EST.1", "NEH.1"] },
  { id: "egypt", name: "Goshen, Egypt", lat: 30.8, lon: 31.8, note: "Where Israel lived and was enslaved.", chapters: ["GEN.47", "EXO.1"] },
  { id: "sinai", name: "Mount Sinai", lat: 28.54, lon: 33.97, note: "Where God gave the Law (traditional site).", chapters: ["EXO.19", "EXO.20"] },
  { id: "kadesh", name: "Kadesh Barnea", lat: 30.65, lon: 34.42, note: "Israel's base during the wilderness years.", chapters: ["NUM.13", "NUM.20"] },
  { id: "nebo", name: "Mount Nebo", lat: 31.77, lon: 35.73, note: "Where Moses viewed the promised land.", chapters: ["DEU.34"] },
  { id: "jericho", name: "Jericho", lat: 31.87, lon: 35.44, note: "The first city taken in Canaan.", chapters: ["JOS.6", "LUK.19"] },
  { id: "jerusalem", name: "Jerusalem", lat: 31.78, lon: 35.23, note: "City of David, site of the temple, the cross and the empty tomb.", chapters: ["2SA.5", "1KI.8", "JHN.19", "ACT.2"] },
  { id: "bethlehem", name: "Bethlehem", lat: 31.7, lon: 35.2, note: "Home of Ruth and David; birthplace of Jesus.", chapters: ["RUT.1", "1SA.16", "LUK.2"] },
  { id: "hebron", name: "Hebron", lat: 31.53, lon: 35.1, note: "Where Abraham settled and was buried.", chapters: ["GEN.23", "2SA.2"] },
  { id: "shechem", name: "Shechem", lat: 32.21, lon: 35.28, note: "Abraham's first altar in Canaan; Jacob's well nearby.", chapters: ["GEN.12", "JOS.24", "JHN.4"] },
  { id: "carmel", name: "Mount Carmel", lat: 32.73, lon: 35.05, note: "Elijah's contest with the prophets of Baal.", chapters: ["1KI.18"] },
  { id: "samaria", name: "Samaria", lat: 32.28, lon: 35.2, note: "Capital of the northern kingdom.", chapters: ["1KI.16", "2KI.17"] },
  { id: "nazareth", name: "Nazareth", lat: 32.7, lon: 35.3, note: "Where Jesus grew up.", chapters: ["LUK.1", "LUK.4"] },
  { id: "capernaum", name: "Capernaum", lat: 32.88, lon: 35.57, note: "Jesus' base in Galilee.", chapters: ["MRK.2", "MAT.4"] },
  { id: "galilee", name: "Sea of Galilee", lat: 32.82, lon: 35.59, note: "Where Jesus calmed the storm and called fishermen.", chapters: ["MRK.4", "MAT.14", "JHN.21"] },
  { id: "bethany", name: "Bethany", lat: 31.77, lon: 35.26, note: "Home of Mary, Martha and Lazarus.", chapters: ["JHN.11"] },
  { id: "damascus", name: "Damascus", lat: 33.51, lon: 36.29, note: "Where Saul met the risen Jesus on the road.", chapters: ["ACT.9"] },
  { id: "antioch", name: "Antioch of Syria", lat: 36.2, lon: 36.16, note: "Where believers were first called Christians; Paul's sending church.", chapters: ["ACT.11", "ACT.13"] },
  { id: "tarsus", name: "Tarsus", lat: 36.92, lon: 34.89, note: "Paul's hometown.", chapters: ["ACT.22"] },
  { id: "ephesus", name: "Ephesus", lat: 37.94, lon: 27.34, note: "Major church of Paul's ministry and of Revelation 2.", chapters: ["ACT.19", "EPH.1", "REV.2"] },
  { id: "patmos", name: "Patmos", lat: 37.31, lon: 26.55, note: "Island where John received the Revelation.", chapters: ["REV.1"] },
  { id: "philippi", name: "Philippi", lat: 41.01, lon: 24.29, note: "First church in Europe.", chapters: ["ACT.16", "PHP.1"] },
  { id: "athens", name: "Athens", lat: 37.97, lon: 23.72, note: "Paul's address at the Areopagus.", chapters: ["ACT.17"] },
  { id: "corinth", name: "Corinth", lat: 37.91, lon: 22.88, note: "Port city where Paul stayed eighteen months.", chapters: ["ACT.18", "1CO.1"] },
  { id: "malta", name: "Malta", lat: 35.9, lon: 14.4, note: "Where Paul was shipwrecked.", chapters: ["ACT.28"] },
  { id: "rome", name: "Rome", lat: 41.9, lon: 12.5, note: "Capital of the empire; Paul preached here under house arrest.", chapters: ["ACT.28", "ROM.1"] },
];

export interface Journey {
  id: string;
  name: string;
  color: string;
  stops: string[]; // place ids
  summary: string;
}

export const JOURNEYS: Journey[] = [
  { id: "abraham", name: "Abraham's journey", color: "#a87b2f", stops: ["ur", "haran", "shechem", "egypt", "hebron"], summary: "From Ur to Haran, then into Canaan and briefly down to Egypt (Genesis 11–13)." },
  { id: "exodus", name: "The Exodus (one proposed route)", color: "#4a6f8f", stops: ["egypt", "sinai", "kadesh", "nebo", "jericho"], summary: "Out of Egypt to Sinai, through the wilderness to Kadesh and Moab, and across the Jordan to Jericho. Scholars propose several routes." },
  { id: "exile", name: "Exile to Babylon", color: "#7a2e1f", stops: ["jerusalem", "damascus", "babylon"], summary: "Judah carried along the Fertile Crescent to Babylon (2 Kings 24–25)." },
  { id: "jesus", name: "Ministry of Jesus", color: "#b0646e", stops: ["bethlehem", "nazareth", "capernaum", "galilee", "samaria", "bethany", "jerusalem"], summary: "Born in Bethlehem, raised in Nazareth, ministering around Galilee and finally going up to Jerusalem." },
  { id: "paul1", name: "Paul's first journey", color: "#6b7d3a", stops: ["antioch", "tarsus", "ephesus", "antioch"], summary: "A simplified line of Paul's travels through Asia Minor (Acts 13–14 visits Cyprus and Galatia)." },
  { id: "rome", name: "Paul's voyage to Rome", color: "#2c2a3f", stops: ["jerusalem", "malta", "rome"], summary: "Paul's journey as a prisoner, via shipwreck on Malta (Acts 27–28)." },
];

export interface DictEntry {
  term: string;
  kind: "Word" | "Place" | "Concept" | "Person" | "Object";
  def: string;
  refs: string[]; // chapter ids
}

export const DICTIONARY: DictEntry[] = [
  { term: "Abba", kind: "Word", def: "Aramaic for “father,” expressing intimate trust. Jesus prayed it in Gethsemane, and the Spirit leads believers to cry it.", refs: ["MRK.14", "ROM.8"] },
  { term: "Advocate", kind: "Concept", def: "One who speaks on behalf of another. Jesus is called our Advocate with the Father; the Holy Spirit is called the Helper or Comforter.", refs: ["1JN.2", "JHN.14"] },
  { term: "Altar", kind: "Object", def: "A raised place for sacrifice or offering, often built of stones, marking an encounter with God.", refs: ["GEN.12", "1KI.18"] },
  { term: "Amen", kind: "Word", def: "Hebrew for “truly” or “so be it,” affirming that something is reliable. Jesus often began sayings with it.", refs: ["DEU.27", "REV.22"] },
  { term: "Angel", kind: "Concept", def: "A spiritual being sent by God as a messenger or servant, such as Gabriel and Michael.", refs: ["LUK.1", "HEB.1"] },
  { term: "Apostle", kind: "Person", def: "“One who is sent.” The Twelve chosen by Jesus, and Paul, were commissioned as eyewitness messengers of the risen Christ.", refs: ["LUK.6", "ACT.1"] },
  { term: "Ark of the Covenant", kind: "Object", def: "A gold-covered chest holding the tablets of the Law, kept in the Most Holy Place as the sign of God's presence.", refs: ["EXO.25", "2SA.6"] },
  { term: "Atonement", kind: "Concept", def: "Reconciliation between God and people through a sacrifice that covers sin; fulfilled in the death of Christ.", refs: ["LEV.16", "ROM.3"] },
  { term: "Baptism", kind: "Concept", def: "Washing with water as a sign of repentance and of union with Christ in His death and resurrection.", refs: ["MAT.3", "ROM.6"] },
  { term: "Bethlehem", kind: "Place", def: "“House of bread,” a town south of Jerusalem: home of Ruth and David and birthplace of Jesus.", refs: ["RUT.1", "MIC.5", "LUK.2"] },
  { term: "Blessed", kind: "Word", def: "Favoured by God and truly happy because of His goodness, as in the Beatitudes.", refs: ["PSA.1", "MAT.5"] },
  { term: "Christ", kind: "Word", def: "Greek for “Anointed One,” the equivalent of the Hebrew Messiah.", refs: ["MAT.16", "JHN.1"] },
  { term: "Covenant", kind: "Concept", def: "A binding relationship established by God with promises and obligations: with Noah, Abraham, Israel at Sinai, David, and the new covenant in Christ.", refs: ["GEN.15", "JER.31", "LUK.22"] },
  { term: "Disciple", kind: "Person", def: "A learner and follower who lives in submission to a teacher; used of all who follow Jesus.", refs: ["MAT.28", "LUK.14"] },
  { term: "Faith", kind: "Concept", def: "Trust in God and His promises, resting on His character rather than on sight.", refs: ["HEB.11", "ROM.4"] },
  { term: "Galilee", kind: "Place", def: "The northern region around the Sea of Galilee where Jesus spent most of His ministry.", refs: ["MAT.4", "MRK.1"] },
  { term: "Gentile", kind: "Person", def: "Anyone who is not Jewish. The gospel announces that Gentiles are welcomed into God's people through Christ.", refs: ["ACT.10", "EPH.2"] },
  { term: "Glory", kind: "Concept", def: "The radiant weight and splendour of God's presence and character.", refs: ["EXO.33", "JHN.1"] },
  { term: "Gospel", kind: "Word", def: "“Good news”: the announcement that Jesus Christ died for sins, was buried and rose again.", refs: ["MRK.1", "1CO.15"] },
  { term: "Grace", kind: "Concept", def: "God's undeserved favour and kindness, given freely in Christ.", refs: ["EPH.2", "TIT.2"] },
  { term: "Hallelujah", kind: "Word", def: "Hebrew for “praise the Lord,” frequent in the Psalms and in Revelation.", refs: ["PSA.150", "REV.19"] },
  { term: "Holy", kind: "Concept", def: "Set apart, morally pure and wholly other; the central quality of God's character.", refs: ["ISA.6", "LEV.19", "1PE.1"] },
  { term: "Holy Spirit", kind: "Person", def: "The third Person of the Trinity, who gives life, indwells believers and empowers the church.", refs: ["JHN.14", "ACT.2", "ROM.8"] },
  { term: "Hosanna", kind: "Word", def: "“Save, we pray,” a cry of praise shouted as Jesus entered Jerusalem.", refs: ["PSA.118", "MAT.21"] },
  { term: "Immanuel", kind: "Word", def: "“God with us,” a name given to the promised child and fulfilled in Jesus.", refs: ["ISA.7", "MAT.1"] },
  { term: "Jerusalem", kind: "Place", def: "The city of David and of the temple, where Jesus was crucified and rose; a picture of God's eternal city.", refs: ["2SA.5", "PSA.122", "REV.21"] },
  { term: "Jordan River", kind: "Place", def: "The river Israel crossed into the promised land, and where Jesus was baptised.", refs: ["JOS.3", "MAT.3"] },
  { term: "Justification", kind: "Concept", def: "God's declaration that a sinner is righteous through faith in Christ.", refs: ["ROM.3", "ROM.5", "GAL.2"] },
  { term: "Kingdom of God", kind: "Concept", def: "God's reign breaking into the world through Jesus, now present in part and one day fully revealed.", refs: ["MRK.1", "MAT.6", "LUK.17"] },
  { term: "Lamb of God", kind: "Concept", def: "John the Baptist's title for Jesus, the sacrifice who takes away the sin of the world.", refs: ["JHN.1", "REV.5"] },
  { term: "Manna", kind: "Object", def: "Bread from heaven that fed Israel in the wilderness; Jesus calls Himself the true bread from heaven.", refs: ["EXO.16", "JHN.6"] },
  { term: "Messiah", kind: "Word", def: "Hebrew for “Anointed One,” the promised King and Deliverer from David's line.", refs: ["DAN.9", "JHN.4"] },
  { term: "Parable", kind: "Word", def: "A short story drawn from everyday life that teaches a spiritual truth.", refs: ["MAT.13", "LUK.15"] },
  { term: "Passover", kind: "Concept", def: "The feast remembering God's deliverance from Egypt, when the blood of a lamb protected Israel's homes.", refs: ["EXO.12", "LUK.22", "1CO.5"] },
  { term: "Pentecost", kind: "Concept", def: "The harvest feast fifty days after Passover, when the Holy Spirit was poured out on the church.", refs: ["LEV.23", "ACT.2"] },
  { term: "Pharisee", kind: "Person", def: "A member of a Jewish movement devoted to careful keeping of the Law and its traditions.", refs: ["MAT.23", "JHN.3"] },
  { term: "Prophet", kind: "Person", def: "A person who speaks God's word to His people, calling them back to covenant faithfulness.", refs: ["DEU.18", "JER.1"] },
  { term: "Psalm", kind: "Word", def: "A sacred song or poem, sung to stringed instruments; 150 are collected in the book of Psalms.", refs: ["PSA.1", "PSA.150"] },
  { term: "Redemption", kind: "Concept", def: "Being bought back or set free at a price; God redeems His people from slavery and sin.", refs: ["EXO.6", "RUT.4", "EPH.1"] },
  { term: "Repentance", kind: "Concept", def: "A change of mind and heart that turns from sin toward God.", refs: ["PSA.51", "ACT.3", "LUK.15"] },
  { term: "Resurrection", kind: "Concept", def: "Being raised bodily from death to life, as Jesus was on the third day.", refs: ["JHN.11", "1CO.15"] },
  { term: "Sabbath", kind: "Concept", def: "The seventh day of rest set apart to the Lord, rooted in creation and the Exodus.", refs: ["GEN.2", "EXO.20", "MRK.2"] },
  { term: "Salvation", kind: "Concept", def: "Rescue from sin and its consequences, and the gift of new life with God.", refs: ["EXO.14", "EPH.2"] },
  { term: "Samaritan", kind: "Person", def: "A resident of Samaria; Samaritans and Jews were divided by long-standing hostility.", refs: ["LUK.10", "JHN.4"] },
  { term: "Selah", kind: "Word", def: "A Hebrew term in the Psalms whose exact meaning is uncertain, probably a musical pause for reflection.", refs: ["PSA.46", "HAB.3"] },
  { term: "Shalom", kind: "Word", def: "Hebrew for peace: wholeness, well-being and right relationship with God and others.", refs: ["NUM.6", "ISA.9"] },
  { term: "Sinai", kind: "Place", def: "The mountain where God gave Israel the Law, also called Horeb.", refs: ["EXO.19", "1KI.19"] },
  { term: "Tabernacle", kind: "Object", def: "The portable tent of worship where God's presence dwelt among Israel in the wilderness.", refs: ["EXO.40", "JHN.1"] },
  { term: "Temple", kind: "Object", def: "The house of God in Jerusalem, first built by Solomon and rebuilt after the exile.", refs: ["1KI.8", "EZR.6", "JHN.2"] },
  { term: "Zion", kind: "Place", def: "A hill in Jerusalem and a poetic name for the city of God and His people.", refs: ["PSA.48", "HEB.12"] },
];
