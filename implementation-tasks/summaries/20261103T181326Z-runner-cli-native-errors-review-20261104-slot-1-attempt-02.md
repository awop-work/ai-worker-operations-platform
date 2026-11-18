# runner-cli-native-errors-review-20261104 実行Summary

- Task: runner-cli-native-errors-review-20261104
- Worker: slot-1
- Attempt: 785199ba-e130-4e84-958f-198c8a49ee80
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T18:13:26.531Z

## 実行結果

CLI、onboarding、実際の登録クライアントと回帰テストを読み取り専用でレビューした。実運用では Pairing 拒否の専用結果が生成されず、専用表示に到達しない。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/runtime/cli.ts src/runtime/main.ts src/runtime/runner-onboarding.ts: 順に cdbafe04b7ed52ed5531cf5d2b83c5c9e88a5096ab4067e2ca77cccd2e6caa80、05a3691ddd5ddc55735860baa2321402edf405a153de1c85544117c5737cc295、f5c5b41960512045d821f2c2d9513615b2df704d3d37b68e359f8fc7d84b4065。CLI と main は指定された直前ハッシュと異なり、レビューには提供された直前との差分を使用した。
- 対象ソース、正式 Ticket、指定 Summary、直接影響を受ける unit test の静的確認: 完了。契約上の制約に従い、テスト、実装、外部サービス接続は実行していない。

## Findings

- 報告（未検証）: [P2] 実際の登録クライアントは Pairing 拒否結果を返さない。src/runtime/main.ts:1329 は createRemoteCancelHttpClient を組み立て、src/runtime/cli.ts:155 はその結果をそのまま転送する。一方、src/cancel/remote-cancel-http.ts:295 の registerAt は非成功 HTTP 応答を例外に変換し、成功時は登録結果のみを返す。そのため src/runtime/cli.ts:834 と src/runtime/main.ts:1380 の専用拒否分岐は通常の実運用では到達せず、拒否も汎用操作失敗になる。tests/unit/awop-05-02-cli.test.ts:173 と tests/unit/awop-05-10-r7-app-onboarding.test.ts:307 は専用結果を返す注入ダブルを使っている。提案: 実クライアントの判定可能な拒否契約を確認して安全な結果へ変換し、実クライアントを組み込む回帰テストを追加する。HTTP エラーの全てを Pairing 拒否と決めつける根拠は確認できていない。
- 報告（未検証）: 観測: 引数解析失敗は固定メッセージと終了コード 2、操作例外は固定の汎用メッセージと終了コード 1、明示的な拒否結果と不正な binding はそれぞれ固定メッセージと終了コード 1 になる。成功時は検証済み binding を出力する。登録は一度だけ呼ばれ、App のサービス起動は binding 検証後に行われる。サービス起動失敗は登録後の別の失敗として報告される。根拠: src/runtime/cli.ts:825、src/runtime/main.ts:1370。
- 報告（未検証）: 観測: src/runtime/cli.ts:266 の記述子取得は例外を捕捉し、アクセサーを実行しない。失効 Proxy については Array.isArray 自体が例外を投げ得るが、onboarding helper の検査は catch 内にあり、src/runtime/main.ts:1378 と CLI の操作境界にも catch がある。tests/unit/awop-05-10-r7-app-onboarding.test.ts:169 と :187 は記述子トラップと失効 Proxy を helper 経由で検証している。これらのテストは実行していない。
- 報告（未検証）: 観測: registerRunnerFromOnboarding は src/runtime/runner-onboarding.ts:102 に残るが、指定された src/runtime と src/transport の呼び出し検索では製品側の利用はなく、直接の利用は対象テストのみだった。実際の App 経路は src/runtime/main.ts:1372 で入力解析と登録処理を直接実行する。
- 報告（未検証）: 未検証: 不正 JSON または 16,384 バイト超の App 標準入力は shell の入力分類に到達せず、src/runtime/main.ts:1595 と :1620 により固定の Configuration error、終了コード 1 となる。これは提供された直前との差分からは本 refactor による変化と確認できない。実プロセス経路の回帰テストと実サービス動作は確認していない。

## Follow-up

- なし
