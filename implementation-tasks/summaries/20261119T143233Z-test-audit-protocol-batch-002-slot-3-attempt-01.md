# test-audit-protocol-batch-002 実行Summary

- Task: test-audit-protocol-batch-002
- Worker: slot-3
- Attempt: 97b30c24-7a6a-465b-add5-edae220e624f
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:32:33.651Z

## 実行結果

静的監査: 宣言17件、一次分類 A=16、B=0、C=1、D=0、E=0、F=0、U=0。分類は宣言単位であり、複数アサーションをまとめたもの。Aはこの監査で同一境界・結果・故障を検出する代替を特定できなかった公開契約テストであり、全Consumerにわたる唯一性の証明ではない。実行状態と価値は重複し得るため別に扱う。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3テスト、対応runner-api実装、package.json、.github/workflows/ci.yml、関連requirements/正式ticket、HEAD ref: 宣言17件を確認。テストやビルドは指示に従い未実行。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:3-8,16-19,38-39 はPRとmainへのpushでself-hosted runner上のnpm testを指定。package.json:60-65 はbuildと型テスト後に tests/*.test.ts をnode --testで実行し、対象3ファイルはglobに一致。宣言にskip条件は見当たらないが、runnerの可用性・実際のCI実行や成功は未確認。Dと価値分類は排他的な事実ではない。
- 報告（未検証）: 基準: .git/HEADおよび現在のmain refは指定の81074ac10f0502472cc7f7ffb7597814b71e4a0dを指す。作業ツリー差分は今回独立確認していないため、対象内容がコミットと完全一致するとは断定しない。
- 報告（未検証）: 要件根拠: spec側 requirements/08-maps.md:66-78,130-156,217-219 はCode Graph・初期解析と.env除外を定め、implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C19-R6-P-analysis-progress-protocol.md:33-37,48 は進捗形式、拒否および再送を明記する。Supervisor提案のBindingとCode Graph関連は implementation-tasks/04-workflow/tickets/AWOP-04-13-C6-initial-impact-baseline.md:65-69 に対応する。
- 報告（未検証）: tests/code-graph-contract.test.ts:15 — 'Code Graph retains static callsite metadata and unresolved count in a frozen versioned contract' — A: callsite行番号・未解決件数の保持とnodes配列・edgeのfreezeを同時検証。runner-api/code-graph-contract.ts:81-96 の公開snapshot出力に対応。
- 報告（未検証）: tests/code-graph-contract.test.ts:22 — 'Code Graph accepts analyzed file endpoints for imports and top-level calls' — A: 3 edge例でファイル→ファイル、ファイル→外部、ファイル→symbolのIMPORTS/CALLSと返却内容を検証。analyzed fileをendpoint集合に入れる契約はrunner-api/code-graph-contract.ts:72-79。
- 報告（未検証）: tests/code-graph-contract.test.ts:31 — 'Code Graph rejects edge endpoints absent from analyzed files and graph nodes' — A: loopの4例は未解析file source、未存在symbol source、未存在external target、未解析sourcePathを拒否。runner-api/code-graph-contract.ts:76-79 のそれぞれの束縛を検出。
- 報告（未検証）: tests/code-graph-contract.test.ts:39 — 'Code Graph validates relation and reference domains independently of endpoint binding' — A: 2×3種類の有効なrelation/reference組合せを保持し、2フィールド×3種類の未知値をTypeErrorで拒否。端点検証と別の公開enum境界。
- 報告（未検証）: tests/code-graph-contract.test.ts:56 — 'Code Graph rejects environment/absolute/traversal paths, duplicate identities, unsafe metadata and unknown fields' — A: 5 path例と8個のsnapshot例で.env、絶対/親/逆スラッシュ、version、未知field、node/edge重複、負数、未解析node path、line 0、URL表示名を拒否。個別assertが共通エラーを要求するため故障箇所の区別まではしない。
- 報告（未検証）: tests/code-graph-contract.test.ts:71 — 'Code Graph metadata accessors are rejected without evaluating them' — A: root nodes getterを実行せず拒否し、副作用を防ぐ入力境界を検証。runner-api/code-graph-contract.ts:24-30。
- 報告（未検証）: tests/code-graph-contract.test.ts:77 — 'Code Graph rejects edge accessors before validating edge values' — A: edge内getterを無効なsource identityと併置し、getter未実行かつ規定TypeErrorを確認。root getterの:71とは異なるネスト境界。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:30 — 'initial-analysis progress parser accepts all defined phases' — A: endpoint定数、3通常phaseの保持、およびFAILED全体の値を検証。ticket R6-P:48の公開wire契約。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:44 — 'initial-analysis progress parser rejects invalid identity and sequence' — A: loopの8例で5種類のidentity、負のgeneration、負数・安全整数超過sequenceを拒否。throwの型や理由は検証しない。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:59 — 'initial-analysis progress parser requires a safe reason only for failure' — A: FAILEDのreason欠落・自由記述、通常phaseのreason混入、未知phaseを拒否。ticket R6-P:35-36,48。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:75 — 'initial-analysis progress parser rejects extra fields and fixes replay identity' — A: rawLog拒否、同一報告replay、phase変更と同一phaseのsequence増加new、同sequence内容変更と古いsequenceの拒否を検証。runner-api/initial-analysis-transport.ts:188-209。assert.throwsは個々のエラー理由までは識別しない。
- 報告（未検証）: tests/initial-impact-supervisor-proposal.test.ts:5 — 'public Taskless Supervisor contract freezes a closed proposal' — A: 妥当なproposalでnodes配列freezeとrunnerSessionId保持を検証。closed shapeの拒否はこの宣言自体では確認せず:6が担う。
- 報告（未検証）: tests/initial-impact-supervisor-proposal.test.ts:6 — 'proposal refuses unknown fields, path-derived identity, duplicate relationship and missing nonce' — A: loopの4例でtaskId混入、空nonce、path由来feature identity、relationship重複を拒否。runner-api/initial-impact-supervisor-proposal.ts:42-48,58-62,82。
- 報告（未検証）: tests/initial-impact-supervisor-proposal.test.ts:7 — 'proposal rejects accessor without invoking it' — A: proposal rootのtrace getterを評価せず拒否する。Code Graphのgetterテストとは別の公開parserと入力境界。
- 報告（未検証）: tests/initial-impact-supervisor-proposal.test.ts:8 — 'semantic input digest ignores member ordering and includes actual input changes' — A: objectキー順非依存、schemaVersion変更によるdigest変更、root initialImpactProposal除外を確認。runner-api/initial-impact-supervisor-proposal.ts:104-105,131-140。
- 報告（未検証）: tests/initial-impact-supervisor-proposal.test.ts:10 — 'proposal preserves array validation order and propagates proxy exceptions' — C: relationshipsがnullならnodes proxyのlength例外より先に形式エラー、relationshipsが配列ならproxy例外をそのまま伝播することを検証。JSON wireで表現できないproxyによる検証順序の実装詳細で、通常の契約回帰検出価値は低い。例外伝播自体が意図的な公開互換契約かは未確認であり、削除前に確認が必要。
- 報告（未検証）: tests/initial-impact-supervisor-proposal.test.ts:26 — 'canonical digest rejects sparse arrays and excludes root fields only' — A: sparse arrayの拒否、root initialImpact除外とnested initialImpactのdigestへの反映を検証。:8はinitialImpactProposalのroot除外であり、同じ入力境界ではない。
- 報告（未検証）: B/E候補は提示しない: 同一入力・観測結果・検出故障を満たす具体的な代替は確認できず、対象はparser/digestのローカル単体境界で高価な実境界の反復も示されない。Fの廃止・到達不能も互換性と動的参照を含め立証していない。

## Follow-up

- C分類のproxy例外伝播が公開互換契約か、所有者が確認してから削除可否を判断する。
- 必要ならCoordinatorが同一snapshotのworktree差分と実CI実行結果を確認する。
