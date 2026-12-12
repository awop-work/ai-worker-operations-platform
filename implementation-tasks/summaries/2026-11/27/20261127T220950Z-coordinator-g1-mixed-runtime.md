# G1 の混在検証と配布候補

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: 5件の候補 PR で CI 成功。実 Staging と正式インストーラーの受入は保留。
- Execution Repository: spec、protocol、control-plane、runner、web
- Updated At: 2026-11-27T22:28:50Z

## 実行結果

旧新 Control Plane と旧新 Runner の組み合わせ4通りをローカル HTTPS と PostgreSQL 16 で検証した。各組み合わせで Task を受領し、同じキーで同じ Execution を取得した。通常結果を2回送信しても保存は1件だった。取消しの受け渡し2種類とそれぞれの再送、再接続後に旧セッションが HTTP 401 になることも確認した。Git ホスティングでの取消し結果は合成データを使用した。[互換行列と Queue 計測](../../../../research/migrations/rust/compatibility-matrix.md)

## 変更と検証

- Control Plane のダッシュボードは Map の履歴が残り、現在の Map が未設定の場合に 503 を返していた。旧版と同じ 200 と `map: null` を返すように修正し、PostgreSQL で回帰を確認した。Chrome で新旧双方のプロジェクト、Request、Task、Map の4画面と、削除の 403／404／204 を確認した。Lease 証明で使う30秒のテスト用資格情報と、大きな初期解析結果の送受信で使う有効期間を分け、該当する実 DB テストが通った。[Control Plane 候補](https://github.com/awop-work/awop-control-plane/pull/171)
- Runner で子プロセスがファイル記述子を継承した場合の起動ロック解除を修正した。macOS CI で新旧の検査が完走できるよう制限時間を調整し、更新後の Swift 引数とコンパイル対象を4つの GUI テストに反映した。4件ともローカルで成功した。[Runner 候補](https://github.com/awop-work/awop-runner/pull/69)
- Linux amd64 の Control Plane を固定依存でビルドした。2回梱包したアーカイブは同一で、SHA-256 は `3b1c2004d05f4cf53f33b5d46ffc8e0e1084c67adb2df7d97ab550eb9305b411`。
- Runner 候補から Developer ID 署名のみの macOS arm64 DMG を作り、署名、manifest、VM ヘルパーの権限を検証した。DMG を読み取り専用でマウントし、隔離ホームで旧サービス停止、候補の PAUSED 起動、切戻し後の登録情報と Journal のバイト一致を確認した。SHA-256 は `85defa901a55267cf6cb974c7b86cd14350460b2b9b0e17614b6ad32d4c2f9c8`。同じバージョン番号を持つ候補と旧版はテスト用に別の場所に配置した。

## GitHub の候補と最終 CI

| 対象 | 候補コミット | PR | 通過した検査 |
| --- | --- | --- | --- |
| Control Plane | `2e65c2a` | [#171](https://github.com/awop-work/awop-control-plane/pull/171) | [通常検査、Rust の契約・実 DB テスト、重要な DB 統合テスト](https://github.com/awop-work/awop-control-plane/actions/runs/46038243430) |
| Runner | `50ad3f1` | [#69](https://github.com/awop-work/awop-runner/pull/69) | [macOS での Rust ビルド・テスト、単体・統合テスト、旧新の未署名配布検査](https://github.com/awop-work/awop-runner/actions/runs/46074688986) |
| Protocol | `eaacd14` | [#22](https://github.com/awop-work/awop-protocol/pull/22) | [Protocol CI](https://github.com/awop-work/awop-protocol/actions/runs/46002680452) |
| Web | `083ff94` | [#56](https://github.com/awop-work/awop-web/pull/56) | [Web CI](https://github.com/awop-work/awop-web/actions/runs/46002677846) |
| 中央 | `a5e9f140` | [#260](https://github.com/awop-work/ai-worker-operations-platform/pull/260) | [配布検査](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46074722634) |

Control Plane では通常検査にある Git テストの子プロセス終了確認が1回失敗し、同じコミットで再実行すると通過した。原因は未特定。専用スキーマと全 DB グループの手動ジョブは PR の起動条件により対象外。Runner は最終候補のすべての CI ステップを通過した。上記の Linux アーカイブを生成した `ac9b2f2`、DMG を生成した `c64c112` から各 PR の最終コミットまでの差分はテストファイルのみ。5件ともドラフト PR のまま。

## 残る受入

稼働版との照合と実 Staging の切替・切戻し、正式インストーラーによる Runner 導入が残る。G2 の旧実装と比較器の撤去はこれらの受入後に行う。[切替手順](../../../../deployment/staging/README.md)
