# Control Plane のマージと Staging・Production 配布

Control Plane PR #171 の `develop` マージでは、通知ワークフローが手動起動のみだったため Staging 配布が始まらなかった。配布通知を復旧し、両環境で対象ブランチにマージされたコミットの Rust 版をビルドする。旧版への切戻しは G2 まで維持する。[Control Plane PR #172](https://github.com/awop-work/awop-control-plane/pull/172)・[配布 PR #261](https://github.com/awop-work/ai-worker-operations-platform/pull/261)

- `develop` マージではイベントのコミットを Staging に配布する。[Staging 手順](../../../../deployment/staging/README.md)
- `main` マージではイベントのコミットを Linux amd64 向けにビルドし、Production に配布する。成功済み Staging 成果物を使う手動昇格も引き続き利用できる。[Production 手順](../../../../deployment/production/README.md)
- Rust 同士の通常更新では、運用者と配布処理が別々に新規受付を停止できる。移行初回と切戻しは G1 の確認手順に従う。[移行の受入条件](../../../../research/migrations/rust/compatibility-matrix.md)

両環境のマージ通知に言語選択の設定はなく、ソース SHA と対象リポジトリを渡す。配布テストの対象には、Staging に存在しない main コミットの梱包・配布、ビルド元が異なる場合の拒否、手動昇格、受付停止と再開を含む。実環境への配布は各環境の切替時に確認する。

## Web の配布

Web も `develop` の通知を復旧した。`main` の既存通知と合わせてテストし、どちらもマージ SHA を渡し、中央が Web のみを選ぶことを確認した。11月18日の Production 通知は成功したが、配布先で `awop-web` が設定ファイルを読めず事前検査で停止した。PR と CI の範囲で確認し、配布先ホストの状態は未確認である。[Web PR #57](https://github.com/awop-work/awop-web/pull/57)・[Production の実行記録](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/44285650243/job/134741407325)
