# AWOP-10-36 Node.js更新後の検証

登録契約とFinalizer契約の分離を、Node.js 24.22.1で確認した。Sourceは基点f438eceから既存1ファイルと新規2ファイルのみ。登録・Finalizerの移動ブロックは基点とbyte単位で同一。公開入口、Wire、Version、Error、alias、Map Phase 1例外を変更していない。

- `npm test`: strict/noEmitOnError Buildと189 Testが成功。失敗・skip・cancel・todoなし。23.450秒。
- `npm pack --dry-run --json`: 70配布ファイル。全12公開入口のJS／宣言と、新モジュール2組のJS／宣言を確認。3.221秒。
- 使い捨てConsumerコピーを新しい配布内容へ接続し、production型検査と4入口の実行時解決が成功。Control Plane655 Source／400 Protocol参照、Runner160／152、Web91／5。元Source・依存pin・node_modulesは変更していない。
- 独立した読み取り専用レビューは指摘なし。公開210名、constructor／alias参照、検証／catch／freeze／直列化順序、循環・不要Importを確認。Workerの公開値／型と27差分観測の証拠も保持した。
- tracked差分の`git diff --check`と新規2ファイルの空白・末尾改行検査が成功。

Consumer検査はNext生成route型、framework Build、Consumer runtime Integrationを含まない。旧Node24.14.0の検証を今回の成功の代用にはしていない。Node更新差分を保持し、CI差分は別Worktreeに保存。Hosted CI改善率、正式署名、公証、公開は未検証。Commit・Push・依存公開なし。

初回Consumer検証用のパス比較はmacOSの`/var`と`/private/var`の表記差を誤判定したため、実体Path比較へ修正した。修正後に3Consumerの型検査と新Package参照を確認した。製品Sourceの不具合ではない。

関連レビュー: [Protocol差分レビュー](../../../2026-10/22/20261022T151739Z-protocol-extraction-review-20261022-slot-1-attempt-01.md)。
