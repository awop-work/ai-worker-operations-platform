# transport-acceptance-contract-diagnosis-20261101 実行Summary

- Task: transport-acceptance-contract-diagnosis-20261101
- Worker: slot-1
- Attempt: 56a3b492-4647-4924-bf21-a9df02dc3ee4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T00:07:47.967Z

## 実行結果

認可動作を厳密に維持するという文言を競合時の結果まで文字どおり適用すると、後続の意図的な失効競合修正とは両立しない。一方、有効な認可の下での動作を維持し、既存の安全要件に反する競合を修復する解釈なら整合する。過去の具体的な6指摘のうち3件は解消済み、3件は依頼された独立判断の分離という観点で残っている。正式な受入基準の変更や受入判断は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 作業ツリーの内容は 456d57fe9c90fca8232a855009be29b37df8d8a5b1a55d85a25f9801769515de。Git HEAD は 033f0e0089d495ad2168a0c0b6e4bc529a412bf8 だが、内容ハッシュは Git revision ではない。
- 指定範囲のソース、テスト、要件、4件の過去報告の静的照合: 読み取りのみ。契約に従いテスト、DB、ネットワークは実行していない。依存先実装や実行時の保証は独立に検証していない。

## Findings

- 報告（未検証）: 認可競合: 事前認可の成功後、書込み前に Repository Runner Binding の失効が確定した場合、従来は事前認可を基に永続化され得たが、現在は書込みトランザクション内で ALLOWED 行を再確認し拒否する。Event、Artifact、Git report の direct／queued 経路が対象で、既存データの replay 判定前にも適用される。src/control-server/runner-transport/task-transport.ts:1671、:1620、:2961、:3140、:3177。tests/integration/awop-05-11-c1-task-transport.test.ts:1144 は拒否と新規永続化・Artifact body がないことを検査する設計。これは意図が記録された安全修正であり、requirements/05-local-runner.md:141-147 の最新権限確認と Repository 実行許可に沿う。一般的な認可状態すべての競合が解決済みとは判断しない。
- 報告（未検証）: 競合の順序: 書込み側が先に共有ロックを取得した場合、並行失効は書込みの commit を待つ。tests/integration/awop-05-11-c1-task-transport.test.ts:1246 は Event でこの順序と失効後の拒否を検査する設計。したがって、失効要求の開始時刻だけで全書込みを拒否する仕様とは評価しない。
- 報告（未検証）: postfix 1 — isCancelResultCommand: 解消済み。src/control-server/runner-transport/task-transport.ts:2585 は action と operation を先に読み、action 側、operation 側の順に分岐している。
- 報告（未検証）: postfix 2 — 元エラーと workflowCause の障害分類: 解消済み。src/control-server/runner-transport/task-transport.ts:2694 の isWorkflowPersistenceUnavailable は競合と永続化エラーを各対象について順に判定し、呼出側は :2765 で診断付き unavailable を返す。
- 報告（未検証）: postfix 3 — waiting safe-stop replay と workflow result replay: 独立判断の分離が未完了。src/control-server/runner-transport/task-transport.ts:2734 は両経路を OR のまま同じ acceptedResultLog に渡す。短絡順と同一のログ呼出を保ちながら各経路を分けられる。現時点で機能不具合と断定する根拠はない。
- 報告（未検証）: postfix 4 — Audit と Artifact の欠落判定: 独立判断の分離が未完了。src/control-server/runner-transport/task-transport.ts:1536 は両方 null を MISSING、片方だけ null を CONFLICT とする複合条件を残す。各状態を順に分岐する場合もこの真理値表と読み取り順を維持する必要がある。現時点で結果の誤りは確認していない。
- 報告（未検証）: whole-file 1 — projectId と repositoryId の検証: 独立判断の分離が未完了。src/control-server/runner-transport/task-transport.ts:1678 は projectId 欠落と repositoryId 型不正を OR で結ぶ。二つの guard に分ける場合は既存の評価順と同じ拒否を保つ。これは機能上の認可回避の指摘ではない。
- 報告（未検証）: whole-file 2 — Lease 解放と checkpoint receipt: 解消済み。src/control-server/runner-transport/task-transport.ts:2867 は released の確認を外側に分離し、内側では safeSummary の型絞り込みと receipt の存在確認を一体として扱う。後者は安全な参照に従属するため、さらに分割すること自体を必要な修正とはしない。../../tickets/10-deployment-and-quality/AWOP-10-35/20261031T230800Z-checkpoint-decision-investigation.md は候補の実ソース反映を記録する。

## Follow-up

- 残る3件を整理する場合は、短絡・getter・例外・戻り値・トランザクションの順序を維持して検証する。認可動作の厳密維持と意図的な安全修正の受入上の扱いは、正式な権限を持つ担当者が判断する必要がある。
