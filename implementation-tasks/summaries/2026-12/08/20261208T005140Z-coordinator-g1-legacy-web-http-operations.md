# G1 旧Staging WebのHTTP操作

- Worker: `coordinator`
- Attempt: 旧Staging Webと現行Rust APIの静的照合
- Outcome: `completed`
- Execution Repository: `spec`、`web`、`control-plane`
- Updated At: 2026-12-08T00:51:40Z

## 実行結果

旧Staging Web `4c61fc2` と現行Web `68adf446` が呼ぶAPIを、共通ヘルパーのパス組み立てとHTTPメソッドまで追って比較した。38パスの56操作が両版にあり、Control Plane `ecd2b5c7` の公開契約とRustルーターにも全56操作がある。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- `git show` で固定コミットのWebソースを取得し、TypeScript ASTから取り出した呼出しに、招待の確認コード送信・受諾・拒否とTask統合確認の共通処理を手作業で補った。旧版と現行版の差分は0件。GET 27、POST 21、PATCH 3、DELETE 5件を確認した。
- `contracts/operations.json` の記載と、`http.rs` が取り込むRustの `.route(...)` 登録を比較した。56件のWeb操作は両方に一致した。
- 既存Web CIと、配布元と同じtreeで成功したRust実DB試験を参照した。Rustの集約試験には依頼作成・会話・承認・取下げ、担当・コメント、Human Gate、招待、削除確認、Draft、統合確認が含まれる。[Webの配布記録](../../tickets/10-deployment-and-quality/AWOP-10-02/20261207T135529Z-coordinator-web-protocol-staging-release.md) [Control Planeの配布とCI](../../tickets/11-release-plan/AWOP-11-02-R2/20261207T151834Z-coordinator-control-plane-merge-staging.md)

## Findings

- 担当変更、本人受領、Human Gateの承認者、初期解析の開始条件を該当画面で一部照合した。旧WebだけのAPI操作は見つからなかった。[業務操作の読み取りレビュー](./20261208T004854Z-review-g1-web-legacy-actions-slot-1-attempt-01.md)
- 招待取消と追加Role変更のClient関数は両版にある。どちらの `src/app` にも同関数の呼び出し元はなかった。参加者削除後の再取得と、削除できたことを確認してから成功を表示する条件は両版にある。[設定操作の読み取りレビュー](./20261208T004916Z-review-g1-web-legacy-access-actions-slot-2-attempt-01.md)

## Follow-up

- 今回はHTTP操作の消失を調べた。各画面の全操作・本文・失敗時表示の比較は未完了。今回のHTTP一覧をStagingでの実機操作成功の証拠には使わない。
