# 仕様PR #286とRunner PR #79のレビュー対応

- Worker: Coordinator
- Attempt: 手動記録（pr-review-corrections）
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T04:31:47Z

## 実行結果

仕様PR #286（811c2b2c〜fc2ef5c3）の第2フェーズに対する4件と、awop-runner PR #79（9e82198〜611db3d）の配布手順1件を修正した。第2フェーズは親24件、子136件、単独1件の計161件。実行単位は137件、概算490人日。全件BACKLOGのままで、実装や受け入れは行っていない。

## 変更Path

- implementation-tasks/17-phase-2/ の README.md、EXECUTION_ORDER.md、TRACEABILITY.md、tickets/ の該当親子チケット。
- awop-runner の README.md（PR #79、0be3422）。

## 検証

- git diff --check、51節・AC-01〜38との対応、リンク、所有先、親子の工数、依存と着手順を照合した。循環なし。第1フェーズのチケットと管理規約はfc2ef5c3から変更なし。
- awop-ops の check-traceability、check-decision-mapping、check-open-decisions は失敗。第1フェーズの集計、A-25、B-09等の既存の指摘で、811c2b2cと終了コード・出力が一致した。
- Runnerの旧Workflow、現行スクリプト、ローカル手順を照合した。bash -n、通常CIのYAMLと未署名検証の確認、0be3422のvalidateは成功。正式な署名・公証・DMG作成・公開は未実施。

## Findings

- #286 ① PHASE_1.md の終了判定は依頼者の指定により対象外。引き継ぎ・打ち切りの記録と状態を維持した。
- #286 ② 要件05 §8.9・AC-30。Runnerの起動とCA読込みがMacのアプリに依存するため、AWOP-17-08-C8にLinuxの起動、通信、ビルド、通常CIを割り当てた。ARM64実機とAMD64成果物を区別した。
- #286 ③ 要件16 §24.5・AC-33。AWOP-17-19-C9に現管理者の認可、本人のRunnerへの配送、版・重複の照合と保存を割り当てた。本体提案から製品Taskを作らない。
- #286 ④ 要件15 §23.6・AC-32。AWOP-17-18-C9で確認方法を契約に引き継ぎ、C7・C8とAWOP-17-25-C3で検証失敗と閲覧まで照合する。既存の承認とVerifierを使う。
- #286 ⑤ 先行成果とファイル予約を区別した。登録とMarkdown候補を分け、一般Taskの復旧をコンテナ側が使う。先行なしは12件、最終段階はR2-W15。日程や同時実行数を保証するものではない。
- #79 要件05・決定B-06・要件11 §19.5。廃止したWorkflowの版・環境・ビルド確認をローカル手順に移し、承認コミットとDMGの照合記録を明記した。

## Follow-up

第2フェーズ専用の検査をawop-opsに追加する案は任意の改善提案として残した。実環境の試験と配布は各チケットの着手条件や公開時の承認に従う。
