# Control Plane 再レビューで残った3件の対応

対象は Rust 移植候補の Control Plane PR #171。実装コミットは `0354d28`。Runner、Web、Protocol の契約変更は不要だった。[Control Plane の変更](https://github.com/awop-work/awop-control-plane/commit/0354d28fd7841635b412bcc68cb47a509db94dde)

| レビュー指摘 | 修正と確認結果 |
|---|---|
| ローカル取消しの STOP 配信 | Runner の通常の claim API で STOP を取消し専用の接続から先に探す。PostgreSQL 16 で通常の4接続をすべて占有し、認証済みの Runner が STOP を取得できること、再送期限後に同じ操作 ID と取消し内容を受信できることを確認した。 |
| 元の DB を失った場合の復号鍵 | 復旧用の資格情報は空の復元先 DB と Artifact 鍵束だけにして、別途保管した `version/keyBase64` 形式のバックアップ鍵で復元した。バックアップ鍵と Artifact の現行鍵または旧鍵が同一ならストレージの構成を拒否する。改変したバックアップは復元先 Volume を作る前に拒否した。 |
| DB 全体の世代管理と Project 削除 | 手動・定期取得をインスタンス単位で管理し、取得ラベルを変えても同じ12時間間隔と直近5成功世代を維持する。A・B の世代を取得後、通常の API で A を削除しても世代が残った。元の暗号化ファイルと削除後の Project 記録から B のデータ・本文を復元し、A と削除済み本文の不在を確認した。削除前の記録を最新のハッシュと組み合わせた場合は復元を拒否した。 |

既存 v1・v2 のカタログ行に移行 SQL を適用し、旧版と同じ Project 削除条件でも両世代が残り、Project 所有の行だけが削除されることを確認した。Rust テスト、Clippy、TypeScript の型検査、Prisma スキーマの検証と移行履歴からの照合が通過した。

外部ファイルからの復旧では、最新の削除まで反映した暗号化 Project 記録と、独立して保管した最新の SHA-256 が必要になる。書き出しと保管は運用担当が行う。試験は隔離 DB・Volume と合成データで実施した。[復旧手順](../../../../operations/backup/control-plane-recovery.md)
