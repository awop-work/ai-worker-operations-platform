# protocol-contract-mixed-guard-audit 実行Summary

- Task: protocol-contract-mixed-guard-audit
- Worker: slot-2
- Attempt: 24cd8dfe-d3bd-4003-ad80-eabdae791dde
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-10-30T14:24:42.826Z

## 実行結果

読み取り専用の部分監査で、独立した判断が残る候補を4か所確認しました。移動された契約の全分岐と正本要件を網羅できていないため、残存箇所の完全な一覧ではありません。変更やテスト実行はしていません。

## 変更Path

- なし

## 検証

- git status --short; git diff --name-status main; git diff --name-status: local mainとの差分と作業ツリーを確認。作業ツリーの変更は除外指定された2ファイルのみ。
- git diff main -- runner-api および対象箇所の読み取り: 差分と移動先の一部を確認。大きな差分出力は途中で切れたため、全分岐を確認した証拠にはならない。テストは契約に従い実行していない。

## Findings

- 報告（未検証）: 提案: runner-api/runner-cli-task-contract.ts:579 の replay 判定は、action の一致、共通 identity、RESUME 時の previousExecutionId を一式に残している。operationId による new 判定は分離済みだが、残りの異なる判断軸を読み分ける必要がある。action、identity、RESUME 固有の照合を現在の左から右の順で局所的に分け、同じ失敗と replay/new の結果を維持する。tests/runner-protocol-contract.test.ts:1638 付近の replay・不一致ケースを確認対象とする。
- 報告（未検証）: 提案: runner-api/runner-conversation-contract.ts:1653 は、identity の照合を先に分離している一方、impact analysis の result operation、actor role、context version を同じ失敗条件に残す。各条件は出力種別、権限、入力版という別の変更理由を持つ。現行順で個別に検証し、すべてを通過した後だけ parseRepositoryImpactAnalysis を呼ぶ形が最小の候補。SAFE_STOPPED の分岐と既存のエラーを維持する。
- 報告（未検証）: 提案: runner-api/runner-conversation-contract.ts:1673 の承認結果照合は operation の型判定と decision・contentDigest の照合をまとめている。operation 判定を先に分離して型を絞り、その後 decision、digest の順に確認すれば変更理由が明確になる。現行の SAFE_STOPPED 除外、短絡順序と runnerConversationFailure を維持する。
- 報告（未検証）: 提案: runner-api/runner-finalizer-contract.ts:559 は抽出済みの identity 照合と completion 内容照合を一つの guard に結合している。前者の失敗時に後者を評価しない順序を保ったまま、連続する guard にすることで stale identity と操作別 completion の判断境界を明示できる。同じ finalizerFailure を返し、SUCCEEDED 以外で completion 照合が true になる現行挙動を維持する。tests/runner-protocol-contract.test.ts:255 および :332 付近が関連する。
- 報告（未検証）: 現状維持候補: runner-api/initial-analysis-transport.ts:243 の projectId と repositoryId は同じ claim scope の一致判定であり、operationKey と入力形状はすでに先に分離されている。runner-api/runner-initial-analysis-contract.ts:401 の全フィールド一致は同一 binding の replay と結果照合に共用され、同ファイル:423 の契約説明も全フィールド一致を要求している。長さだけを理由に分割を推奨しない。
- 報告（未検証）: 確認範囲: runner-api/initial-analysis-transport.ts、request-intake-contract.ts、runner-transport-contract.ts、task-checkpoint-receipt.ts、task-contract-schema.ts、task-transport.ts、task-workflow-contract.ts の local main 差分を確認。runner-cli-task-contract.ts、runner-conversation-contract.ts、runner-finalizer-contract.ts、runner-initial-analysis-contract.ts は上記の判定と周辺を部分確認。runner-protocol-contract.ts の移動差分は出力が切れたため部分確認。clarifying-contract.ts、pairing-client.ts、planned-task-impact.ts、remote-cancel-post-revert-confirmation.ts、remote-cancel-transport.ts は差分の一部のみ確認。
- 報告（未検証）: 未確認: 上記部分確認ファイルの残りの変更分岐、移動前後の全対応、requirements の該当要件、関連テストの全ケース。runner-api/code-graph-contract.ts と runner-api/task-decision-answer.ts は明示的な除外対象として未レビュー。runner-api 以外の変更ファイルは本監査の対象外。

## Follow-up

- 残りの移動済み契約と正本 requirements を対象範囲内で照合し、候補の網羅性と既存テストによる評価順・エラーの保護を確認する。
