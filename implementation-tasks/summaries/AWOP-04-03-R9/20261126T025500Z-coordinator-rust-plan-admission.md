# Rust Control Plane の初期 Plan 登録

## 変更

- 承認済み Contract と現行の Map、Planned Impact の根拠を照合する。Plan、Task、依存関係、Impact、Queue、競合判定と結果受領を一つの PostgreSQL トランザクションで保存する。
- 旧版の物理・意味的競合判定を参照し、現在の Task と同一 Project 内の他 Task を照合する。測定済み Queue ポリシーを指定したローカルプレビューから使える。受付トランザクションは直列化失敗時に再試行する。
- Dashboard と Task Detail に保存済みの現行世代の競合結果と Map を投影する。物理・意味判定の内部結果と、DB に保存される公開判定名を区別する。
- 捕捉済み Backup の世代保存に、同じ内容の再送、更新された内容と旧世代の拒否を追加した。Workflow の未継続結果を再照合するローカル起動オプションを用意した。

## 検証

- 固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6`、Rust 1.99.1 で整形、警告をエラーとする Clippy、Cargo の対象テストを確認した。
- 隔離 PostgreSQL で初期 Plan の保存とロールバック、Backup 本体・削除記録と再送、Dashboard の複数 Repository・現行 Map・復元世代フィルターを確認した。Workflow 復旧の SQL 4 本の構文と型を PostgreSQL で確認した。
- 初期 Plan と Workflow 復旧の時点で macOS arm64 のリリースビルドを作成し、隔離 DB に対してワーカー無効で HTTP Health 200 と正常停止を確認した。

## 残る確認

- 初期 Plan は合成データによる DB 検証まで。実 Runner の承認結果を経由する確認と、Legacy の任意の状態 JSON に対する全照合順序の比較は未実施。
- Workflow 復旧の再起動と同時スキャンの効果、既存 Finalizer の自動継続、Backup 取得元との結合は未受入。
- Linux amd64 のビルドには固定済みの `cpufeatures 0.3.1` が必要。配布切替、公開、デプロイ、コミットは実施していない。
