# AWOP-09-19-C34 旧形式の承認者を Rust の一覧に反映

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T03:29:00Z

Human Gate の一覧を、旧データの承認者フィールドにも対応させた。旧版の判断リポジトリおよび現在の Rust の判断処理が受理する4種類のうち、ちょうど1個あるフィールドを使う。複数のフィールドがあるデータは承認者の特定に使わない。明示的な null の OPEN Gate は割り当て権限を持つ Project Admin に返す。Project、Task 担当、現承認者の条件は既存の契約に従う。

- 同じ合成 PostgreSQL データで、修正前は `approverId` 形式の本人宛て Gate が一覧から欠けた。修正後は本人宛て Gate と Task 担当として見える Gate が返り、旧形式の未割当 Gate は Project Admin の一覧に出た。
- 担当を曖昧にした別の Gate は一覧に現れず、別 Project の一覧は404。返却対象の保護された内容に対する公開形の検査も通過した。
- Rust 通常試験137件、隔離 DB 回帰14件、ライブラリの Clippy と整形が通過した。Browser HTTP 全体は再利用した合成 DB の Request 一覧が503となり、今回の判定は対象一覧の個別 HTTP 回帰を根拠とした。
