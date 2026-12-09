# AWOP-10-08-C0 実行Summary

- Task: AWOP-10-08-C0
- Worker: coordinator
- Attempt: G1のQueue待ちの同条件比較
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T04:52:26Z

## 実行結果

同じMacと専用PostgreSQLに、独立した合成Project・Runner・Taskを用意した。Rust `38a5020` のルーターと `7712161` に残るTypeScriptの受領ハンドラーに同じ形式の要求を交互に渡した。両方とも認証と実DBの受領処理を通り、全32件で受理、TaskのQueueからの取出し、Claimの保存を確認した。

| Control Plane | 測定数 | Queue待ちの中央値 | 最小–最大 |
|---|---:|---:|---:|
| TypeScript `7712161` | 12 | 68.5 ms | 58–118 ms |
| Rust `38a5020` | 12 | 5 ms | 3–10 ms |

## 変更Path

- 製品コードの変更なし。試験用コードは共通開発基盤に保存し、作業コピーの一時差分を取り除いた。

## 検証

- 試験専用DBに81件のMigrationを適用した。共通の合成データから各経路に別のProjectを割り当て、受領要求の直前にDBで `eligible_at` を記録し、保存された `claimed_at` との差を計算した。各経路4件のウォームアップを除外し、どちらを先に呼ぶかを対ごとに入れ替えた。
- Rust 1.99.1のデバッグ試験と、Node.js 24.22.3のJitiでロードしたTypeScriptを使用した。RustはAxumのハンドラーをプロセス内で実行し、TypeScriptは常駐する試験プロセスの標準入出力経由で同じ要求を渡した。実際のTLS通信、Runnerでのタスク起動、同時受領時の待ち、本番ビルドの速度比較は測定範囲外。
- 1件成功、失敗・skipなし。試験専用DBとロールを削除し、使用した作業コピーで製品差分がないことを確認した。

## Follow-up

- 本番構成でのQueue待ちと、同じ実行機・キャッシュ条件でのCI比較は別の受入条件として残る。
