# review-g2-v27-required-rust-ci-coverage 実行Summary

- Task: review-g2-v27-required-rust-ci-coverage
- Worker: slot-1
- Attempt: 2931d07c-fcda-40fb-9956-c6cdcb9841e2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T16:31:31.979Z

## 実行結果

指定パッチのSHA-256が一致しないため、指定候補の受入可否は判定できない。手元のパッチ内容と候補スナップショットについて、最後の2ファイルのRust試験、DB準備、実行条件、および独立したcontinuationゲートを静的に確認した。全体CIは未実行。

## 変更Path

- なし

## 検証

- shasum -a 256 g2-control-plane-retire-twenty-one-legacy-gates.pending.patch: 実値はbe978aec500fa8bf3ceb97dbfbdb7e0c07d252bbfc7213a68d193dfb2f2cc810。契約指定値65837479b31d8896dc70bf34dea447f7a62796421120a2d2429acbcf457649b2と不一致。
- git rev-parse HEAD^{tree} および f9c1ecf^{tree}: 基準作業ツリーのHEAD treeとf9c1ecfのtreeはいずれもce546746cb9762a0b8bcbb5063664283bc2466f5。候補ディレクトリは独立したGit作業ツリーではなく、候補全体のtree IDは検証できなかった。
- CI設定・試験・移行文書の静的閲覧: テスト、CI、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観測: 旧restore試験の移行先として、候補のcrates/awop-control-plane/tests/restore_database.rs:8-12に無効化のDB試験、src/oauth_login.rs:271-286に復元後のBrowser再ログイン試験がある。.github/workflows/ci.yml:193-214で分離PostgreSQLとmigration済みfixtureを準備し、同:382-387でrestore用DBを複製、同:397-399で両試験を選択する。checkは同:24-36でrust_contractの成功を要求する。
- 報告（未検証）: 観測: 旧demo回帰の合成ケースはcrates/awop-control-plane/tests/initial_analysis_demo_http.rs:79-87にあり、.github/workflows/ci.yml:160-183で専用DB作成・migration・合成回帰actionを接続する。同:21、37-39により、同一リポジトリのPRと入力を有効にした手動実行では成功出力をcheckが要求する。fork PRと入力がfalseの手動実行では合成回帰は実行されない。移行文書docs/migrations/rust/compatibility-matrix.md:333は、旧必須CIの置換対象を合成Source、固定Demoをローカル受入と記載している。
- 報告（未検証）: 観測: 手元のパッチは旧21ファイルのstepだけを削除し、候補の.github/workflows/ci.yml:496-503のResult continuation専用stepを残す。同:439-442ではこのジョブはPR時にcheck成功後に動く独立ジョブであり、check自体はcontinuationの完了を待たない。branch protectionでこのジョブが必須かどうかは、許可されたローカル資料から確認できない。
- 報告（未検証）: 未解決: パッチの不一致に加え、候補スナップショット全体の同一性を確定できていないため、恒久的に必要なRust試験の選択漏れや不足する準備について網羅的な結論は出せない。上記のfork PRでの合成回帰の非実行は確認できるが、forkでも必須とする要件は確認できていない。

## Follow-up

- SHA-256が契約値と一致するパッチ、または更新済みの正しい契約値を提示してください。
- 指定候補の正確なスナップショットを識別できるtreeまたは検証可能な差分を提示してください。
