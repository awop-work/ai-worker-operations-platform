# AWOP-10-35-C1 Node.js更新後の検証

基点7ca261cbe1279c317f675046edb637a188f043ccと利用者のNode.js24.22.1対応を含むSnapshotで確認した。今回のCI差分は独立Typecheck Stepの3行削除のみ。他の順序、production／Native Build、C2／Integration guard、配布物検証、Release設定は今回の修正では変更していない。別作業の配布コード・テスト・Release設定・engine差分を保持した。

- Test compile成功、23.144秒。Unitは946件中945 pass、既存skip1、失敗・cancel・todoなし。86.641秒。
- C2 Git通知の既存TAP guardは1件pass、失敗・skip・cancel・todoなし。0.508秒。
- Integrationは最初の並行検証で243件中240 pass、2 fail、1 timeout cancelだった。失敗はWorkflow通知／Journal再送2件とIMPACT_REVIEW1件。Sourceを変更せず該当3件だけ再実行し3件pass。続いて負荷を下げた全体再実行で243件すべてpass、失敗・skip・cancel・todoなし。204.355秒。初回665.103秒の失敗記録も内部に保持した。負荷との因果は断定しない。
- production／macOS Native Build成功18.895秒。未署名bundle成功15.158秒、distribution検証2.089秒、実DMG検証4.495秒。Node runtimeは24.22.1実体を使用。
- `git diff --check`成功。Source Snapshot SHA-256は3e8eb9a650d4028383784752977a91925a6e982c2be8da10e579bee2251c7886。

隔離したSourceコピーと独立したローカルGit metadataで検証し、元Repository・依存pin・borrowしたnode_modulesを書き換えていない。旧Node24.14での検証やGit metadata不足による初回環境失敗は現在Snapshotの成功の代用にしていない。成功済みUnit／Native／DMGをIntegration再実行時に繰り返していない。

正式署名・公証・Release公開、Hosted CI成功／短縮率、CPU負荷は未検証。これらを通常CIの重複型検査削除の局所成功と混同しない。Commit・Push・外部サービス変更なし。
