"""
Complete 107-day DSA curriculum combining Phase 1 (53), Phase 2 (24), Phase 3 (25),
plus 5 structured phase-review and mock interview sessions.
"""
from tracker.services.data_dsa_phase1 import PHASE1_DSA_TOPICS, dsa_item
from tracker.services.data_dsa_phase2 import PHASE2_DSA_TOPICS
from tracker.services.data_dsa_phase3 import PHASE3_DSA_TOPICS


def build_drill_topic(slug, category, title, focus_topics, code_snippet, pattern_name, question, answer):
    """Build structured review/consolidation/mock-set DSA topic with all 11 fields."""
    return dsa_item(
        slug=slug,
        category=category,
        title=title,
        difficulty="medium",
        pattern_name=pattern_name,
        problem_statement=f"Timed interview consolidation session covering: {', '.join(focus_topics)}. Prioritize any topic marked as Struggled or linked to unresolved mistakes.",
        examples="Solve 2-3 problems from memory in 45 minutes, then spend 15 minutes reviewing edge cases and time/space complexity.",
        how_to_identify="Recognize cues: sorted -> Binary Search/Two Pointers; subarray/window -> Sliding Window/Prefix Sum; LIFO/monotonic -> Stack/Deque; shortest unweighted -> BFS; choices/combinations -> Backtracking/DP.",
        brute_force="Always verbalize the naive brute-force baseline and complexity before jumping to the optimal solution.",
        optimal_approach="Select the optimal pattern and write clean, bug-free Python with boundary guards.",
        python_code=code_snippet,
        line_by_line=[
            "Step 1: Clarify input constraints, empty/single cases, duplicates, and negatives.",
            "Step 2: Write clean Python without looking at notes.",
            "Step 3: Dry-run with a small concrete example line-by-line.",
        ],
        dry_run="Trace 1 normal case and 2 edge cases manually verifying variable/pointer states on each iteration.",
        complexity="Review exact Time & Space complexity for each problem solved.",
        similar_question="Re-solve 1 unresolved entry from your Mistake Tracker independently.",
        subtopics=focus_topics,
        why_important="Spaced mixed review prevents forgetting earlier phases while learning new topics.",
        real_world_usage="Simulates real backend coding rounds combining core DS & algorithms.",
        interview_questions=[{"question": question, "answer": answer}],
    )


_PHASE1_REVIEW = build_drill_topic(
    slug="dsa-review-phase1",
    category="Arrays",
    title="Phase 1 Revision: Arrays, Hashing, Sliding Window, Binary Search & Prefix Sum",
    focus_topics=["Arrays (20)", "Hashing (6)", "Two Pointers (3)", "Sliding Window (6)", "Binary Search (7)", "Strings (7)", "Prefix Sum (4)"],
    code_snippet="def two_sum_or_sliding_check(nums, k):\n    # Practice choosing HashMap vs Sliding Window vs Binary Search\n    seen = {0: 1}\n    running = total = 0\n    for x in nums:\n        running += x\n        total += seen.get(running - k, 0)\n        seen[running] = seen.get(running, 0) + 1\n    return total",
    pattern_name="Phase 1 Mixed Review",
    question="When do you pick Prefix Sum + HashMap over Sliding Window for subarray sum problems?",
    answer="When the array contains negative numbers (breaking sliding window monotonicity) or asks for exact count of subarrays summing to k.",
)

_PHASE2_REVIEW = build_drill_topic(
    slug="dsa-review-phase2",
    category="Stack",
    title="Phase 2 Revision: Sorting, Stack, Queue/Deque, Linked List & Recursion",
    focus_topics=["Sorting (5)", "Stack & Monotonic Stack (5)", "Queue & Monotonic Deque (4)", "Linked List (6)", "Recursion (4)"],
    code_snippet="def reverse_list_template(head):\n    prev, curr = None, head\n    while curr:\n        nxt = curr.next\n        curr.next = prev\n        prev, curr = curr, nxt\n    return prev",
    pattern_name="Phase 2 Mixed Review",
    question="When should you use a Monotonic Stack vs a Monotonic Deque?",
    answer="Monotonic Stack solves 'next greater/smaller element' queries; Monotonic Deque solves fixed/bounded sliding-window min/max queries where old elements expire from the front.",
)

_PHASE3_REVIEW = build_drill_topic(
    slug="dsa-review-phase3",
    category="Dynamic Programming",
    title="Phase 3 Revision: Trees/BST, Heaps, Graphs, Backtracking & DP",
    focus_topics=["Trees & BST (7)", "Heap / Priority Queue (4)", "Graphs BFS/DFS (5)", "Backtracking (4)", "Dynamic Programming (5)"],
    code_snippet="def bfs_shortest(adj, src, dst):\n    from collections import deque\n    q = deque([(src, 0)])\n    seen = {src}\n    while q:\n        node, d = q.popleft()\n        if node == dst: return d\n        for nxt in adj.get(node, []):\n            if nxt not in seen:\n                seen.add(nxt)\n                q.append((nxt, d + 1))\n    return -1",
    pattern_name="Phase 3 Mixed Review",
    question="How do you distinguish Backtracking from Dynamic Programming?",
    answer="Backtracking enumerates ALL valid combinations/permutations; DP counts or optimizes (min/max) over overlapping subproblems without enumerating every path.",
)

_STRUGGLED_REVIEW = build_drill_topic(
    slug="dsa-review-struggled-priority",
    category="Arrays",
    title="Struggled Topics Priority Drill (Weak-Area Reinforcement)",
    focus_topics=["Revisit every topic marked Struggled", "Resolve Mistake Tracker entries independently", "Re-write solutions from scratch"],
    code_snippet="# Open Revisions -> High Priority & Mistake Tracker -> Unresolved\n# Re-solve each problem cleanly without looking at previous code.",
    pattern_name="Targeted Weak-Area Revision",
    question="What is the fastest way to eliminate recurring coding-round mistakes?",
    answer="Identify the exact missed pattern cue (e.g., boundary condition, negative numbers, visited-on-enqueue) and re-solve from scratch 3+ days later without notes.",
)

_FINAL_MOCK = build_drill_topic(
    slug="dsa-final-mock-round",
    category="Dynamic Programming",
    title="Final Full-Length DSA Mock Interview (Phase 1 + 2 + 3)",
    focus_topics=["1 Core Array/Sliding Window/Binary Search problem", "1 Stack/Linked List/Tree/Graph problem", "1 Heap/DP problem", "Full complexity & edge-case walkthrough"],
    code_snippet="# Timed 60-minute simulation:\n# 1) Clarify constraints & examples (3 min)\n# 2) Explain brute force & optimal approach (7 min)\n# 3) Code + dry run + complexity (45 min)",
    pattern_name="Interview Simulation",
    question="What should you do if you get stuck in a live DSA interview?",
    answer="Start from the brute-force solution, trace a small example to spot repeated work or monotonicity, and communicate your thought process clearly.",
)

DSA_TOPICS = (
    list(PHASE1_DSA_TOPICS)          # 53 topics (Days 1-53)
    + [_PHASE1_REVIEW]               # 1 topic   (Day 54)
    + list(PHASE2_DSA_TOPICS)        # 24 topics (Days 55-78)
    + [_PHASE2_REVIEW]               # 1 topic   (Day 79)
    + list(PHASE3_DSA_TOPICS)        # 25 topics (Days 80-104)
    + [_PHASE3_REVIEW, _STRUGGLED_REVIEW, _FINAL_MOCK]  # 3 topics (Days 105-107)
)
