# Control Plane のマージと Staging・Production 配布

Control Plane PR #171 の `develop` マージでは、通知ワークフローが手動起動のみだったため Staging 配布が始まらなかった。配布通知を復旧し、Staging と Production で個別に Rust 版を選べるようにした。G2 で TypeScript 実装を撤去するまで、旧版の配布と切戻しを維持する。[Control Plane PR #172](https://github.com/awop-work/awop-control-plane/pull/172)・[配布 PR #261](https://github.com/awop-work/ai-worker-operations-platform/pull/261)

- `develop` マージではイベントのコミットを Staging に配布する。Rust 配布に成功した run は、配布物と Git ツリーの照合に使う記録を保存する。[Staging 手順](../../deployment/staging/README.md)
- `main` マージでは、同じツリーで Staging に成功した Rust アーカイブと service unit を昇格する。PRD のマージ SHA と Staging の SHA が異なる場合も、元の配布記録を追跡できる。[Production 手順](../../deployment/production/README.md)
- Rust 同士の通常更新では、運用者と配布処理が別々に新規受付を停止できる。移行初回と切戻しは G1 の確認手順に従う。[移行の受入条件](../../docs/migrations/rust/compatibility-matrix.md)

模擬マージイベントと実ワークフローの通知・受付ステップで、両ランタイムの選択、SHA の受け渡し、不正入力の拒否を確認した。Rust の単体テストで受付停止の維持と Staging 成果物の選別を確認した。配布試験では別のコミットにある同一ツリーで Staging の成果物を再利用し、Rust 同士の更新後に受付を再開できた。異なるツリーは梱包時に拒否された。実環境への配布は各環境の切替時に確認する。

## Web の配布

Web も `develop` の通知を復旧した。`main` の既存通知と合わせてテストし、どちらもマージ SHA を渡し、中央が Web のみを選ぶことを確認した。11月18日の Production 通知は成功したが、配布先で `awop-web` が設定ファイルを読めず事前検査で停止した。PR と CI の範囲で確認し、配布先ホストの状態は未確認である。[Web PR #57](https://github.com/awop-work/awop-web/pull/57)・[Production の実行記録](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/44285650243/job/134741407325)
