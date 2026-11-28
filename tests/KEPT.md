# Kept tests

Tests are governed: a test file stays only with evidence. (a) a real product bug it guarded (fixing commit), (b) it pins a security guard or destructive-operation block, (c) it pins an external contract other software depends on. One-time tests are discarded after use. Add a file here with its evidence or do not commit it.

| File | Class | Evidence |
| --- | --- | --- |
| tests/teleproto-compat.test.ts | a | guards gramjs->teleproto StringSession compatibility (existing user sessions) and API surface used by Telex; no login possible |
