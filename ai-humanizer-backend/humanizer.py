from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import random
import re
import torch

# ────────────────────────────────────────────────────────
# Load model ONCE at startup (runs entirely offline after
# the first download – NO external API calls ever).
# ────────────────────────────────────────────────────────
MODEL_NAME = "humarin/chatgpt_paraphraser_on_T5_base"

print(f"[humanizer] Loading model '{MODEL_NAME}' ...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModelForSeq2SeqLM.from_pretrained(MODEL_NAME)
print("[humanizer] Model loaded successfully ✓")

MAX_CHUNK_TOKENS = 400
WORD_LIMIT = 2000


# ═══════════════════════════════════════════════════════
#  1. TEXT CHUNKING
# ═══════════════════════════════════════════════════════

def _split_into_sentences(text: str) -> list[str]:
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    return [s.strip() for s in sentences if s.strip()]


def _chunk_sentences(sentences: list[str]) -> list[str]:
    chunks = []
    current_chunk = []
    current_len = 0

    for sent in sentences:
        sent_tokens = len(tokenizer.encode(sent, add_special_tokens=False))

        if sent_tokens > MAX_CHUNK_TOKENS:
            if current_chunk:
                chunks.append(" ".join(current_chunk))
                current_chunk = []
                current_len = 0
            sub_parts = re.split(r'(?<=,)\s+', sent)
            sub_chunk = []
            sub_len = 0
            for part in sub_parts:
                part_len = len(tokenizer.encode(part, add_special_tokens=False))
                if sub_len + part_len > MAX_CHUNK_TOKENS and sub_chunk:
                    chunks.append(" ".join(sub_chunk))
                    sub_chunk = []
                    sub_len = 0
                sub_chunk.append(part)
                sub_len += part_len
            if sub_chunk:
                chunks.append(" ".join(sub_chunk))
            continue

        if current_len + sent_tokens > MAX_CHUNK_TOKENS and current_chunk:
            chunks.append(" ".join(current_chunk))
            current_chunk = []
            current_len = 0

        current_chunk.append(sent)
        current_len += sent_tokens

    if current_chunk:
        chunks.append(" ".join(current_chunk))

    return chunks


# ═══════════════════════════════════════════════════════
#  2. MULTI-PASS PARAPHRASE ENGINE
# ═══════════════════════════════════════════════════════

def _paraphrase_chunk(text: str, num_return: int = 3) -> list[str]:
    """Paraphrase a chunk. Returns multiple candidates."""
    input_text = "paraphrase: " + text + " </s>"

    encoding = tokenizer.encode_plus(
        input_text,
        padding="longest",
        max_length=512,
        truncation=True,
        return_tensors="pt",
    )

    with torch.no_grad():
        outputs = model.generate(
            input_ids=encoding["input_ids"],
            attention_mask=encoding["attention_mask"],
            max_length=512,
            num_beams=5,
            num_return_sequences=num_return,
            do_sample=False,
        )

    return [tokenizer.decode(o, skip_special_tokens=True) for o in outputs]


def _double_paraphrase(text: str) -> str:
    """Run through model TWICE — first pass paraphrases,
    second pass rewrites the paraphrase so original structure is destroyed."""
    first_pass = _paraphrase_chunk(text, num_return=3)
    # pick a random first-pass result
    chosen = random.choice(first_pass)
    # second pass on the chosen result
    second_pass = _paraphrase_chunk(chosen, num_return=2)
    return random.choice(second_pass)


# ═══════════════════════════════════════════════════════
#  3. AI-PHRASE REMOVAL
#     These are words/phrases AI detectors flag immediately.
# ═══════════════════════════════════════════════════════

AI_PHRASES = {
    # Formal connectors AI loves
    "Furthermore, ": "",
    "Moreover, ": "",
    "Additionally, ": "Also, ",
    "In conclusion, ": "So overall, ",
    "In summary, ": "To sum up, ",
    "It is important to note that ": "",
    "It is worth noting that ": "",
    "It should be noted that ": "",
    "It is essential to ": "You need to ",
    "It is crucial to ": "It really matters to ",
    "It is imperative that ": "You really have to make sure ",
    "In today's world, ": "",
    "In today's society, ": "",
    "In the modern era, ": "",
    "In this day and age, ": "",
    "In the realm of ": "In ",
    "In the context of ": "When it comes to ",
    "With regard to ": "About ",
    "With respect to ": "About ",
    "In light of ": "Because of ",
    "As a result, ": "So, ",
    "Consequently, ": "Because of that, ",
    "Nevertheless, ": "Still, ",
    "Nonetheless, ": "But still, ",
    "Henceforth, ": "From now on, ",
    "Thereby ": "This way ",
    "Wherein ": "Where ",
    "Whereby ": "Which lets ",
    "Notwithstanding ": "Despite ",
    "Pertaining to ": "About ",

    # Overused AI qualifiers
    "significantly ": "really ",
    "extremely ": "very ",
    "fundamentally ": "really ",
    "particularly ": "especially ",
    "comprehensive ": "complete ",
    "substantial ": "big ",
    "utilized ": "used ",
    "utilize ": "use ",
    "utilization ": "use ",
    "facilitate ": "help ",
    "facilitated ": "helped ",
    "implement ": "set up ",
    "implementation ": "setup ",
    "leverage ": "use ",
    "leveraging ": "using ",
    "leveraged ": "used ",
    "optimize ": "improve ",
    "optimizing ": "improving ",
    "streamline ": "simplify ",
    "streamlined ": "simplified ",
    "delve ": "dig ",
    "delving ": "digging ",
    "delved ": "dug ",
    "pivotal ": "key ",
    "paramount ": "really important ",
    "myriad ": "tons of ",
    "plethora ": "a lot ",
    "multifaceted ": "complex ",
    "nuanced ": "detailed ",
    "intricate ": "complicated ",
    "robust ": "strong ",
    "seamless ": "smooth ",
    "seamlessly ": "smoothly ",
    "endeavor ": "effort ",
    "endeavors ": "efforts ",
    "embark ": "start ",
    "embarking ": "starting ",
    "bolster ": "boost ",
    "bolstering ": "boosting ",
    "foster ": "encourage ",
    "fostering ": "encouraging ",
    "cultivate ": "build ",
    "realm ": "area ",
    "landscape ": "scene ",
    "paradigm ": "way of thinking ",
    "synergy ": "teamwork ",
    "holistic ": "overall ",
    "encompasses ": "includes ",
    "encompassing ": "including ",
    "underscores ": "shows ",
    "underscoring ": "showing ",
    "aforementioned ": "the above ",
}

# Sentence starters that SCREAM "AI wrote this"
AI_SENTENCE_STARTS = [
    "This is because ",
    "This is due to ",
    "This means that ",
    "This suggests that ",
    "This indicates that ",
    "This demonstrates that ",
    "This highlights ",
    "This underscores ",
    "This ensures ",
    "This allows ",
    "This enables ",
    "This provides ",
]


def _remove_ai_phrases(text: str) -> str:
    """Strip out phrases that AI detectors instantly flag."""
    for ai_phrase, replacement in AI_PHRASES.items():
        text = re.sub(re.escape(ai_phrase), replacement, text, flags=re.IGNORECASE)

    # Handle AI sentence starters — replace with casual alternatives
    for starter in AI_SENTENCE_STARTS:
        if starter.lower() in text.lower():
            casual = random.choice([
                "That's because ",
                "The reason is ",
                "Basically, ",
                "What this means is ",
                "So ",
                "Which means ",
                "The point here is ",
            ])
            text = re.sub(re.escape(starter), casual, text, flags=re.IGNORECASE)

    return text


# ═══════════════════════════════════════════════════════
#  4. CONTRACTIONS (aggressive)
# ═══════════════════════════════════════════════════════

CONTRACTIONS = {
    "do not": "don't", "does not": "doesn't", "did not": "didn't",
    "cannot": "can't", "could not": "couldn't", "would not": "wouldn't",
    "should not": "shouldn't", "is not": "isn't", "are not": "aren't",
    "was not": "wasn't", "were not": "weren't", "have not": "haven't",
    "has not": "hasn't", "had not": "hadn't", "will not": "won't",
    "it is": "it's", "that is": "that's", "there is": "there's",
    "what is": "what's", "who is": "who's",
    "I am": "I'm", "I have": "I've", "I will": "I'll", "I would": "I'd",
    "we are": "we're", "we have": "we've", "we will": "we'll",
    "they are": "they're", "they have": "they've", "they will": "they'll",
    "you are": "you're", "you have": "you've", "you will": "you'll",
    "he is": "he's", "he has": "he's", "he will": "he'll",
    "she is": "she's", "she has": "she's", "she will": "she'll",
    "let us": "let's", "that would": "that'd", "who would": "who'd",
    "there are": "there're", "it will": "it'll", "it would": "it'd",
    "that will": "that'll", "this is": "this's",
}

def _apply_contractions(text: str) -> str:
    for formal, contracted in CONTRACTIONS.items():
        pattern = re.compile(re.escape(formal), re.IGNORECASE)
        text = pattern.sub(contracted, text)
    return text


# ═══════════════════════════════════════════════════════
#  5. BURSTINESS — vary sentence length dramatically
#     (AI writes very uniform lengths; humans don't)
# ═══════════════════════════════════════════════════════

def _add_burstiness(text: str) -> str:
    """Break long sentences, occasionally merge short ones,
    and vary the rhythm to create human-like 'burstiness'."""
    sentences = _split_into_sentences(text)
    if len(sentences) <= 2:
        return text

    result = []
    i = 0
    while i < len(sentences):
        sent = sentences[i]
        words = sent.split()
        word_len = len(words)

        # LONG sentence (>25 words): ~50% chance to split it
        if word_len > 25 and random.random() < 0.50:
            # Find a good split point (after a comma, "and", "but", "which", "that")
            split_patterns = [", and ", ", but ", ", which ", ", so ", ", yet "]
            split_done = False
            for pat in split_patterns:
                if pat in sent:
                    parts = sent.split(pat, 1)
                    result.append(parts[0] + ".")
                    # Capitalize the second part
                    second = parts[1].strip()
                    second = second[0].upper() + second[1:] if second else second
                    connector = random.choice(["And ", "But ", "Plus, ", "Also, ", ""])
                    result.append(connector + second)
                    split_done = True
                    break
            if not split_done:
                # Split roughly in the middle at a word boundary
                mid = word_len // 2
                first_half = " ".join(words[:mid]) + "."
                second_half = " ".join(words[mid:])
                second_half = second_half[0].upper() + second_half[1:] if second_half else ""
                result.append(first_half)
                result.append(second_half)

        # SHORT sentences next to each other: ~30% chance to merge
        elif word_len < 10 and i + 1 < len(sentences) and len(sentences[i + 1].split()) < 10:
            if random.random() < 0.30:
                next_sent = sentences[i + 1]
                # Remove period from first, combine with dash or conjunction
                combined_first = sent.rstrip(".")
                connector = random.choice([" — ", " and ", ", plus "])
                next_lower = next_sent[0].lower() + next_sent[1:] if next_sent else next_sent
                result.append(combined_first + connector + next_lower)
                i += 2
                continue
            else:
                result.append(sent)
        else:
            result.append(sent)

        i += 1

    return " ".join(result)


# ═══════════════════════════════════════════════════════
#  6. CASUAL INJECTIONS — fillers & informal touches
# ═══════════════════════════════════════════════════════

CASUAL_TRANSITIONS = [
    "Look, ", "So basically, ", "Here's the thing — ", "Honestly, ",
    "The way I see it, ", "Truth is, ", "Thing is, ", "Point being, ",
    "Now here's the deal — ", "At the end of the day, ", "Real talk, ",
    "Bottom line, ", "Long story short, ", "Funny enough, ",
    "You know what, ", "If you ask me, ", "Let me put it this way — ",
]

CASUAL_INSERTIONS = [
    " (which makes sense)", " — and that matters", " honestly",
    " to be fair", " more or less", " in a way",
    " or something like that", " at least from what I've seen",
    " I'd say", " if you think about it",
]

CONJUNCTION_STARTERS = [
    "And ", "But ", "So ", "Or ", "Yet ",
]


def _inject_casual_language(text: str) -> str:
    """Add conversational filler and informal touches."""
    sentences = _split_into_sentences(text)
    if len(sentences) <= 1:
        return text

    result = []
    last_was_modified = False

    for i, sent in enumerate(sentences):
        modified = False

        # ~20% chance: prepend a casual transition (not first sentence, not consecutive)
        if i > 0 and not last_was_modified and random.random() < 0.20:
            transition = random.choice(CASUAL_TRANSITIONS)
            sent = transition + sent[0].lower() + sent[1:]
            modified = True

        # ~12% chance: start with a conjunction (sounds human)
        if i > 0 and not modified and random.random() < 0.12:
            conj = random.choice(CONJUNCTION_STARTERS)
            sent = conj + sent[0].lower() + sent[1:]
            modified = True

        # ~10% chance: add a parenthetical aside mid-sentence
        if not modified and len(sent.split()) > 12 and random.random() < 0.10:
            words = sent.split()
            insert_point = len(words) // 2
            insertion = random.choice(CASUAL_INSERTIONS)
            words.insert(insert_point, insertion)
            sent = " ".join(words)
            modified = True

        last_was_modified = modified
        result.append(sent)

    return " ".join(result)


# ═══════════════════════════════════════════════════════
#  7. PASSIVE → ACTIVE voice (AI overuses passive)
# ═══════════════════════════════════════════════════════

PASSIVE_PATTERNS = [
    (r'\bis achieved by\b', 'comes from'),
    (r'\bis accomplished by\b', 'happens through'),
    (r'\bis influenced by\b', 'depends on'),
    (r'\bis determined by\b', 'depends on'),
    (r'\bis characterized by\b', 'has'),
    (r'\bis defined by\b', 'means'),
    (r'\bis driven by\b', 'comes from'),
    (r'\bis caused by\b', 'happens because of'),
    (r'\bis enabled by\b', 'works thanks to'),
    (r'\bis enhanced by\b', 'gets better with'),
    (r'\bis supported by\b', 'gets help from'),
    (r'\bis affected by\b', 'changes with'),
    (r'\bis impacted by\b', 'changes because of'),
    (r'\bcan be seen\b', 'shows up'),
    (r'\bcan be found\b', 'exists'),
    (r'\bcan be used\b', 'works'),
    (r'\bcan be achieved\b', 'is possible'),
    (r'\bhas been shown\b', 'research shows'),
    (r'\bhas been demonstrated\b', 'studies show'),
    (r'\bhas been found\b', 'turns out'),
    (r'\bit has been\b', "it's been"),
    (r'\bwere found to\b', 'turned out to'),
    (r'\bwas found to\b', 'turned out to'),
    (r'\bis considered to be\b', 'is basically'),
    (r'\bis believed to be\b', 'is thought of as'),
    (r'\bis known to be\b', 'is'),
    (r'\bplays a crucial role\b', 'really matters'),
    (r'\bplays an important role\b', 'matters a lot'),
    (r'\bplays a significant role\b', 'is a big deal'),
    (r'\bplays a vital role\b', 'is super important'),
    (r'\bplays a key role\b', 'is key'),
]


def _fix_passive_voice(text: str) -> str:
    for pattern, replacement in PASSIVE_PATTERNS:
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text


# ═══════════════════════════════════════════════════════
#  8. SLIGHT IMPERFECTIONS (human-like quirks)
# ═══════════════════════════════════════════════════════

def _add_imperfections(text: str) -> str:
    """Subtle quirks that make text feel written by a real person."""
    # Swap semicolons for dashes
    text = text.replace(";", " —")

    # Occasionally use "..." instead of period (~5% of sentences)
    sentences = _split_into_sentences(text)
    result = []
    for sent in sentences:
        if random.random() < 0.05 and sent.endswith("."):
            sent = sent[:-1] + "..."
        result.append(sent)
    text = " ".join(result)

    # Occasionally use "&" instead of "and" in short phrases
    if random.random() < 0.15:
        text = text.replace(" and ", " & ", 1)

    # Clean up double spaces
    text = re.sub(r'  +', ' ', text)

    return text


# ═══════════════════════════════════════════════════════
#  9. WORD-LEVEL PERPLEXITY BOOST
#     Swap common predictable words for less expected ones
# ═══════════════════════════════════════════════════════

WORD_SWAPS = {
    "important": ["big deal", "key", "major", "crucial"],
    "however": ["but", "though", "then again", "that said"],
    "therefore": ["so", "because of that", "that's why"],
    "although": ["even though", "though", "while"],
    "demonstrate": ["show", "prove", "make clear"],
    "demonstrates": ["shows", "proves", "makes clear"],
    "regarding": ["about", "on", "when it comes to"],
    "individuals": ["people", "folks", "everyone"],
    "individual": ["person", "someone"],
    "numerous": ["lots of", "many", "tons of", "a bunch of"],
    "sufficient": ["enough"],
    "insufficient": ["not enough"],
    "subsequently": ["then", "after that", "later"],
    "previously": ["before", "earlier", "back then"],
    "approximately": ["about", "roughly", "around"],
    "possess": ["have", "own", "got"],
    "possesses": ["has", "owns"],
    "obtain": ["get", "grab", "pick up"],
    "obtained": ["got", "picked up"],
    "commence": ["start", "begin", "kick off"],
    "commenced": ["started", "began", "kicked off"],
    "terminate": ["end", "stop", "wrap up"],
    "terminated": ["ended", "stopped", "wrapped up"],
    "assist": ["help", "give a hand"],
    "assisted": ["helped"],
    "acquire": ["get", "pick up"],
    "acquired": ["got", "picked up"],
    "demonstrate": ["show"],
    "eliminate": ["cut out", "get rid of", "remove"],
    "establish": ["set up", "create", "build"],
    "establish": ["set up", "start"],
    "exceptional": ["amazing", "great", "outstanding"],
    "additional": ["more", "extra"],
    "conventional": ["standard", "usual", "normal", "typical"],
    "components": ["parts", "pieces", "bits"],
    "component": ["part", "piece"],
    "functionality": ["features", "what it does"],
    "methodology": ["method", "approach", "way"],
    "perspective": ["view", "angle", "take"],
    "consequently": ["so", "because of this"],
    "predominantly": ["mostly", "mainly"],
    "ultimately": ["in the end", "at the end of the day"],
    "inherently": ["naturally", "by nature"],
    "specifically": ["in particular", "especially"],
    "notably": ["especially"],
    "evident": ["clear", "obvious"],
    "aspect": ["part", "side", "angle"],
    "aspects": ["parts", "sides"],
    "various": ["different", "all kinds of", "several"],
    "crucial": ["key", "really important", "vital"],
    "ensure": ["make sure"],
    "ensures": ["makes sure"],
    "ensuring": ["making sure"],
    "prior to": ["before"],
    "in order to": ["to"],
    "due to the fact that": ["because"],
    "for the purpose of": ["to", "for"],
    "in the event that": ["if"],
    "on the other hand": ["but then", "alternatively"],
    "as a matter of fact": ["actually", "in fact"],
    "at this point in time": ["right now", "now"],
    "in the near future": ["soon", "before long"],
}


def _swap_predictable_words(text: str) -> str:
    """Replace predictable / formal words with casual alternatives."""
    for formal, alternatives in WORD_SWAPS.items():
        # Use word boundaries for single words, exact match for phrases
        if " " in formal:
            pattern = re.compile(re.escape(formal), re.IGNORECASE)
        else:
            pattern = re.compile(r'\b' + re.escape(formal) + r'\b', re.IGNORECASE)

        if pattern.search(text):
            replacement = random.choice(alternatives)
            # Only replace one occurrence at a time (feels more natural)
            text = pattern.sub(replacement, text, count=1)
    return text


# ═══════════════════════════════════════════════════════
#  10. FULL HUMANIZATION PIPELINE
# ═══════════════════════════════════════════════════════

def _full_humanize(text: str) -> str:
    """Apply the complete chain of transformations."""
    text = _remove_ai_phrases(text)
    text = _apply_contractions(text)
    text = _fix_passive_voice(text)
    text = _swap_predictable_words(text)
    text = _add_burstiness(text)
    text = _inject_casual_language(text)
    text = _add_imperfections(text)

    # Final cleanup
    text = re.sub(r'  +', ' ', text)
    text = re.sub(r' ,', ',', text)
    text = re.sub(r' \.', '.', text)
    text = text.strip()

    return text


# ═══════════════════════════════════════════════════════
#  PUBLIC API
# ═══════════════════════════════════════════════════════

def humanize_text(input_text: str, num_versions: int = 3) -> list[str]:
    """Humanize the given text, returning `num_versions` variations.

    Pipeline:
    1. Validate word count (≤ 2000).
    2. Split text → chunk into model-sized pieces.
    3. DOUBLE-PASS paraphrase each chunk (destroys original structure).
    4. Reassemble and apply aggressive humanization post-processing.
    5. Return distinct variations.
    """
    word_count = len(input_text.strip().split())
    if word_count > WORD_LIMIT:
        raise ValueError(f"Text has {word_count} words — limit is {WORD_LIMIT}.")

    sentences = _split_into_sentences(input_text)
    chunks = _chunk_sentences(sentences)

    versions: list[str] = []

    for version_idx in range(num_versions):
        random.seed(version_idx * 7919 + 42)  # prime-based seed for variety

        paraphrased_chunks = []
        for chunk in chunks:
            # DOUBLE-PASS: paraphrase the paraphrase
            result = _double_paraphrase(chunk)
            paraphrased_chunks.append(result)

        # Reassemble
        full_text = " ".join(paraphrased_chunks)

        # Apply aggressive humanization
        random.seed(version_idx * 3571 + 13)
        full_text = _full_humanize(full_text)

        versions.append(full_text)

    random.seed()
    return versions