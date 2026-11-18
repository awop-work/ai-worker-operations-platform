# 現行 Runner の C6 実環境テストと結果再送

- Worker: coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: control-plane、runner
- Updated At: 2026-11-18T07:20:45Z

## 実行結果

[準備済みの復元イメージ](20261118T054831Z-coordinator-c6-restore-image.md)を使い、保存状態の残る専用 VM のディスクを複製した。コピー上に欠けていたゲストエージェントと LaunchDaemon 設定を配置し、Runner の R10 テストで認証済みの結果、ゲスト停止、共有解除を確認した。元の VM のディスクと保存メモリは複製中に変化していない。

C6 のテスト設定に安全処理の起動項目と合成 OAuth 資格情報を追加した。テスト用のリポジトリ設定と同意を作り、実 API の受領可能応答の後にタスクを投入するようにした。

最初の結果が保存された後、リースのバージョンを更新すると、同じ結果を再送しても安全キューの再登録が競合することを実 DB で再現した。結果の認可と同一性の確認を通した上で、新規保存時だけ安全キューへ登録する。結果保存、受領確認、キュー登録は同一トランザクションで行う。

## 変更Path

- `src/control-server/runner-transport/task-transport.ts`
- `tests/integration/awop-05-11-c1-task-transport.test.ts`
- `tests/integration/awop-05-11-c6-live-transport.test.ts`
- `tests/unit/awop-05-11-c1-task-transport.test.ts`

## 検証

- C1 実 DB 回帰は修正前に再送を拒否。修正後は1件成功、失敗・スキップ0件。保存結果は1件のままで、受領確認のバージョンも維持した。
- C6 は現行の署名済み Runner、実 macOS VM、専用 PostgreSQL とループバック HTTPS で1件成功、失敗・スキップ0件。実タスク、Heartbeat、結果一意保存、同一結果再送、異なる結果・別 Project・古い Session／Execution・失効 Credential の拒否、再接続を確認した。
- 関連単体34件が成功。認可拒否と、結果の保存後に安全キューの書き込みが失敗する場合のロールバックを確認した。型検査、対象 Lint、本番用ビルド、作業ブランチと検証コピーの差分照合、`git diff --check` は成功した。
- 最終差分を反映後、CI が使う DB リセット CLI で新規の専用 PostgreSQL 16 を準備し、現在の Critical DB 全22ファイルを実行した。108件成功、失敗・スキップ0件。Demo CLI の起動と共通の TAP 判定も通過した。検証時の Control Plane 入力 SHA-256 は `7c4ed8ffbb70beff2bab30fd7266ba74ae8c55948d15f7352ed7c69c74e2fb07`。

## Findings

- 修正前の C6 では結果再送時の HTTP 409 が複数回あり、別の試行では結果待ちのタイムアウトが一度あった。修正後の実環境テストは診断注入なしで完走し、ゲストのディスクを開いたプロセスも残らなかった。

## Follow-up

- C0 の統合検証計画だけを、同じ入力で DB リセット CLI と全108件を通した根拠で再評価した。Jev は追加確認を選び、根拠の競合を次の確認候補に出したが、いずれも基準未満だった。現行経路の検証に具体的な不足は確認できず、C0 は下書きのまま。
- 親チケットの受け入れには、残る対象タスクの判定が必要。
