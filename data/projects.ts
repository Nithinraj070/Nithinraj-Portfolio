export const projects = [
  {
    slug: "ctfproof",
    title: "CTFProof",
    type: "Security engineering",
    tech: ["Go", "Windows", "ZIP", "PCAPNG"],
    repo: "https://github.com/Nithinraj070/CTFProof-v1",
    intro:
      "An offline Windows CLI that checks what CTF authors are about to hand to players.",
    problem:
      "A single misplaced flag or credential can undo a carefully designed challenge. I wanted a repeatable way to review the actual handout while keeping sensitive material on the author’s machine.",
    architecture:
      "An external policy defines which paths belong to the player and which are for the author. The Go CLI captures the release inputs, checks the manifest and inspects supported ZIP structures. It scans the declared player-facing text for flag and credential patterns.",
    challenge:
      "A clean scan can be misleading when a format couldn’t be inspected. The report separates findings from coverage, so an incomplete check remains visible. It also withholds matched values to avoid turning the report into a second leak.",
    detail:
      "The public V1 tool validates release inputs. It doesn’t publish the package. My separate work on format-aware forensic inspection includes PCAPNG parsing. That experimental work sits outside the V1 release.",
    steps: ["Capture inputs", "Check policy & ZIPs", "Report coverage"],
  },
  {
    slug: "gamemetrics",
    title: "GameMetrics",
    type: "Full-stack application",
    tech: [
      "Flutter",
      "Dart",
      "Firebase Authentication",
      "Cloud Firestore",
      "Firebase Storage",
      "Google Sign-In",
    ],
    intro:
      "A Flutter app for keeping a game library, playtime and achievements in one place.",
    problem:
      "A list of games tells me what I own. I also want to see what I’ve played, what I’ve finished and where my time goes.",
    architecture:
      "Flutter and Dart power the interface. Firebase Authentication handles identity with Google Sign-In. Cloud Firestore stores application records and Firebase Storage handles files. Firebase Functions sit between the client and external game services.",
    challenge:
      "Importing library data means dealing with more than one service. Steam and IGDB requests go through backend functions so their API credentials stay out of the distributed app.",
    detail:
      "The library supports tracking completion, favorites and ratings alongside playtime. Achievement tracking and the statistics view turn those records into a picture of gaming activity.",
    steps: ["Sign in", "Organize library", "Review playtime"],
  },
  {
    slug: "gamechain",
    title: "GameChain",
    type: "Blockchain prototype",
    tech: ["React", "Vite", "ethers.js", "Solidity", "ERC-721", "Hardhat"],
    intro:
      "A local prototype that traces the ownership of digital game assets through ERC-721 transfers.",
    problem:
      "When an asset changes hands, how can a viewer check its current holder and trace earlier transfers? I used a local blockchain to explore that question with original or fictional assets.",
    architecture:
      "A React and Vite client uses ethers.js to read from a Hardhat node. MetaMask signs registration and transfer transactions. The Solidity contract uses OpenZeppelin ERC-721, recording creator details separately from the current owner.",
    challenge:
      "Files can be too large to store on-chain. The contract retains a metadata reference and the media stays off-chain. The history view queries Transfer events from the start of the local chain, a practical approach for a local demonstration.",
    detail:
      "After registration, a viewer can inspect a token, transfer it from an authorized wallet and check the updated owner and event history. The record applies only inside the prototype. It grants no copyright or commercial game license.",
    steps: ["Connect wallet", "Register token", "Trace transfers"],
  },
  {
    slug: "cricket-analytics",
    title: "Cricket Analytics Dashboard",
    type: "Academic engineering project",
    tech: ["Python", "pandas", "scikit-learn", "Streamlit"],
    intro:
      "An academic dashboard that uses ball-by-ball cricket data to estimate a batter’s runs before a match.",
    problem:
      "Recent scores tell only part of a player’s story. I wanted to see what batting position, opponent, venue and past form could tell us about the next innings.",
    architecture:
      "The Python pipeline uses seven inputs, including three- and five-innings averages, recent strike rate and past performance by venue and opponent. Median imputation handles missing values before a 300-tree random forest estimates runs.",
    challenge:
      "A random split could let later performances influence predictions for earlier matches. I trained on seasons through 2025 and held out 2026 for evaluation with MAE, RMSE and R².",
    detail:
      "The Streamlit dashboard lets a viewer pick a player and match, inspect pre-match statistics and compare the model’s estimate with the observed runs. The difference is especially useful for understanding where a prediction breaks down.",
    steps: ["Build features", "Estimate runs", "Compare innings"],
  },
];
