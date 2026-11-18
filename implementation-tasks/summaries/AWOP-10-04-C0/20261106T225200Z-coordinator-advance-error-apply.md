# 復旧世代の進行Error整理

- Worker: Coordinator
- Outcome: partial（直接反映、正式受入前）
- Execution Repository: control-plane
- Updated At: 2026-11-06T22:52:00Z

承認された差分を直接反映し、復旧世代の進行専用Errorの生成・判定と中継を削除した。失敗は固定メッセージの組み込みErrorで表し、別用途のGeneration Fence Errorは維持した。

## 変更Path

- `src/control-server/persistence/generation-fence.ts`
- `tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts`
- `tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts`

## 検証

- 反映後の単体テスト20件と専用ローカルDBテスト1件: 成功。いずれも失敗・skipなし。
- DBテストでは実際の制約違反後のrollbackと復旧処理の安全停止を確認。バックアップ入出力と安全マーカーはfixtureであり、実環境の復元演習ではない。
- 同一の製品ソースを使う隔離コピーから、正常な世代進行と旧Application Sessionの失効を実DBのtransaction内で確認した。検証後はrollbackし、世代の状態が元どおりでテスト用のUserとSessionも残らないことを確認した。確認用テストは製品Repositoryに追加していない。
- 製品・テスト用TypeScript検査、対象Lint、対象差分の`git diff --check`: 成功。
- 反映後の対象3ファイルは、検証済みの候補と内容が一致した。

## Follow-up

- 正式受入と全体の横断検証は未了。
