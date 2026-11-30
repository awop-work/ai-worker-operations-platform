# test-audit-independent-protocol-01 実行Summary

- Task: test-audit-independent-protocol-01
- Worker: slot-1
- Attempt: 43e58a72-8726-40c8-bf01-9e82f6e86d72
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-19T14:23:00.024Z

## 実行結果

静的監査で対象8宣言すべてを分類: A 8、B 0、C 0、D 0、E 0、F 0、U 0。HEADは指定コミットだが、利用可能な読み取りツールでは現ファイルとコミットのバイト単位比較を実施できず、固定baselineの完全な検証は未了。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的なファイル読取・tests内の対象API名検索: 8宣言とCI実行経路を確認。テスト実行なし。
- HEAD参照の読取: 指定コミットと一致。worktree内容の対commit比較は未実施。

## Findings

- 報告（未検証）: 分類の前提: Aは対象公開APIにおける各宣言内の固有の契約検出を根拠とし、同一入力・結果・故障を検出する代替はprotocolのtests内の対象API名検索では見つからなかった。実装の別名経由や検索範囲外Consumerまで含めた重複の不存在は証明していない。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:30 「initial-analysis progress parser accepts all defined phases」 A: Runner公開entrypointのendpoint定数、RESOLVING／ANALYZING／PUBLISHINGの受理、FAILEDの解析結果を検査。公開wire契約の肯定例を検出する。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:44 「initial-analysis progress parser rejects invalid identity and sequence」 A: 空・不正な各identity、負数generation／sequence、安全整数超過sequenceを拒否する公開入力境界を検査。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:59 「initial-analysis progress parser requires a safe reason only for failure」 A: FAILEDでreasonなし・不安全なreason、非FAILEDでreasonあり、未知phaseを拒否する契約を検査。
- 報告（未検証）: tests/initial-analysis-progress.test.ts:75 「initial-analysis progress parser rejects extra fields and fixes replay identity」 A: 余分なrawLog拒否、同一報告replay、増加sequenceのnew、同一sequence異内容および古いsequenceの拒否を検査。冪等性とstale判定に関わるが、実際のサーバー保存や認可を検証するテストではない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:33 「checkpoint receipt parses through the public Runner API entrypoint」 A: 正規receiptの構造同値と結果・identity・stopのfreezeを検査。null completionもこの入力で通る。公開入口dist/runner-api/index.jsを直接importするが、package名による解決自体は検証していない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:41 「checkpoint receipt snapshots completion references and accepts null completion」 A: 非null completedOperationの値とfreezeを検査。名前に反してこの宣言自体はnullを検査せず、nullは同ファイル:33で検査する。freeze以外の元入力変更に対するsnapshot独立性は実証していない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:53 「checkpoint receipt rejects unknown fields, unsupported versions and malformed identities」 A: 余分なフィールド、version、generation、identity、digest、SHA、日時、branch、ネストした余分なフィールドを個別拒否する。各入力のどれかが通れば失敗するが、拒否理由は検証しない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:73 「checkpoint receipt rejects accessors, non-plain prototypes and oversized records without reading values」 A: getter未実行を明示確認しつつaccessorを拒否、非plain prototype、ownKeysがthrowするProxy、長すぎるIDの拒否を検査。Proxyが独自にthrowするケースは、parserが安全にProxyを判別したことまでは証明しない。
- 報告（未検証）: CI経路は .github/workflows/ci.yml:3-7,16-19,38-39 のPR・main push上のself-hosted macOS ARM64ジョブから npm test、package.json:60-65 のbuild、型検査成功後 node --test --experimental-strip-types tests/*.test.ts。両ファイルはglobに一致し、宣言にskipや条件は見えない。ただしrunnerの稼働、先行step成功、実際のCI実行結果は未確認。実行状態と検出価値は独立しており、Aでも先行失敗などで実行されない可能性がある。Dを裏付ける恒常的な未実行条件や無効な全assertionは確認していない。
- 報告（未検証）: 要件上、requirements/09-interface-and-artifacts.md:97 は初期解析段階と失敗の区別を、requirements/05-local-runner.md:108-119 はcheckpointからの再開・照合を記述する。対象のparser単体テストを、その上位の認可・永続化・実際の復旧の証明とは扱わない。
- 報告（未検証）: 指定HEADは .git/refs/heads/main の81074ac10f0502472cc7f7ffb7597814b71e4a0dと一致し、提供された開始時git statusはclean。ただし現時点のworktreeと当該commitのファイル内容は比較できず、差異の有無を確定していない。過去の監査分類は参照していない。

## Follow-up

- git diff --quiet 81074ac10f0502472cc7f7ffb7597814b71e4a0d -- tests/initial-analysis-progress.test.ts tests/task-checkpoint-receipt.test.ts package.json .github/workflows/ci.yml などの読み取り専用比較結果を提供し、固定baseline一致を確認する。
