# census-backup-commands 実行Summary

- Task: census-backup-commands
- Worker: slot-1
- Attempt: a42ecb96-37ef-4267-bd48-d09fbad7ae1d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:41:13.339Z

## 実行結果

81a55d6 の package.json と scripts には、比較対象となる operator 向け backup／restore／backup cleanup CLI が見つからなかった。現在の awop-db には関連コマンドがあるが、旧 CLI のオプションや出力との対応は確定できない。

## 変更Path

- なし

## 検証

- git show 81a55d6:package.json; git ls-tree -r --name-only 81a55d6 -- scripts; git grep -n -i -E 'backup|restore|cleanup' 81a55d6 -- scripts package.json: 静的調査を完了。Git は一時キャッシュを作成できない警告を出したが、各コマンドは終了コード 0 で対象を読み取った。
- 現在の crates/awop-control-plane/src/bin/awop-db.rs および awop_db/backup_cli.rs を静的確認: 使用法、コマンド振り分け、引数解析と公開出力を確認した。実行テストやサービス接続は行っていない。

## Findings

- 報告（未検証）: 観測: 81a55d6:package.json:11–56 の npm scripts に backup／restore／backup cleanup コマンドはない。同 revision の scripts に対する検索でも、load measurement の内部 cleanup やテストの参照はあるが、operator 向け backup CLI は見つからなかった。db:test:reset はテスト DB 用であり、backup cleanup として数えていない。
- 報告（未検証）: 観測: 旧実装には CLI ではなく、81a55d6:src/control-server/backup/backup-retention.ts:257,296,335,633,676,707 に retention、scheduled backup、integrity inspection、deletion replay、external transfer の関数がある。対応する現在の CLI 入口は crates/awop-control-plane/src/bin/awop-db.rs:11–14,27–44 と awop_db/backup_cli.rs:25–140 にあるが、関数と CLI の同等性は旧コマンドの対照にはならない。
- 報告（未検証）: 観測: 現在の backup 関連 CLI は init-project-deletion-ledger-local、reconcile-project-deletion-local <project>、export-backup-project-state-local <new-output>、export-backup-local <project> <generation> <approval.json> <new-output>、inspect-backups-local <project>、scheduled-backup-local <project> <schema-version> [last-attempt-ms]、capture-backup-local <project> <backup> <schema-version>、restore-backup-local <project> <backup> <schema-version> <previous-generation>、restore-backup-file-local <project> <backup> <schema-version> <previous-generation> <encrypted-file>。宣言と実際の振り分けはそれぞれ crates/awop-control-plane/src/bin/awop-db.rs:11–14 と awop_db/backup_cli.rs:25–140 で確認できる。
- 報告（未検証）: 観測: 現在の scheduled-backup-local は成功時に削除 generation 数を表示し、実行しない場合は「Backup schedule skipped」を表示する（crates/awop-control-plane/src/bin/awop_db/backup_cli.rs:105–130）。inspect-backups-local は JSON report を出力する（同:82–103）。旧 CLI の公開出力が特定できないため、出力変更とは判定できない。
- 報告（未検証）: 未解決: 指定 revision と対象範囲では旧 operator CLI の具体的な action、option、出力を特定できず、欠落または変更の有無を対応行付きで判定できない。

## Follow-up

- 比較対象の旧 CLI が別 revision または別パスにある場合、その revision と対象パスを提示してください。
