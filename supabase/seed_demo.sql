-- Curio Demo Seed — Adds 6 realistic mastered topics to preview Mastery Archive,
-- Domain Mastery bars, Activity Heatmap, Streaks, and Spaced-Repetition Memory Checks.
-- Safe & 100% reversible! To remove ONLY these demo topics later, run:
--   delete from public.topics where wiki_page_id < 0;

do $$
declare
  v_user_id uuid;
  t1 uuid;
  t2 uuid;
  t3 uuid;
  t4 uuid;
  t5 uuid;
  t6 uuid;
begin
  select id into v_user_id from auth.users order by created_at asc limit 1;
  if v_user_id is null then
    raise exception 'No signed-in user found in auth.users yet. Sign in to Curio first.';
  end if;

  -- Clean up any previous demo seed so this script is safe to re-run
  delete from public.topics where user_id = v_user_id and wiki_page_id < 0;

  -- 1. The Bronze Age Collapse (14 days ago -> triggers Memory Check Due!)
  insert into public.topics (
    user_id, title, wiki_page_id, category, teaser, study_time, wiki_url, wiki_extract,
    image_url, status, notes, best_score, created_at, completed_at
  ) values (
    v_user_id,
    'Late Bronze Age collapse',
    -9001,
    'History',
    'Around 1177 BCE, interconnected Mediterranean empires—from Mycenaean Greece to the Hittite Empire—vanished within a single generation, leaving behind one of archaeology''s greatest mysteries.',
    '25–35 min',
    'https://en.wikipedia.org/wiki/Late_Bronze_Age_collapse',
    'The Late Bronze Age collapse was a time of widespread societal collapse during the 12th century BC in the Eastern Mediterranean, Aegean, and Near East. Palatial economies relied heavily on long-distance trade in copper and tin to make bronze; drought, earthquakes, invasions by the Sea Peoples, and rebellions combined into a cascading systems collapse.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Lion_Gate_Mycenae_Greece.jpg/960px-Lion_Gate_Mycenae_Greece.jpg',
    'completed',
    'Key takeaway: It was not one single cause (like only the Sea Peoples), but a "systems collapse" where hyper-specialized palatial economies broke down when tin/copper trade routes failed alongside prolonged drought.',
    90,
    now() - interval '15 days',
    now() - interval '14 days'
  ) returning id into t1;

  -- 2. Spinoza's Monism (11 days ago -> triggers Memory Check Due!)
  insert into public.topics (
    user_id, title, wiki_page_id, category, teaser, study_time, wiki_url, wiki_extract,
    image_url, status, notes, best_score, created_at, completed_at
  ) values (
    v_user_id,
    'Baruch Spinoza',
    -9002,
    'Philosophy',
    'Baruch Spinoza''s 17th-century Ethics argued that God and Nature are one single infinite substance (Deus sive Natura), radically dissolving Descartes'' split between mind and body.',
    '20–30 min',
    'https://en.wikipedia.org/wiki/Baruch_Spinoza',
    'Baruch Spinoza was a Dutch philosopher of Portuguese Sephardi origin who laid the groundwork for the 18th-century Enlightenment. His magnum opus Ethics presents a monistic metaphysics in geometric order: there is only one substance (God or Nature), and human freedom comes from understanding necessity rather than escaping causality.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Spinoza.jpg/640px-Spinoza.jpg',
    'completed',
    'Substance monism: mind and matter are not separate substances (contra Descartes), but two attributes of the exact same reality. Freedom = understanding adequate causes.',
    80,
    now() - interval '12 days',
    now() - interval '11 days'
  ) returning id into t2;

  -- 3. Tardigrade Cryptobiosis (4 days ago)
  insert into public.topics (
    user_id, title, wiki_page_id, category, teaser, study_time, wiki_url, wiki_extract,
    image_url, status, notes, best_score, created_at, completed_at
  ) values (
    v_user_id,
    'Tardigrade',
    -9003,
    'Biology',
    'Microscopic eight-legged extremophiles capable of surviving the vacuum of space, boiling water, and intense radiation by entering a glass-like suspended animation called cryptobiosis.',
    '15–25 min',
    'https://en.wikipedia.org/wiki/Tardigrade',
    'Tardigrades, known colloquially as water bears, are water-dwelling eight-legged segmented micro-animals. During anhydrobiosis they retract into a dry tun state and produce intrinsically disordered proteins (TDPs) that vitrify cellular components into a protective biological glass.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/SEM_image_of_Milnesium_tardigradum_in_active_state_-_journal.pone.0045682.g001-2.png/800px-SEM_image_of_Milnesium_tardigradum_in_active_state_-_journal.pone.0045682.g001-2.png',
    'completed',
    'Tun state + TDPs (tardigrade-specific intrinsically disordered proteins) vitrify cell membranes so desiccation doesn''t shred proteins. Dsup protein shields DNA from radiation.',
    100,
    now() - interval '4 days',
    now() - interval '4 days'
  ) returning id into t3;

  -- 4. Quantum Decoherence (3 days ago)
  insert into public.topics (
    user_id, title, wiki_page_id, category, teaser, study_time, wiki_url, wiki_extract,
    image_url, status, notes, best_score, created_at, completed_at
  ) values (
    v_user_id,
    'Quantum decoherence',
    -9004,
    'Physics & Space',
    'How continuous interaction with the surrounding environment rapidly erases quantum interference, explaining why everyday macroscopic objects appear classical instead of in superposition.',
    '25–35 min',
    'https://en.wikipedia.org/wiki/Quantum_decoherence',
    'Quantum decoherence is the loss of quantum coherence when a quantum system becomes entangled with its environment. Off-diagonal interference terms in the reduced density matrix decay exponentially fast, selecting stable pointer states without requiring a mysterious conscious observer.',
    null,
    'completed',
    'Decoherence explains the apparent disappearance of superposition via environmental entanglement (off-diagonal density matrix terms vanish), though it doesn''t by itself select a single outcome.',
    90,
    now() - interval '3 days',
    now() - interval '3 days'
  ) returning id into t4;

  -- 5. Byzantine Iconoclasm (2 days ago)
  insert into public.topics (
    user_id, title, wiki_page_id, category, teaser, study_time, wiki_url, wiki_extract,
    image_url, status, notes, best_score, created_at, completed_at
  ) values (
    v_user_id,
    'Byzantine Iconoclasm',
    -9005,
    'History',
    'Two turbulent periods in the 8th and 9th centuries when Byzantine emperors banned religious images, sparking a fierce theological and political clash with monastic defenders of icons.',
    '20–30 min',
    'https://en.wikipedia.org/wiki/Byzantine_Iconoclasm',
    'Byzantine Iconoclasm refers to two periods in the history of the Byzantine Empire (726–787 and 814–842) when the use of religious images or icons was opposed by imperial authorities. John of Damascus defended icons by distinguishing veneration (proskynesis) from worship reserved for God alone (latreia).',
    null,
    'completed',
    'Leo III started it in 726 CE; John of Damascus drew the key distinction between veneration (proskynesis) and true worship (latreia). Ended with the Triumph of Orthodoxy in 843 CE.',
    80,
    now() - interval '2 days',
    now() - interval '2 days'
  ) returning id into t5;

  -- 6. Gödel's Incompleteness Theorems (today)
  insert into public.topics (
    user_id, title, wiki_page_id, category, teaser, study_time, wiki_url, wiki_extract,
    image_url, status, notes, best_score, created_at, completed_at
  ) values (
    v_user_id,
    'Gödel''s incompleteness theorems',
    -9006,
    'Math & Tech',
    'Kurt Gödel''s landmark 1931 proofs shattered Hilbert''s dream of a complete mathematical foundation by showing that any consistent system strong enough for arithmetic contains unprovable truths.',
    '25–40 min',
    'https://en.wikipedia.org/wiki/G%C3%B6del%27s_incompleteness_theorems',
    'Gödel''s incompleteness theorems are two theorems of mathematical logic establishing inherent limitations of every formal axiomatic system capable of modelling basic arithmetic. Using Gödel numbering, he constructed a self-referential sentence asserting its own unprovability.',
    null,
    'completed',
    '1st theorem: Any consistent formal system capable of Peano arithmetic has true statements it cannot prove. 2nd theorem: Such a system cannot prove its own consistency.',
    90,
    now() - interval '1 day',
    now()
  ) returning id into t6;

  -- Add realistic submitted exam records (mix of 1st-try and 2nd-try passes)
  insert into public.exams (topic_id, user_id, attempt_number, status, correct_count, total_questions, score_percent, passed, created_at, submitted_at) values
    (t1, v_user_id, 1, 'submitted', 9, 10, 90, true,  now() - interval '14 days', now() - interval '14 days'),
    (t2, v_user_id, 1, 'submitted', 6, 10, 60, false, now() - interval '12 days', now() - interval '12 days'),
    (t2, v_user_id, 2, 'submitted', 8, 10, 80, true,  now() - interval '11 days', now() - interval '11 days'),
    (t3, v_user_id, 1, 'submitted', 10, 10, 100, true, now() - interval '4 days',  now() - interval '4 days'),
    (t4, v_user_id, 1, 'submitted', 9, 10, 90, true,  now() - interval '3 days',  now() - interval '3 days'),
    (t5, v_user_id, 1, 'submitted', 7, 10, 70, false, now() - interval '2 days',  now() - interval '2 days'),
    (t5, v_user_id, 2, 'submitted', 8, 10, 80, true,  now() - interval '2 days',  now() - interval '2 days'),
    (t6, v_user_id, 1, 'submitted', 9, 10, 90, true,  now(),                      now());

  -- Add Wikipedia study source links for the archive detail view
  insert into public.sources (topic_id, user_id, title, url, source_type, description, channel_or_site) values
    (t1, v_user_id, 'Late Bronze Age collapse', 'https://en.wikipedia.org/wiki/Late_Bronze_Age_collapse', 'wiki', 'Comprehensive historical overview of the 12th-century BCE Mediterranean collapse.', 'en.wikipedia.org'),
    (t2, v_user_id, 'Baruch Spinoza', 'https://en.wikipedia.org/wiki/Baruch_Spinoza', 'wiki', 'Biography and philosophical overview of Spinoza''s Ethics and monism.', 'en.wikipedia.org'),
    (t3, v_user_id, 'Tardigrade', 'https://en.wikipedia.org/wiki/Tardigrade', 'wiki', 'Biology, ecology, and extremophile survival mechanisms of water bears.', 'en.wikipedia.org'),
    (t4, v_user_id, 'Quantum decoherence', 'https://en.wikipedia.org/wiki/Quantum_decoherence', 'wiki', 'Mechanism explaining the quantum-to-classical transition.', 'en.wikipedia.org'),
    (t5, v_user_id, 'Byzantine Iconoclasm', 'https://en.wikipedia.org/wiki/Byzantine_Iconoclasm', 'wiki', 'Theological and imperial conflicts over religious imagery in Byzantium.', 'en.wikipedia.org'),
    (t6, v_user_id, 'Gödel''s incompleteness theorems', 'https://en.wikipedia.org/wiki/G%C3%B6del%27s_incompleteness_theorems', 'wiki', 'Formal logic proofs and consequences of Gödel''s 1931 theorems.', 'en.wikipedia.org');
end $$;
